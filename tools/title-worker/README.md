# Title fetcher (Cloudflare Worker)

Browsers can't read other sites' pages (CORS), so Cartly asks this tiny worker for a page's title (when a link is pasted without a name) and its product photo (shown in place of the item's emoji).

1. Sign up at [dash.cloudflare.com](https://dash.cloudflare.com) (free plan, 100,000 requests a day).
2. **Workers & Pages → Create → Create Worker** → name it `cartly-titles` → **Deploy**.
3. **Edit code** → replace everything with `worker.js` → **Deploy**.
4. Copy the worker address (e.g. `https://cartly-titles.<you>.workers.dev`) into `TITLE_API` in `firebase-config.js`.

The worker only answers requests from the origins in `ALLOWED_ORIGINS`, reads just the page head, and stores nothing.

## Or: deploy from GitHub

`.github/workflows/deploy-title-worker.yml` deploys this folder with Wrangler whenever it changes on `main` (or by hand: **Actions → Deploy title worker → Run workflow**). Add two repository secrets under **Settings → Secrets and variables → Actions**:

- `CLOUDFLARE_API_TOKEN`: Cloudflare dashboard → **My Profile → API Tokens → Create Token → "Edit Cloudflare Workers"** template
- `CLOUDFLARE_ACCOUNT_ID`: shown on the Cloudflare dashboard's **Workers & Pages** overview (right side)

The worker then lives at `https://cartly-titles.<your-subdomain>.workers.dev`.

## Or: Cloudflare's Git integration (Workers Builds)

With the Worker `cartly-titles` connected to this repo: **Worker → Settings → Build** → Root directory `tools/title-worker`, Build command empty, Deploy command `npx wrangler deploy`, Build watch paths `tools/title-worker/*`.
