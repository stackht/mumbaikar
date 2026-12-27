# Hosting Mumbaikar on Cloudflare

Use Cloudflare Pages for the game, Pages Functions for the leaderboard API and D1 for scores. No separate Node server is needed. Usage is subject to [Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [Functions pricing](https://developers.cloudflare.com/pages/functions/pricing/) and [D1 quotas](https://developers.cloudflare.com/d1/platform/pricing/).

## First release

1. From the project root, run `npm ci` and `npm test`, then `npm run build`. The game assets go into `dist`. Keep `functions/league/[action].js` and `standings.js` in the project root structure.
2. Run `npx wrangler login` and `npx wrangler pages project create mumbaikar`. Choose a unique project name if needed. Use `main` for the production branch.
3. In Cloudflare, create a D1 database. In the Pages project, go to Settings → Bindings and add a [D1 binding](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases) named `LEAGUE` pointing to this database. Use a separate database for previews if needed.
4. From the project root run `npx wrangler pages deploy dist --project-name mumbaikar --branch main` with the chosen project name. [Wrangler](https://developers.cloudflare.com/pages/get-started/direct-upload/) includes Pages Functions. Uploading the static folder through browser drag and drop would omit the leaderboard code.
5. Open `/league/state` at the deployed site. Expect a successful JSON response. The function creates the schema on its first request. A 503 with a missing binding means the production binding must be set and the project redeployed. Check the leaderboard in two browser profiles after playing a run.

Local SQLite scores do not migrate automatically. The game currently uses anonymous browser cookies for online player identities. A fresh browser or cleared cookies can create another identity.
