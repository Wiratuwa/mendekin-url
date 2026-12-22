# Mendekin

Mendekin is a free, open-source URL shortener. This branch is the **Cloudflare deployment** of Mendekin, using Cloudflare Workers for the API and redirects, Workers Static Assets for the frontend, and Neon PostgreSQL for persistent data.

## Features

- Shorten HTTP and HTTPS URLs
- Optional custom aliases
- HTTP 302 redirects
- Atomic click counting
- HEAD redirects do not increment click counts
- JSON API for creating and looking up links
- Per-IP link-creation rate limit (10 requests per 60 seconds)
- Static frontend served through Cloudflare's network

## Technology

- **Cloudflare Workers** — API, redirects, and backend logic
- **Workers Static Assets** — serves the frontend from `public/`
- **Neon PostgreSQL** — stores short links and click counts
- **Wrangler** — local development and deployment

The previous Netlify implementation is preserved on the [`netlify-ver` branch](https://github.com/Wiratuwa/mendekin-url/tree/netlify-ver). This `main` branch is the Cloudflare version.

## Requirements

- Node.js 20 or newer
- npm
- A Cloudflare account
- A Neon PostgreSQL database

## Local development

Clone the repository and install dependencies:

```bash
git clone https://github.com/Wiratuwa/mendekin-url.git
cd mendekin-url
npm install
```

Create a local environment file by copying the example:

**Windows PowerShell**
```powershell
Copy-Item .dev.vars.example .dev.vars
```

**macOS / Linux**
```bash
cp .dev.vars.example .dev.vars
```

Set `DATABASE_URL` in `.dev.vars` to your Neon **pooled** PostgreSQL connection string:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
```

Keep `.dev.vars` private. It is for local development and must not be committed.

For a new database, apply the schema once:

```bash
psql "$DATABASE_URL" -f db/schema.sql
```

Start the local Worker:

```bash
npm run dev
```

Wrangler normally serves the project at [http://localhost:8787](http://localhost:8787).

Run the test suite:

```bash
npm test
```

## Deploy to Cloudflare

1. Authenticate Wrangler:

   ```bash
   npx wrangler@4 login
   ```

2. Add the Neon pooled connection string as an encrypted Worker secret. Run this once per environment:

   ```bash
   npx wrangler@4 secret put DATABASE_URL
   ```

3. Deploy the Worker and its static assets:

   ```bash
   npm run deploy
   ```

The Worker is configured as `mendekin` in `wrangler.jsonc`. With the account's `workers.dev` subdomain enabled, its default address has this form:

```text
https://mendekin.<your-account>.workers.dev
```

A custom domain can be attached later from the Worker's **Settings → Domains & Routes** after the domain's DNS zone is configured in Cloudflare.

## API

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/links` | Create a short link. JSON body: `{"url":"https://example.com","alias":"optional"}`. |
| `GET` | `/api/links/:code` | Retrieve link details and click count. |
| `GET` | `/:code` | Redirect to the destination with HTTP 302 and count the click. |
| `HEAD` | `/:code` | Redirect with HTTP 302 without incrementing the click count. |
| `GET` | `/api/stars` | Retrieve the GitHub star count. |

Errors are returned as JSON with an `error` field. Applicable status codes include 400, 404, 409, 429, and 503.

## Database

The database schema is maintained in [`db/schema.sql`](db/schema.sql). The application expects the `links` table and its `disabled` flag. Use a Neon pooled connection string for the serverless runtime.

## Project structure

```text
public/             Static frontend
src/worker.mjs      Cloudflare Worker entry point
src/lib/            Shared application helpers
db/schema.sql       PostgreSQL schema
test/               Automated tests
wrangler.jsonc      Wrangler and Worker configuration
.dev.vars.example   Local environment variable template
```

## Contributing

Run `npm test` before opening a pull request. Do not commit secrets, local `.dev.vars`, or generated dependency/cache directories.

## License

MIT
