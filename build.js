// Copies public/ to dist/ and injects your business email + WhatsApp number (from environment variables).
const fs = require('fs'), path = require('path');
require('dotenv').config();
const PLACEHOLDER = 'your-business-email@example.com';
const email = process.env.BUSINESS_EMAIL, wa = (process.env.WHATSAPP_NUMBER || '').replace(/\D/g, '');
const SRC = path.join(__dirname, 'public'), OUT = path.join(__dirname, 'dist');
fs.rmSync(OUT, { recursive: true, force: true });
(function copy(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f), d = path.join(dst, f);
    if (fs.statSync(s).isDirectory()) { copy(s, d); continue; }
    if (f.endsWith('.html')) {
      let h = fs.readFileSync(s, 'utf8');
      if (email) h = h.split(PLACEHOLDER).join(email);
      if (wa) h = h.replace('<a id="top"', `<a class="wa" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a><a id="top"`);
      fs.writeFileSync(d, h);
    } else fs.copyFileSync(s, d);
  }
})(SRC, OUT);
console.log('Built dist/' + (email ? '' : '  (BUSINESS_EMAIL not set: placeholder email left in pages)'));
