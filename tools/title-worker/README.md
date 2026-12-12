# Title fetcher (Cloudflare Worker)

Browsers can't read other sites' pages (CORS), so Cartly asks this tiny worker for a page's title when a link is pasted without a name.

1. Sign up at [dash.cloudflare.com](https://dash.cloudflare.com) (free plan, 100,000 requests a day).
2. **Workers & Pages → Create → Create Worker** → name it `cartly-title` → **Deploy**.
3. **Edit code** → replace everything with `worker.js` → **Deploy**.
4. Copy the worker address (e.g. `https://cartly-title.<you>.workers.dev`) into `TITLE_API` in `firebase-config.js`.

The worker only answers requests from the origins in `ALLOWED_ORIGINS`, reads just the page head, and stores nothing.
