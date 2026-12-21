import { neon } from "@neondatabase/serverless";

let sql;

export function db() {
  if (!sql) {
    const url = process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set.");
    sql = neon(url);
  }
  return sql;
}

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });

export const linkResponse = (row, origin) => ({
  code: row.code,
  short_url: `${origin}/${row.code}`,
  original_url: row.original_url,
  click_count: Number(row.click_count ?? 0),
  created_at: row.created_at,
});
