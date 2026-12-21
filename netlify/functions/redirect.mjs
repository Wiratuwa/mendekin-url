import { db } from "../../src/lib/db.mjs";
import { CODE_PATTERN } from "../../src/lib/links.mjs";

const notFound = () =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Link not found</title>
<body style="font-family:system-ui;max-width:32rem;margin:4rem auto;padding:0 1rem"><h1>Link not found</h1><p>This short link doesn't exist. <a href="/">Create a new one</a>.</p></body>`,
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
      ? await sql`SELECT original_url FROM links WHERE code = ${code}`
      : await sql`UPDATE links SET click_count = click_count + 1 WHERE code = ${code} RETURNING original_url`;
  if (!rows.length) return notFound();

  // 302, not 301: browsers cache 301s and later visits would skip the counter.
  return new Response(null, {
    status: 302,
    headers: { location: rows[0].original_url, "cache-control": "no-store" },
  });
};

export const config = { path: "/:code", preferStatic: true };
