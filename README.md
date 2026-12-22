# Mendekin

Mendekin is a free, open-source URL shortener. It runs on **Cloudflare Workers + Static Assets** with **Neon PostgreSQL** as its database.

## Features

- Shorten any http/https URL
- Optional custom alias
- HTTP 302 redirect with an atomic click counter
- HEAD requests do not increase click counts
- Click count lookup by short link or code
- JSON API
- 10 link creations per minute per IP (Cloudflare Rate Limiting binding)
- Static frontend served through Cloudflare's global network

## Stack

- **Cloudflare Workers** — API, URL redirects and backend logic
- **Workers Static Assets** — frontend files in `public/`
- **Neon PostgreSQL** — persistent link data
- **Wrangler** — local development and deployment

Netlify deployment is preserved separately in the `netlify-ver` branch.

## Requirements

- Node.js 20+
- A Cloudflare account
- A Neon PostgreSQL database

## Run locally

```bash
git clone https://github.com/Wiratuwa/mendekin-url.git
cd mendekin-url
npm install
cp .dev.vars.example .dev.vars
```

Put your Neon pooled connection string in `.dev.vars`:

```env
DATABASE_URL=postgres://user:password@host/dbname?sslmode=require
```

The existing database schema is in `db/schema.sql`. If this is a new database, run it once:

```bash
psql "$DATABASE_URL" -f db/schema.sql
```

Start the local Worker:

```bash
npm run dev
```

Run tests:

```bash
npm test
```

## Deploy to Cloudflare Workers

1. Authenticate Wrangler:

   ```bash
   npx wrangler@4 login
   ```

2. Add the Neon connection string as a Worker secret:

   ```bash
   npx wrangler@4 secret put DATABASE_URL
   ```

3. Deploy:

   ```bash
   npm run deploy
   ```

The Worker is named `mendekin`. Once the account's `workers.dev` subdomain is enabled, the public URL will be:

```
https://mendekin.<your-account>.workers.dev
```

The rate limiter is configured in `wrangler.jsonc` and limits link creation to 10 requests per 60 seconds per IP, subject to Cloudflare's per-location rate-limiting behavior.

## API

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/api/links` | `{ "url": "https://…", "alias": "optional" }` | `201` with the created link |
| GET | `/api/links/:code` | — | `200` with link details, `404` if unknown |
| GET | `/:code` | — | `302` redirect; counts a click |
| HEAD | `/:code` | — | `302` redirect; does not count a click |
| GET | `/api/stars` | — | GitHub star count, cached for an hour |

Errors return `{ "error": "message" }` with status 400, 404, 409, 429 or 503.

## Design notes

- **302, not 301.** Browsers cache 301s, so repeat visits would skip the server and the counter.
- **Atomic counting.** `UPDATE … SET click_count = click_count + 1 … RETURNING` looks up and counts in one statement.
- **HEAD requests aren't counted**, so link checkers do not inflate numbers.
- **Random 7-character base62 codes** are retried on collision.
- **The original frontend is preserved** in `public/`; no redesign or framework rewrite is required.

## Contributing

Run `npm test` before opening a pull request.

## License

MIT
