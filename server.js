require('dotenv').config();
const express = require('express'), path = require('path'), fs = require('fs');
const helmet = require('helmet'), rateLimit = require('express-rate-limit'), nodemailer = require('nodemailer');

const PLACEHOLDER = 'your-business-email@example.com';
const { PORT = 3000, BUSINESS_EMAIL, WHATSAPP_NUMBER = '', SMTP_HOST, SMTP_PORT = 465, SMTP_USER, SMTP_PASS, ADMIN_TOKEN } = process.env;
const PUB = path.join(__dirname, 'public'), DB = path.join(__dirname, 'data', 'enquiries.jsonl');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => String(s ?? '').trim().slice(0, n);

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '20kb' }));

const mailer = SMTP_HOST && SMTP_USER && SMTP_PASS
  ? nodemailer.createTransport({ host: SMTP_HOST, port: +SMTP_PORT, secure: +SMTP_PORT === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } }) : null;

app.post('/api/enquiry', rateLimit({ windowMs: 15 * 60 * 1000, max: 8, standardHeaders: true, legacyHeaders: false, message: { ok: false, error: 'Too many enquiries. Please try again later.' } }), async (req, res) => {
  const b = req.body || {};
  if (b.website) return res.json({ ok: true }); // honeypot: bots fill this
  const e = { name: clip(b.name, 100), biz: clip(b.biz, 120), email: clip(b.email, 150), phone: clip(b.phone, 30), service: clip(b.service, 80), budget: clip(b.budget, 60), desc: clip(b.desc, 3000) };
  if (!e.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.email) || e.desc.length < 5)
    return res.status(400).json({ ok: false, error: 'Please enter your name, a valid email and a project description.' });
  e.at = new Date().toISOString();
  fs.appendFileSync(DB, JSON.stringify(e) + '\n');
  let emailed = false;
  if (mailer && BUSINESS_EMAIL) {
    try {
      await mailer.sendMail({
        from: `"Kriar & Co. Website" <${SMTP_USER}>`, to: BUSINESS_EMAIL, replyTo: e.email,
        subject: `New enquiry: ${e.service} from ${e.name}`,
        html: `<h2>New website enquiry</h2><p><b>Name:</b> ${esc(e.name)}<br><b>Business:</b> ${esc(e.biz)}<br><b>Email:</b> ${esc(e.email)}<br><b>Phone:</b> ${esc(e.phone)}<br><b>Service:</b> ${esc(e.service)}<br><b>Budget:</b> ${esc(e.budget)}</p><p>${esc(e.desc).replace(/\n/g, '<br>')}</p>`
      });
      await mailer.sendMail({
        from: `"Kriar & Co." <${SMTP_USER}>`, to: e.email, replyTo: BUSINESS_EMAIL,
        subject: 'We received your enquiry | Kriar & Co.',
        html: `<p>Hi ${esc(e.name)},</p><p>Thank you for contacting Kriar &amp; Co. We have received your enquiry about <b>${esc(e.service)}</b> and will reply soon.</p><p>Kriar &amp; Co.<br>Building Technology. Creating Possibilities.</p>`
      });
      emailed = true;
    } catch (err) { console.error('Email failed:', err.message); }
  }
  res.json({ ok: true, emailed });
});

app.get('/admin/enquiries', (req, res) => {
  if (!ADMIN_TOKEN || req.query.token !== ADMIN_TOKEN) return res.status(401).send('Unauthorized');
  const rows = fs.existsSync(DB) ? fs.readFileSync(DB, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).reverse() : [];
  res.send(`<meta charset=utf-8><title>Enquiries</title><body style="font:15px sans-serif;max-width:900px;margin:2rem auto"><h1>Enquiries (${rows.length})</h1>` +
    rows.map(r => `<div style="border:1px solid #ccc;padding:1rem;margin:1rem 0;border-radius:8px"><b>${esc(r.name)}</b> (${esc(r.email)}) ${esc(r.phone)}<br>${esc(r.biz)} | ${esc(r.service)} | ${esc(r.budget)} | ${esc(r.at)}<p>${esc(r.desc)}</p></div>`).join(''));
});

// Serve pages with the real business email / WhatsApp injected
const cache = {};
function page(file) {
  if (!cache[file]) {
    let h = fs.readFileSync(file, 'utf8');
    if (BUSINESS_EMAIL) h = h.split(PLACEHOLDER).join(BUSINESS_EMAIL);
    if (WHATSAPP_NUMBER) h = h.replace('<a id="top"', `<a class="wa" href="https://wa.me/${WHATSAPP_NUMBER.replace(/\D/g, '')}" target="_blank" rel="noopener">WhatsApp</a><a id="top"`);
    cache[file] = h;
  }
  return cache[file];
}
app.get(['/', '/:p.html', '/:p'], (req, res, next) => {
  const n = req.params.p || 'index', f = path.join(PUB, n + '.html');
  if (!/^[a-z0-9-]+$/.test(n) || !fs.existsSync(f)) return next();
  res.type('html').send(page(f));
});
app.use(express.static(PUB, { maxAge: '7d', index: false }));
app.use((req, res) => res.status(404).type('html').send(page(path.join(PUB, '404.html'))));

app.listen(PORT, () => console.log(`Kriar & Co. site running on http://localhost:${PORT}` + (mailer ? '' : '  (SMTP not set: enquiries are saved but not emailed)')));
