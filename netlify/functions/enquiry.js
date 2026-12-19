const nodemailer = require('nodemailer');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => String(s ?? '').trim().slice(0, n);
const json = (code, body) => ({ statusCode: code, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { ok: false, error: 'Method not allowed' });
  let b; try { b = JSON.parse(event.body || '{}'); } catch { return json(400, { ok: false, error: 'Invalid request.' }); }
  if (b.website) return json(200, { ok: true }); // honeypot
  const e = { name: clip(b.name, 100), biz: clip(b.biz, 120), email: clip(b.email, 150), phone: clip(b.phone, 30), service: clip(b.service, 80), budget: clip(b.budget, 60), desc: clip(b.desc, 3000) };
  if (!e.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e.email) || e.desc.length < 5)
    return json(400, { ok: false, error: 'Please enter your name, a valid email and a project description.' });

  const { BUSINESS_EMAIL, SMTP_HOST, SMTP_PORT = 465, SMTP_USER, SMTP_PASS } = process.env;
  if (!BUSINESS_EMAIL || !SMTP_HOST || !SMTP_USER || !SMTP_PASS) return json(500, { ok: false, error: 'Email is not configured.' });
  const mailer = nodemailer.createTransport({ host: SMTP_HOST, port: +SMTP_PORT, secure: +SMTP_PORT === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  try {
    await mailer.sendMail({
      from: `"Kriar & Co. Website" <${SMTP_USER}>`, to: BUSINESS_EMAIL, replyTo: e.email,
      subject: `New enquiry: ${e.service} from ${e.name}`,
      html: `<h2>New website enquiry</h2><p><b>Name:</b> ${esc(e.name)}<br><b>Business:</b> ${esc(e.biz)}<br><b>Email:</b> ${esc(e.email)}<br><b>Phone:</b> ${esc(e.phone)}<br><b>Service:</b> ${esc(e.service)}<br><b>Budget:</b> ${esc(e.budget)}</p><p>${esc(e.desc).replace(/\n/g, '<br>')}</p>`
    });
    try {
      await mailer.sendMail({
        from: `"Kriar & Co." <${SMTP_USER}>`, to: e.email, replyTo: BUSINESS_EMAIL,
        subject: 'We received your enquiry | Kriar & Co.',
        html: `<p>Hi ${esc(e.name)},</p><p>Thank you for contacting Kriar &amp; Co. We have received your enquiry about <b>${esc(e.service)}</b> and will reply soon.</p><p>Kriar &amp; Co.<br>Building Technology. Creating Possibilities.</p>`
      });
    } catch (err) { console.error('Confirmation email failed:', err.message); }
    return json(200, { ok: true });
  } catch (err) {
    console.error('Email failed:', err.message);
    return json(500, { ok: false, error: 'Could not send your enquiry right now.' });
  }
};
