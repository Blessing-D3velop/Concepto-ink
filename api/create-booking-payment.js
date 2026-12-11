// POST /api/create-booking-payment
// Saves the booking request in Supabase (status "pending"), reads the booking fee from the
// admin Settings, and returns the signed PayFast fields. The browser then posts them to PayFast.
const { supabaseAdmin, signature, pfHost, cleanCell, readJson, str } = require('./_lib');

const DEFAULT_ORIGINS = [
  'https://concepto-ink.com',
  'https://www.concepto-ink.com',
  'https://conceptoink.co.za',
  'https://www.conceptoink.co.za'
];

function allowedOrigins() {
  const extra = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const site = (process.env.SITE_URL || '').replace(/\/$/, '');
  return DEFAULT_ORIGINS.concat(extra, site ? [site] : []);
}

module.exports = async function (req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed.' });

  const origin = req.headers.origin;
  if (!allowedOrigins().includes(origin)) return res.status(403).json({ success: false, error: 'Unrecognized website domain.' });

  const merchantId = (process.env.PAYFAST_MERCHANT_ID || '').trim();
  const merchantKey = (process.env.PAYFAST_MERCHANT_KEY || '').trim();
  const passphrase = process.env.PAYFAST_PASSPHRASE || '';
  if (!merchantId || !merchantKey) return res.status(500).json({ success: false, error: 'PayFast credentials are missing from Vercel.' });

  try {
    const body = readJson(req);
    const first = str(body.first_name, 100), last = str(body.last_name, 100);
    const email = str(body.email, 100), phone = str(body.phone, 100);
    const service = str(body.service || 'General enquiry', 255), notes = str(body.notes, 255);
    const type = ['tattoo', 'piercing', 'beauty'].includes(body.booking_type) ? body.booking_type : 'tattoo';

    if (!first || !last || !email) return res.status(400).json({ success: false, error: 'Please provide your name and email.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, error: 'Invalid email address.' });

    const db = supabaseAdmin();

    // booking fee comes from Admin > Settings (falls back to R200)
    let fee = 200;
    const { data: row } = await db.from('ci_settings').select('value').eq('key', 'booking_fee').maybeSingle();
    const f = parseFloat(row && row.value);
    if (f > 0) fee = f;

    const { data: booking, error } = await db.from('ci_bookings').insert({
      first_name: first, last_name: last, email, phone, service, notes, booking_type: type, fee, status: 'pending'
    }).select('id').single();
    if (error) throw error;

    const itemDescription = (service + (notes ? ' | Notes: ' + notes : '') + (phone ? ' | Cell: ' + phone : '')).slice(0, 255);
    const data = {
      merchant_id: merchantId,
      merchant_key: merchantKey,
      return_url: origin + '/booking-success.html',
      cancel_url: origin + '/booking.html',
      notify_url: origin + '/api/payfast-itn',
      name_first: first,
      name_last: last,
      email_address: email,
      cell_number: cleanCell(phone),
      m_payment_id: booking.id,
      amount: Number(fee).toFixed(2),
      item_name: 'Concepto Ink Booking Fee',
      item_description: itemDescription
    };
    const fields = {};
    Object.keys(data).forEach((k) => { if (data[k] !== '' && data[k] != null) fields[k] = data[k]; });
    fields.signature = signature(fields, passphrase, { skipEmpty: true });

    return res.status(200).json({ success: true, action: `https://${pfHost()}/eng/process`, fields });
  } catch (err) {
    console.error('Concepto Ink PayFast API error:', err);
    return res.status(500).json({ success: false, error: 'Unable to prepare your payment.' });
  }
};
