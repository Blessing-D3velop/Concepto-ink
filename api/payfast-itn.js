// POST /api/payfast-itn: PayFast's Instant Transaction Notification.
// Verifies the signature, confirms with PayFast's server, checks the amount against OUR record,
// and only then marks the booking as paid.
const { supabaseAdmin, signature, paramString, pfHost } = require('./_lib');

function parseBody(req) {
  let b = req.body;
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') return Object.fromEntries(new URLSearchParams(b));
  return b && typeof b === 'object' ? b : {};
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('Method not allowed');
  try {
    const pf = parseBody(req);
    if (!pf.signature || !pf.m_payment_id) return res.status(400).send('Bad request');

    // 1) signature (computed over every posted field, plus our passphrase)
    const expected = signature(pf, process.env.PAYFAST_PASSPHRASE, { skipEmpty: false });
    if (expected !== pf.signature) { console.error('ITN: signature mismatch'); return res.status(400).send('Invalid signature'); }

    // 2) server-to-server confirmation with PayFast
    const vr = await fetch(`https://${pfHost()}/eng/query/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: paramString(pf, { skipEmpty: false })
    });
    const verdict = (await vr.text()).trim();
    if (verdict !== 'VALID') { console.error('ITN: PayFast did not validate:', verdict); return res.status(400).send('Not validated'); }

    // 3) match against our own record and check the amount
    const db = supabaseAdmin();
    const { data: rec, error } = await db.from('ci_bookings').select('*').eq('id', pf.m_payment_id).maybeSingle();
    if (error) throw error;
    if (!rec) { console.error('ITN: unknown payment id', pf.m_payment_id); return res.status(400).send('Unknown payment'); }
    if (Math.abs(Number(pf.amount_gross) - Number(rec.fee)) > 0.01) {
      console.error('ITN: amount mismatch', pf.amount_gross, rec.fee);
      return res.status(400).send('Amount mismatch');
    }

    // 4) update status
    if (pf.payment_status === 'COMPLETE') {
      const { error: uErr } = await db.from('ci_bookings')
        .update({ status: 'paid', pf_payment_id: pf.pf_payment_id || null, paid_at: new Date().toISOString() })
        .eq('id', rec.id).neq('status', 'paid');
      if (uErr) throw uErr;
    } else if (pf.payment_status === 'FAILED' || pf.payment_status === 'CANCELLED') {
      await db.from('ci_bookings').update({ status: pf.payment_status === 'FAILED' ? 'failed' : 'cancelled' }).eq('id', rec.id).neq('status', 'paid');
    }
    return res.status(200).send('OK');
  } catch (err) {
    console.error('ITN error:', err);
    return res.status(500).send('Server error');
  }
};
