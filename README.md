# Kriar & Co. website (static site + email backend)

Works two ways from the same code:
- Locally:  `npm start` runs server.js (site + backend + /admin/enquiries viewer)
- On Netlify:  static pages in public/ + a Netlify Function (netlify/functions/enquiry.js) that emails every enquiry

## Folder map
public/                 the website (HTML, CSS, JS, logo)
netlify/functions/      enquiry.js, the form backend on Netlify
server.js               local backend (same behaviour as the function, also saves enquiries to data/)
build.js                copies public/ to dist/ and puts your real email + WhatsApp into the pages
netlify.toml            Netlify settings
.env.example            copy to .env for local use

## 1. Run it on your computer
1. Install Node.js 18+ and Git.
2. In this folder:  npm install
3. Copy .env.example to .env and fill it in.
4. npm start  ->  http://localhost:3000

## 2. Review checklist
- Click every menu and footer link on desktop and in your browser's phone view (F12, device icon).
- Submit the contact form: you should get the enquiry email, and the sender gets a confirmation.
- Check the footer email, LinkedIn, Instagram, GitHub open the right profiles.
- Read the Privacy, Terms, About (founder) and Projects pages and replace the draft wording with your real details.
- Edit text directly in the .html files in public/ (search for the sentence). Colours and fonts are in public/assets/style.css.

## 3. Put it on GitHub
1. Create an empty repository on github.com (for example kriar-website). Do not add a README there.
2. In this folder:
   git init
   git add .
   git commit -m "Initial Kriar & Co. website"
   git branch -M main
   git remote add origin https://github.com/kriar1608/kriar-website.git
   git push -u origin main
.env is git-ignored, so your passwords are never uploaded.

## 4. Deploy on Netlify
1. Log in to netlify.com > Add new site > Import an existing project > GitHub > pick the repo.
2. Netlify reads netlify.toml, so the settings are already filled (build: node build.js, publish: dist). Click Deploy.
3. Site configuration > Environment variables > add:
   BUSINESS_EMAIL, WHATSAPP_NUMBER (optional), SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
   (same values as in .env.example; ADMIN_TOKEN is not needed on Netlify)
4. Deploys > Trigger deploy > Clear cache and deploy site. This puts your email on the pages.
5. Test the live contact form.
6. Optional: Domain management > add your custom domain. Netlify provides free HTTPS.
After this, every `git push` to main redeploys the site automatically.

## Notes
- Gmail needs an App Password (Google Account > Security > 2-Step Verification > App passwords) as SMTP_PASS.
- Netlify has no permanent disk, so on Netlify enquiries are delivered by email only (not stored). Keep those emails.
- If the server is unreachable, the form falls back to opening the visitor's email app.
