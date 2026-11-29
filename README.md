# LFC Tools Credit Tracker (PWA)

This repo hosts a **single-file** PWA build of the LFC Tools Credit Tracker.

## Files
- `index.html` – the entire app (HTML/CSS/JS + embedded fixtures)
- `manifest.json` – PWA manifest
- `sw.js` – service worker (offline support)
- `icon.svg` – app icon

## Live URL
https://lfctools.github.io/CreditTracker2.0/

## Update process (mobile-friendly)
1. Download the latest ZIP from ChatGPT
2. Unzip on your phone
3. Upload/overwrite these files in the repo root:
   - index.html
   - manifest.json
   - sw.js
   - icon.svg
   - README.md (optional)

## Install
- **Android:** Chrome → menu → Install app / Add to Home screen
- **iPhone:** Safari → Share → Add to Home Screen

## Cache note
After major updates, if you don’t see changes:
- Remove the installed app
- Clear site data for `lfctools.github.io`
- Reopen and reinstall

## Account management
Use the **Edit** and **Delete** buttons under the Account selector to rename an account and set AutoCup toggles, or remove an account.

## Cloud save (sync codes)
Members' data is also saved to the cloud so clearing the browser doesn't lose it.
- Each member gets a code like `KOP-XXXX-XXXX-XXXX` (shown once, and always under Profile → Data & Backup).
- To restore: **Restore from a code** on the Setup screen or under Data & Backup.
- Backend: `netlify/functions/sync.mjs` (Netlify Function + Netlify Blobs). Codes are stored only as a hash.
- `netlify.toml` copies the app into `dist/` and deploys the function, so Netlify must build from this repo.
