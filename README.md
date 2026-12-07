# Nativski Telegram relay

A Cloudflare Worker that receives the website lead form and sends it to a Telegram bot. The bot token stays on the server; it is never placed in the website or repository.

Repository: https://github.com/singingcloudproject/nativski-telegram-relay

## Deploy from GitHub with Cloudflare

If your Cloudflare dashboard only offers **Create application → GitHub**, use this path:

1. In Cloudflare, open **Workers & Pages** → **Create application**.
2. Choose **Connect to Git** / **GitHub**.
3. Authorize GitHub if asked, then select `singingcloudproject/nativski-telegram-relay` and the `main` branch.
4. Use the defaults or set:
   - Build command: `npm install`
   - Deploy command: `npx wrangler deploy`
5. Deploy. Cloudflare gives you a `https://nativski-lead-relay.YOUR-NAME.workers.dev` URL.
6. Add the secrets in **Settings → Variables and Secrets** (see below).

Make sure you are creating a **Worker**, not a **Pages** project.

## What you need

- A free Cloudflare account: https://dash.cloudflare.com/sign-up
- A Telegram bot token from BotFather (create a fresh one; do not reuse a token that was sent in chat)
- The chat ID that should receive leads. The old site used `8650070972`; confirm it is still the right chat.

## Deploy manually in the dashboard

1. Open **Workers & Pages** → **Create** → **Worker** → **Create Worker**.
2. Name it `nativski-lead-relay` and deploy the starter.
3. Click **Edit code**, delete the starter, paste the full contents of `worker.js`, then **Deploy**.
4. Open **Settings** → **Variables and Secrets** and add:
   - `BOT_TOKEN` as a **secret** — the new bot token.
   - `CHAT_ID` as a **secret** — the chat ID.
5. Copy the Worker URL, for example `https://nativski-lead-relay.YOUR-SUBDOMAIN.workers.dev`.
6. Send that URL to the site developer. The site form endpoint and form `action` will be updated to it.

## Test after deployment

Replace `WORKER_URL` and run:

```sh
curl -X POST "WORKER_URL" \
  -H "Content-Type: application/json" \
  -d '{"name":"TEST","contact":"@test","channel":"telegram","goal":"TEST"}'
```

A Telegram message should arrive in the configured chat.

## Security

- Never put `BOT_TOKEN` in `index.html`, `site-config.js`, Git, or a chat message.
- If a token was shared anywhere public, revoke it in BotFather and create a new one.
- The Worker only accepts POST requests from `nativski.pro`, `www.nativski.pro` and the local preview; it has a honeypot field and validates field lengths.
- For extra protection, add Cloudflare Turnstile to the form and verify the token in the Worker.
