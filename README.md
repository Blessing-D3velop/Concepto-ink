# Concepto Ink: website + admin dashboard + PayFast bookings

Your existing website, now fully editable by the owner from **/admin.html** (for example `https://www.concepto-ink.com/admin.html`).
The owner can change every price, photo, FAQ, piece of text, the footer, opening hours, phone, address, social links, the booking fee and the full text of the policy pages. Bookings are saved in Supabase and paid through PayFast.

## What changed in the website files
| New / changed | What it does |
|---|---|
| `admin.html`, `admin.css`, `admin.js` | The admin dashboard (black and gold, like the site) |
| `scripts/cms.js` | Loads everything the owner edits and shows it on each page. The text already in the HTML files is the fallback if Supabase is unreachable |
| `cms-manifest.json` | The list of every editable text / photo on every page (about 245 fields). Used by the "Page Text & Photos" screen |
| `scripts/vendor/supabase.js` | Supabase library (kept local, no CDN needed) |
| `scripts/gallery.js`, `scripts/booking.js` | Updated to work with the admin (gallery photos, booking fee, WhatsApp number, PayFast live/sandbox) |
| `api/config.js` | Gives the browser the public Supabase address and key |
| `api/create-booking-payment.js` | Saves the booking, reads the booking fee from Settings, returns the signed PayFast payment |
| `api/payfast-itn.js` | PayFast calls this after payment: verifies it and marks the booking **paid** |
| `supabase/1` to `4` `.sql` | Database set-up (see below) |
| all `.html` pages | Same design. Every editable text/photo is tagged, the header/footer are now identical on every page (the Tattoos page was missing the **Piercings** menu link), and the owner's size and price changes from the screenshots are applied |

## 1. Supabase (the database)
1. Go to supabase.com > **New project** (pick any name and a region close to South Africa; save the database password).
2. Open **SQL Editor > New query**. Run these four files **one at a time, in this order**. For each: open the file, copy everything, paste it into a new query tab, press **Run**.
   1. `supabase/1-tables.sql`: creates the tables
   2. `supabase/2-security-and-permissions.sql`: security rules and permissions
   3. `supabase/3-storage.sql`: photo storage for uploads
   4. `supabase/4-seed-content.sql`: loads all current prices, FAQs, gallery, settings (so the admin starts full)
   
   Each should say "Success. No rows returned". If the editor warns "Potential issues detected", click **Run without RLS** (the files switch security on themselves).
3. **Authentication > Users > Add user > Create new user**: enter the owner's email and a strong password; tick **Auto Confirm User**.
4. **SQL Editor > New query**, with the same email:
   ```sql
   insert into ci_admins (email) values ('conceptoink@gmail.com');
   ```
5. **Project Settings > API**: you will copy three things into Vercel: the **Project URL**, the **anon / publishable key** and the **service_role / secret key**.

## 2. PayFast
Create a merchant account at payfast.co.za. Under **Settings > Integration**, note the **Merchant ID**, **Merchant Key** and set a **Passphrase** (any strong text). For testing, create a free account at sandbox.payfast.co.za and use its details with `PAYFAST_SANDBOX=true`. You don't need to type a notify URL into PayFast: the website sends it with every payment.

## 3. Vercel (hosting)
1. Put this folder in your GitHub repository (replace the old files) and let Vercel deploy it.
2. **Vercel > your project > Settings > Environment Variables.** Add each Name exactly as written, tick all environments, **Save**, then **Redeploy**:

| Name | Value |
|---|---|
| `SUPABASE_URL` | Project URL from Supabase |
| `SUPABASE_ANON_KEY` | anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role / secret key (**keep secret**) |
| `PAYFAST_MERCHANT_ID` | from PayFast |
| `PAYFAST_MERCHANT_KEY` | from PayFast |
| `PAYFAST_PASSPHRASE` | must match PayFast exactly |
| `PAYFAST_SANDBOX` | `true` while testing, `false` when live |
| `SITE_URL` | `https://www.concepto-ink.com` (no slash at the end) |
| `ALLOWED_ORIGINS` | optional: extra website addresses allowed to make bookings, comma separated (e.g. a Vercel preview address you are testing on) |

The booking fee is **not** an environment variable any more: the owner changes it in the dashboard under *Business Settings*.

3. Test: make a booking with `PAYFAST_SANDBOX=true`, pay with the sandbox account, and check it appears as **paid** in the dashboard under *Bookings*. Then switch to `false` with your live PayFast details and redeploy.

Note: `vercel.json` redirects `concepto-ink.vercel.app` to www.concepto-ink.com, so test on the real domain (or on a Vercel preview address added to `ALLOWED_ORIGINS`).

## What the owner can edit (and where)
| Dashboard section | Controls |
|---|---|
| Prices & Services | Every price card on Tattoos, Piercings and Beauty: add / remove / reorder / hide categories and services, change prices, sizes, descriptions, the "from" price (automatic) |
| Gallery | Upload, reorder, caption, hide or delete photos and their Tattoo / Piercing / Beauty category |
| FAQs | Questions on Home, Tattoos, Piercings and Beauty pages |
| Tattoo Aftercare | The numbered care cards |
| Page Text & Photos | **All other text and photos on every page**, including the header menu labels and the whole footer, hero photos, logo, and the Google page titles / descriptions (SEO) |
| Policy Pages | The full text of Refund, Terms, Privacy and the Policies overview (a document-style editor) |
| Business Settings | Phone, WhatsApp, address, map, opening hours, social links, **booking fee**, and the owner's password |
| Bookings | Paid bookings, notes, WhatsApp the client, mark as dealt with |

## Good to know
- Edits show after a refresh. Visitors who have the site cached see changes on their next visit.
- First-time visitors never see old text flash: the page waits a moment for the latest content (at most 1.8 s).
- If Supabase is ever unreachable, the website still shows the text and prices that are written in the HTML files.
- Google's rich-result data (the hidden JSON-LD blocks, e.g. FAQ schema and price offers) and `sitemap.xml` are **not** editable in the dashboard. They still describe the original details; update them in the code if prices or the address change materially.
- Adding brand-new pages or changing the page layout needs a developer. Everything on the existing pages is editable.
- The browser tab title and Google description for each page are editable under *Page Text & Photos > (choose a page) > Google titles only*.
- Where text mentions "R200" as the booking fee, it updates automatically to the fee set in the dashboard.

## Testing on your computer (optional)
`api/*` only runs on Vercel. For a local preview (Live Server), edit `config.local.js` with your Supabase URL and anon key: the site content and `admin.html` work locally, but payments only work on Vercel.

## Troubleshooting
- **"permission denied for table ci_..."**: run `supabase/2-security-and-permissions.sql` again.
- **Admin says "This email is not on the admin list"**: run the `insert into ci_admins` step with the exact login email.
- **Admin says "Supabase is not configured"**: add `SUPABASE_URL` and `SUPABASE_ANON_KEY` in Vercel, then redeploy.
- **Booking stays "pending"**: PayFast passphrase differs from Vercel, or `SITE_URL` is wrong (no slash at the end), or sandbox/live mix-up.
- **Changes don't show**: hard refresh (Ctrl+F5). Your browser may keep a copy for a few seconds.
