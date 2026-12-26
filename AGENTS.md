# Mendekin — Agent Instructions (Antigravity)

Project instructions for Antigravity working in this repository.

## Workflow: Deploy & Git

1. **Verify before deploy**: Run `npm test` after making changes and confirm all tests pass.
2. **Always deploy**: After completing and verifying changes, always run `npx wrangler deploy` to publish to Cloudflare Workers.
3. **Never commit or push automatically**: Do **not** run `git add`, `git commit`, or `git push`. Instead, at the end of your reply, provide the exact ready-to-run Git CLI commands (staging only the modified/added project files, with a clear commit message).

## Project Conventions

- **Stack**: Cloudflare Workers (`src/worker.mjs`) + static assets (`public/`) + Neon Postgres (`db/schema.sql`).
- **Strict CSP**: `default-src 'self'; script-src 'self'` — zero inline `<script>` or `style="..."` attributes in HTML or Worker-rendered pages; all fonts and vendor scripts must be self-hosted in `public/`.
- **Typography**: Self-hosted in `public/fonts/` — `Londrina Solid` (`LS`) for display/labels/tabs, `Damion` (`DM`) for script headings, `Fredoka` (`FD`) for body/inputs/docs.
- **Button stacking rule**: `.btn` / `.link-btn` use `::before { z-index: -1 }` for the offset halftone shadow and `[aria-busy=true]::after` for loading spinners. Never add `transform`, `filter`, or `isolation: isolate` directly to `.btn` / `.link-btn` with `::before`, and keep `isolation: isolate` on their parent containers.
- **Tests**: `npm test` (`node --test`).
