import { neon } from "@neondatabase/serverless";
import {
  CODE_PATTERN,
  generateCode,
  validateAlias,
  validateUrl,
} from "./lib/links.mjs";

let sqlClient;
let sqlConnectionString;

function db(env) {
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  if (!sqlClient || sqlConnectionString !== env.DATABASE_URL) {
    sqlClient = neon(env.DATABASE_URL);
    sqlConnectionString = env.DATABASE_URL;
  }
  return sqlClient;
}

function json(body, status = 200, headers = {}) {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      ...headers,
    },
  });
}

function linkResponse(row, origin) {
  return {
    code: row.code,
    short_url: `${origin}/${row.code}`,
    original_url: row.original_url,
    click_count: Number(row.click_count ?? 0),
    created_at: row.created_at,
  };
}

function notFound(method = "GET") {
  const html = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mendekin · 404</title>
<link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><script src="/theme.js"></script><link rel="stylesheet" href="/style.css"><script type="module" src="/busy.js"></script><body><div class="sheet nf"><h1 data-i="eNotFound">Link tidak ditemukan.</h1><a class="btn" href="/" data-i="nfA">Buat link baru</a></div><script type="module">import{apply}from"/i18n.js";apply()</script></body></html>`;
  return new Response(method === "HEAD" ? null : html, {
    status: 404,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    },
  });
}

async function createLink(request, env) {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405, { allow: "POST" });
  }

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (env.CREATE_LINK_LIMITER) {
    const { success } = await env.CREATE_LINK_LIMITER.limit({ key: ip });
    if (!success) return json({ error: "Too many requests. Try again in a minute." }, 429);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be JSON." }, 400);
  }

  const { origin, host } = new URL(request.url);
  const check = validateUrl(body?.url, host);
  if (!check.ok) return json({ error: check.error }, 400);

  const sql = db(env);
  const alias = typeof body?.alias === "string" ? body.alias.trim() : "";

  if (alias) {
    const problem = validateAlias(alias);
    if (problem) return json({ error: problem }, 400);

    const rows = await sql`
      INSERT INTO links (code, original_url) VALUES (${alias}, ${check.url})
      ON CONFLICT (code) DO NOTHING
      RETURNING code, original_url, click_count, created_at
    `;
    if (!rows.length) return json({ error: "That alias is already taken." }, 409);
    return json(linkResponse(rows[0], origin), 201);
  }

  for (let attempt = 0; attempt < 5; attempt++) {
    const rows = await sql`
      INSERT INTO links (code, original_url) VALUES (${generateCode()}, ${check.url})
      ON CONFLICT (code) DO NOTHING
      RETURNING code, original_url, click_count, created_at
    `;
    if (rows.length) return json(linkResponse(rows[0], origin), 201);
  }

  return json({ error: "Could not generate a unique code. Try again." }, 503);
}

async function getLink(request, env, code) {
  if (request.method !== "GET") {
    return json({ error: "Method not allowed." }, 405, { allow: "GET" });
  }
  if (!CODE_PATTERN.test(code)) return json({ error: "Link not found." }, 404);

  const rows = await db(env)`
    SELECT code, original_url, click_count, created_at
    FROM links
    WHERE code = ${code} AND NOT disabled
  `;
  if (!rows.length) return json({ error: "Link not found." }, 404);

  return json(linkResponse(rows[0], new URL(request.url).origin));
}

async function redirect(request, env, code) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed.", {
      status: 405,
      headers: { allow: "GET, HEAD", "cache-control": "no-store" },
    });
  }
  if (!CODE_PATTERN.test(code)) return notFound(request.method);

  const sql = db(env);
  const rows = request.method === "HEAD"
    ? await sql`SELECT original_url FROM links WHERE code = ${code} AND NOT disabled`
    : await sql`UPDATE links SET click_count = click_count + 1 WHERE code = ${code} AND NOT disabled RETURNING original_url`;

  if (!rows.length) return notFound(request.method);

  return new Response(null, {
    status: 302,
    headers: {
      location: rows[0].original_url,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

// Kept in memory per isolate so visitors' polling does not exhaust GitHub's rate limit.
let starCache = { at: 0, value: null };

async function stars(env) {
  const ttl = env.GITHUB_TOKEN ? 30_000 : 300_000;
  if (Date.now() - starCache.at > ttl) {
    starCache.at = Date.now();
    const headers = { accept: "application/vnd.github+json", "user-agent": "mendekin" };
    if (env.GITHUB_TOKEN) headers.authorization = `Bearer ${env.GITHUB_TOKEN}`;
    const response = await fetch("https://api.github.com/repos/Wiratuwa/mendekin-url", { headers }).catch(() => null);
    if (response?.ok) starCache.value = (await response.json()).stargazers_count;
  }
  if (starCache.value === null) return new Response(null, { status: 502 });
  return json({ stars: starCache.value });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === "/api/links") return await createLink(request, env);
      if (path.startsWith("/api/links/")) {
        const code = decodeURIComponent(path.slice("/api/links/".length));
        return await getLink(request, env, code);
      }
      if (path === "/api/stars") {
        if (request.method !== "GET") {
          return json({ error: "Method not allowed." }, 405, { allow: "GET" });
        }
        return await stars(env);
      }
      if (path.startsWith("/api/")) return json({ error: "Not found." }, 404);

      const match = path.match(/^\/([^/]+)\/?$/);
      if (match) {
        let code;
        try {
          code = decodeURIComponent(match[1]);
        } catch {
          return notFound(request.method);
        }
        return await redirect(request, env, code);
      }

      return notFound(request.method);
    } catch (error) {
      console.error("Mendekin Worker error:", error);
      if (path.startsWith("/api/")) {
        return json({ error: "Service temporarily unavailable." }, 503);
      }
      return new Response("Service temporarily unavailable.", {
        status: 503,
        headers: { "cache-control": "no-store" },
      });
    }
  },
};
