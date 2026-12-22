import { db, json, linkResponse } from "../../src/lib/db.mjs";
import { CODE_PATTERN } from "../../src/lib/links.mjs";

export default async (req, context) => {
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405, { allow: "GET" });

  const code = context.params.code;
  if (!CODE_PATTERN.test(code)) return json({ error: "Link not found." }, 404);

  const rows = await db()`
    SELECT code, original_url, click_count, created_at FROM links WHERE code = ${code} AND NOT disabled`;
  if (!rows.length) return json({ error: "Link not found." }, 404);
  return json(linkResponse(rows[0], new URL(req.url).origin));
};

export const config = { path: "/api/links/:code" };
