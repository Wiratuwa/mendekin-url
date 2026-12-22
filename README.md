# Mendekin — Netlify

Mendekin is a free, open-source URL shortener. This branch, `netlify-ver`, preserves the **Netlify deployment** of the v11 implementation: a static frontend served from `public/`, Netlify Functions for the API and redirects, and Neon PostgreSQL for persistent data.

> **Branch note:** This is the legacy Netlify deployment branch. The active Cloudflare Workers implementation is maintained separately on the [`main` branch](https://github.com/Wiratuwa/mendekin-url/tree/main).

## Features

- Shorten HTTP and HTTPS URLs
- Optional custom aliases
- HTTP 302 redirects
- Atomic click counting
- Link lookup and click-count retrieval
- JSON API
- Responsive static frontend

## Technology

- **Netlify** — static hosting and serverless Functions
- **Netlify Functions** — link creation, lookup, and redirect handling
- **Neon PostgreSQL** — persistent link data
- **Node.js** — local development and automated tests

## Requirements

- Node.js 20 or newer
- npm
- A Netlify account
- A Neon PostgreSQL database

## Local development

Clone this branch and install its dependencies:

```bash
git clone --branch netlify-ver https://github.com/Wiratuwa/mendekin-url.git
cd mendekin-url
npm install
```

Create a local environment file:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux**
```bash
cp .env.example .env
```

Set `DATABASE_URL` in `.env` to your Neon pooled PostgreSQL connection string:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
```

For a new database, apply the schema once:

```bash
psql "$DATABASE_URL" -f db/schema.sql
```

Start the local Netlify development server:

```bash
npm run dev
```

Netlify CLI normally serves the site at [http://localhost:8888](http://localhost:8888), including local Functions.

Run the tests:

```bash
npm test
```

## Deploy to Netlify

1. Push the repository to GitHub and import it into Netlify as an existing project.
2. In the Netlify site's **Build & deploy → Continuous Deployment → Branches and deploy contexts**, set the production branch to `netlify-ver`. Do not use `main` for this preserved Netlify version; `main` is the Cloudflare implementation.
3. Confirm the build settings from `netlify.toml`:
   - Publish directory: `public`
   - Functions directory: `netlify/functions`
4. Add `DATABASE_URL` under **Site configuration → Environment variables**. Use the Neon pooled connection string.
5. Trigger a deploy of the `netlify-ver` branch.

The repository's `netlify.toml` contains the publish directory, Functions directory, and response headers.

## API

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/links` | Create a short link. JSON body: `{"url":"https://example.com","alias":"optional"}`. |
| `GET` | `/api/links/:code` | Retrieve link details and click count. |
| `GET` | `/:code` | Redirect to the destination with HTTP 302 and count the click. |

Errors are returned as JSON with an `error` field. Typical status codes include 400, 404, 409, and 503.

## Database

The PostgreSQL schema is in [`db/schema.sql`](db/schema.sql). The application uses the `links` table to store short codes, destination URLs, click counts, and creation timestamps.

## Project structure

```text
public/                 Static frontend
netlify/functions/      Netlify serverless Functions
src/lib/                Shared application helpers
db/schema.sql           PostgreSQL schema
test/                   Automated tests
netlify.toml            Netlify build and hosting configuration
.env.example            Local environment variable template
```

## Contributing

Run `npm test` before opening a pull request. Never commit `.env` or other files containing database credentials.

## License

MIT
