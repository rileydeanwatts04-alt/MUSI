# Musi

A social app for musicians, for Mac, Windows and phone browsers.

- `npm install`, then `npm run dev` to work on it locally.
- The installed app shows an exported copy of this project and updates itself: every push to `main` is built and published by `.github/workflows/publish.yml` once the `SUPABASE_SECRET_KEY` repository secret is set. The founder can also upload a `.musi` file in the admin panel. Each app checks when it opens and every ten minutes, and installs once nobody is using it. `scripts/export.sh` builds the app files into `out/`. `scripts/pack-update.js` makes that file. `desktop/main.js` is the app shell.
- `.github/workflows/apps.yml` builds the Windows and Mac downloads and puts them on the Releases page whenever the version changes.
- Supabase holds accounts and content. `supabase/` contains only part of the live schema, so check the live project before changing it.
- Never put the service_role key or any password in this repository.

`old/` holds earlier copies and website exports from before 4.1. Nothing uses it.
