import { db, json, linkResponse } from "../../src/lib/db.mjs";
import { generateCode, validateAlias, validateUrl } from "../../src/lib/links.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, { allow: "POST" });

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Request body must be JSON." }, 400);
  }

  const { origin, host } = new URL(req.url);
  const check = validateUrl(body?.url, host);
  if (!check.ok) return json({ error: check.error }, 400);

  const sql = db();
  const alias = typeof body.alias === "string" ? body.alias.trim() : "";

  if (alias) {
    const problem = validateAlias(alias);
    if (problem) return json({ error: problem }, 400);
    const rows = await sql`
      INSERT INTO links (code, original_url) VALUES (${alias}, ${check.url})
      ON CONFLICT (code) DO NOTHING
      RETURNING code, original_url, click_count, created_at`;
    if (!rows.length) return json({ error: "That alias is already taken." }, 409);
    return json(linkResponse(rows[0], origin), 201);
  }

  // Random code; retry on the (rare) collision.
  for (let attempt = 0; attempt < 5; attempt++) {
    const rows = await sql`
      INSERT INTO links (code, original_url) VALUES (${generateCode()}, ${check.url})
      ON CONFLICT (code) DO NOTHING
      RETURNING code, original_url, click_count, created_at`;
    if (rows.length) return json(linkResponse(rows[0], origin), 201);
  }
  return json({ error: "Could not generate a unique code. Try again." }, 503);
};

export const config = {
  path: "/api/links",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
