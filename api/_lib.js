// Shared helpers for the API routes. Files starting with "_" are not exposed as routes by Vercel.
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

function supabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  return createClient(url, key, { auth: { persistSession: false } });
}

// PayFast expects PHP-style urlencode(): spaces as "+", uppercase hex.
const pfEncode = (v) =>
  encodeURIComponent(String(v).trim())
    .replace(/%20/g, '+')
    .replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());

// When we create a payment, empty values are left out; for an ITN, PayFast signs every posted field.
function paramString(data, { skipEmpty }) {
  return Object.keys(data)
    .filter((k) => k !== 'signature')
    .filter((k) => !skipEmpty || (data[k] !== undefined && data[k] !== null && String(data[k]).trim() !== ''))
    .map((k) => `${k}=${pfEncode(data[k] == null ? '' : data[k])}`)
    .join('&');
}

function signature(data, passphrase, opts) {
  let str = paramString(data, opts);
  if (passphrase) str += `&passphrase=${pfEncode(passphrase)}`;
  return crypto.createHash('md5').update(str).digest('hex');
}

const pfHost = () => (process.env.PAYFAST_SANDBOX === 'true' ? 'sandbox.payfast.co.za' : 'www.payfast.co.za');

// PayFast wants a South African mobile number as digits only (e.g. 0821234567); otherwise we omit it.
function cleanCell(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('27') && d.length === 11) d = '0' + d.slice(2);
  return /^0\d{9}$/.test(d) ? d : '';
}

function readJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  try { return JSON.parse(req.body || '{}'); } catch (e) { return {}; }
}

const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);

module.exports = { supabaseAdmin, pfEncode, paramString, signature, pfHost, cleanCell, readJson, str };
