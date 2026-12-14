# Applymate

Finds live jobs that match your skills, asks you to prove a skill, and tracks applications.

## Run
    python server.py
Open http://localhost:8000 (needs Python 3.9+ and internet; no packages).

## Sources
- Jobicy and Remote OK: remote jobs, no key.
- Jooble: local jobs. Request a free key on https://bd.jooble.org/api/about, then set JOOBLE_KEY before starting.
  Windows PowerShell: `$env:JOOBLE_KEY="your-key"`   Mac/Linux: `export JOOBLE_KEY=your-key`
- Company career pages: set GREENHOUSE or LEVER to comma-separated company short names.
- Facebook, LinkedIn and other posts: paste them into the app. They are not scraped.

## Before a public launch
- Read each source's current terms. Keep the source name and the link to the original job.
- Check your Jooble key's request limit; third parties report a low cap on free keys.
- Put it behind a real host with HTTPS and rate limiting; this server is for small use.
- Add a shared cache/database, accounts, and a privacy policy.
- Task checks match text patterns only, so a pass is not verified skill.

## Autofill extension (Chrome, Edge, Brave)
1. In the app, open Profile, upload your CV and check the details.
2. Unzip extension.zip (or use the extension folder).
3. Open chrome://extensions, turn on Developer mode, choose "Load unpacked" and pick that folder.
4. Reload the Applymate tab once so the extension receives your profile.
5. On any job form, click the extension, then "Fill this form".

It fills empty text fields and dropdowns it recognises. It skips passwords and file uploads and never submits.
After deploying, add your domain to "matches" in manifest.json.
To publish for others, submit it to the Chrome Web Store with a privacy policy.

## Safe Fill
Checks pasted posts, and the page you are about to fill, for warning signs. Reload the extension after updating.

Demo: paste each post under "Add a post" on the Jobs page.

Ordinary post:
    Junior Python Developer. BSc in CSE preferred. Apply with your CV on our careers page.

Suspicious post:
    Data entry job, earn 2000 taka per day. Pay registration fee by bKash. Contact on WhatsApp.

These are simple text rules. They miss scams (including text inside images) and can flag real jobs,
for example official circulars that charge an application fee or ask for NID.
