# every color bot

Posts a random color square to [colors.bsky.social](https://bsky.app/profile/colors.bsky.social) every three hours. Runs as a [Cloudflare Worker](https://developers.cloudflare.com/workers/configuration/cron-triggers/) on a cron trigger (previously a long-running Node process on fly.io).

Each run logs in fresh, picks a random hex color, names it via the [Color Pizza API](https://api.color.pizza/) (falling back to a local "-ish" namer), draws a solid PNG without canvas, and posts it. No dependencies beyond wrangler.

## Deploy

```sh
npm install
npx wrangler login
npx wrangler secret put BSKY_USERNAME   # colors.bsky.social
npx wrangler secret put BSKY_PASSWORD   # a Bluesky app password
npx wrangler deploy
```

Change the schedule in `wrangler.toml` (`crons`, UTC). Logs: `npx wrangler tail` or the Workers dashboard.

## Local test

Copy `.dev.vars.example` to `.dev.vars`, fill it in, then:

```sh
npm run dev
curl "http://localhost:8787/__scheduled?cron=0+*/3+*+*+*"   # actually posts!
```
