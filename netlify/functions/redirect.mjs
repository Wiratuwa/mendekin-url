import { db } from "../../src/lib/db.mjs";
import { CODE_PATTERN } from "../../src/lib/links.mjs";

const notFound = () =>
  new Response(
    `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mendekin · 404</title>
<body style="font-family:system-ui;background:#F4FAF9;color:#0B2E33;max-width:32rem;margin:4rem auto;padding:0 1rem"><h1 data-i="eNotFound">Link tidak ditemukan.</h1><p><a style="display:inline-block;padding:.75rem 1.25rem;border-radius:12px;background:#126B6F;color:#fff;text-decoration:none" href="/" data-i="nfA">Buat link baru</a></p><script type="module">import{apply}from"/i18n.js";apply()</script></body></html>`,
    { status: 404, headers: { "content-type": "text/html; charset=utf-8" } },
  );

export default async (req, context) => {
  const code = context.params.code;
  if (!CODE_PATTERN.test(code)) return notFound();

  const sql = db();
  // HEAD requests (link checkers, previews) must not inflate the counter.
  // For GET, the count and the lookup happen in one atomic statement.
  const rows =
    req.method === "HEAD"
      ? await sql`SELECT original_url FROM links WHERE code = ${code} AND NOT disabled`
      : await sql`UPDATE links SET click_count = click_count + 1 WHERE code = ${code} AND NOT disabled RETURNING original_url`;
  if (!rows.length) return notFound();

  // 302, not 301: browsers cache 301s and later visits would skip the counter.
  return new Response(null, {
    status: 302,
    headers: { location: rows[0].original_url, "cache-control": "no-store" },
  });
};

export const config = { path: "/:code", preferStatic: true };
