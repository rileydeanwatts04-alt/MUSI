# Musi

A social app for musicians, for Mac, Windows and phone browsers.

- `npm install`, then `npm run dev` to work on it locally.
- The installed app shows an exported copy of this project and updates itself. Change the version at the top of `lib/patches.ts` and push to `main`: `.github/workflows/apps.yml` builds the Windows and Mac apps, puts them on the Releases page, and asks the `publish-update` Supabase function to send the update to everyone. The founder can also upload a `.musi` file in the admin panel. `scripts/export.sh` builds the app files into `out/`. `desktop/main.js` is the app shell.
- Supabase holds accounts and content. `supabase/` contains only part of the live schema, so check the live project before changing it.
- Never put the service_role key or any password in this repository.

`old/` holds earlier copies and website exports from before 4.1. Nothing uses it.
