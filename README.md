# Mendekin

Mendekin is a free, open-source URL shortener. Paste a long link, get a short one, and see how many times it has been used. Runs on Netlify (static frontend + Netlify Functions) with a Postgres database.

## Features

- Shorten any http/https URL
- Optional custom alias
- Redirect (HTTP 302) with an atomic click counter
- Click count lookup by short link or code
- JSON API

## Run locally

Requires Node 20+ and a Postgres database (a free [Neon](https://neon.tech) project works well).

```bash
git clone https://github.com/Wiratuwa/mendekin-url.git && cd mendekin-url
npm install
cp .env.example .env          # set DATABASE_URL
psql "$DATABASE_URL" -f db/schema.sql
npx netlify dev               # http://localhost:8888
npm test
```

## Deploy to Netlify

1. Push this repo to GitHub.
2. In Netlify: **Add new site → Import an existing project**, pick the repo. Settings are read from `netlify.toml`.
3. Add the `DATABASE_URL` environment variable (Site configuration → Environment variables).
4. Deploy. Every push to `main` redeploys.

## API

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/api/links` | `{ "url": "https://…", "alias": "optional" }` | `201` `{ code, short_url, original_url, click_count, created_at }` |
| GET | `/api/links/:code` | — | `200` same shape, `404` if unknown |
| GET | `/:code` | — | `302` redirect to the original URL (counts a click) |

Errors return `{ "error": "message" }` with status 400, 404, 409 (alias taken) or 503.

## Design notes

- **302, not 301.** Browsers cache 301s, so repeat visits would skip the server and the counter.
- **Atomic counting.** `UPDATE … SET click_count = click_count + 1 … RETURNING` looks up and counts in one statement.
- **HEAD requests aren't counted**, so link checkers don't inflate numbers.
- **Random 7-character base62 codes** (about 3.5 trillion combinations), retried on collision.

## Roadmap

Good first issues: rate limiting, link expiry, QR codes, click analytics (referrer, device, country), bot filtering, Safe Browsing check, report-abuse button, edit/delete with a management token.

## Contributing

Issues and pull requests are welcome. Run `npm test` before opening a PR.

## License

MIT
