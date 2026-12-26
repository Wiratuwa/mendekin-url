import { neon } from "@neondatabase/serverless";
import {
  CODE_PATTERN,
  generateCode,
  normalizeAlias, validateAlias,
  validateUrl,
} from "./lib/links.mjs";
import { hashPassword, verifyPassword } from "./lib/password.mjs";
import { api, notify } from "./lib/api.mjs";
import { isUnsafe } from "./lib/safe.mjs";
import { SECURITY_HEADERS } from "./lib/headers.mjs";

const MAX_BODY = 8192;
const EXPIRY = { "": null, "1d": 1, "7d": 7, "30d": 30 };
const PREVIEW_BOTS = /^WhatsApp\/|Discordbot|facebookexternalhit|Facebot|meta-externalagent|TelegramBot|Twitterbot|Slackbot|LinkedInBot/i;
const OWN_HOSTS = ["mendekin.my.id", "www.mendekin.my.id", "mendekin.wiratetualoysius.workers.dev"];
// Event name and Cloudflare ray id only: no IP, URL or token.
const suspicious = (event, request) => console.warn(JSON.stringify({ event, ray: request.headers.get("cf-ray") }));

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
    original_url: row.protected === true ? null : row.original_url,
    protected: row.protected === true,
    expires_at: row.expires_at ?? null,
    click_count: Number(row.click_count ?? 0),
    created_at: row.created_at,
  };
}

function page(method, status, body, script) {
  const html = `<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mendekin</title>
<link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><script src="/theme.js"></script><link rel="stylesheet" href="/style.css"><script type="module" src="/busy.js"></script><body><main class="sheet nf">${body}</main><script type="module" src="${script}"></script></body></html>`;
  return new Response(method === "HEAD" ? null : html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    },
  });
}

const notFound = (method = "GET", key = "eNotFound", status = 404) =>
  page(method, status, `<img class="nf-mascot" src="/mascot-stamp.webp" width="180" height="180" alt=""><span class="nf-stamp" aria-hidden="true">${status}</span><h1 data-i="${key}">Link tidak ditemukan.</h1><a class="btn" href="/" data-i="nfA">Buat link baru</a>`, "/404.js");

const unlockPage = (method) => {
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mendekin · Link dikunci</title>
<meta name="robots" content="noindex,nofollow">
<link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<script src="/theme.js"></script><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/form-vintage.css"><script type="module" src="/busy.js"></script></head>
<body><div class="sheet first fx-mesh-hero">
<header class="top"><div class="wrap"><nav>
  <div class="pills"><a class="chip" href="/" data-i="home">Beranda</a></div>
  <a class="brand" href="/">Mendekin</a>
  <div class="pills r"><button class="chip" type="button" data-l="id">ID</button><button class="chip" type="button" data-l="en">EN</button><button class="theme" type="button" role="switch" aria-checked="false" data-theme-toggle data-a="dark" aria-label="Mode gelap"><span></span></button></div>
</nav></div></header>
<main class="unlock-main">
  <div class="wrap unlock-head">
    <div class="art"><img class="nf-mascot mascot-breathe" src="/mascot-stamp.webp" width="704" height="892" alt=""></div>
    <span class="nf-stamp" data-i="stLocked" aria-hidden="true">KUNCI</span>
    <h1 data-i="unlockH">Link ini dikunci</h1>
    <p class="unlock-sub" data-i="unlockP">Masukkan password untuk membuka tautan tujuan.</p>
  </div>
  <div class="wrap form-wrap unlock-wrap fx-glow-wrap">
    <img class="obj l obj-float" src="/objects/scissors.svg" width="120" height="120" alt="">
    <img class="obj r obj-float d2" src="/objects/envelope.svg" width="120" height="120" alt="">
    <div class="slab">
      <div class="unlock-pill-row"><span class="unlock-pill" id="unlock-code">mendekin.my.id</span></div>
      <form id="unlock" novalidate>
        <label for="pw" data-i="passReq">Password</label>
        <div class="unlock-field">
          <input id="pw" type="password" maxlength="64" autocomplete="current-password" required>
          <button class="unlock-eye" id="pw-eye" type="button" aria-pressed="false" data-i="pwShow">Tampil</button>
        </div>
        <p class="error" id="error" role="alert"></p>
        <div class="unlock-actions"><button class="btn fx-glow-btn" id="unlock-btn" type="submit" data-i="unlockB">Buka link</button></div>
        <p class="agree"><a class="chip" href="/" data-i="nfA">Buat link baru</a></p>
      </form>
    </div>
  </div>
</main>
</div>
<div class="dots"></div>
<footer><div class="wrap"><div class="cols">
<div><b data-i="prod">Produk</b><a href="/#form" data-i="tabL">Link pendek</a><a href="/#lookup" data-i="checkH">Cek jumlah klik</a><a href="/#how" data-i="howH">Cara kerja</a></div>
<div><b data-i="proj">Proyek</b><a href="https://github.com/Wiratuwa/mendekin-url">GitHub</a><a href="https://github.com/Wiratuwa/mendekin-url/issues" data-i="report">Laporkan masalah</a><a href="/developers.html">Are you a developer?</a></div>
<div><b data-i="legal">Legal</b><a href="/privacy.html" data-i="privacy">Privasi</a><a href="/terms.html" data-i="terms">Ketentuan</a></div></div>
<span class="brand" aria-hidden="true">Mendekin</span></div></footer>
<script type="module" src="/unlock.js"></script></body></html>`;
  return new Response(method === "HEAD" ? null : html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    },
  });
};

const previewCard = (origin) =>
  new Response(`<!doctype html><meta charset="utf-8"><title>Link pendek Mendekin</title><meta property="og:title" content="Link pendek Mendekin"><meta property="og:image" content="${origin}/apple-touch-icon.png">`, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });

const isJson = (request) => request.headers.get("content-type")?.toLowerCase().startsWith("application/json");

async function limited(limiter, key) {
  return limiter ? !(await limiter.limit({ key })).success : false;
}

async function unlock(request, env, code, later) {
  if (request.method !== "POST" || !isJson(request)) return json({ error: "Method not allowed." }, 405);
  if (await limited(env.UNLOCK_LIMITER, `${request.headers.get("CF-Connecting-IP")}:${code}`)) return json({ error: "Too many requests." }, 429);
  const { password } = await request.json().catch(() => ({}));
  const sql = db(env);
  const [row] = await sql`SELECT original_url, password_hash, api_key_id FROM links WHERE code = ${code} AND NOT disabled AND (expires_at IS NULL OR expires_at > now())`;
  if (!row?.password_hash) return json({ error: "Link not found." }, 404);
  if (typeof password !== "string" || password.length > 64 || !(await verifyPassword(password, row.password_hash))) return json({ error: "Wrong password." }, 403);
  await sql`UPDATE links SET click_count = click_count + 1 WHERE code = ${code}`;
  await later(notify(env, sql, row.api_key_id, { event: "link.clicked", code }));
  return json({ url: row.original_url });
}

async function report(request, env) {
  if (request.method !== "POST" || !isJson(request)) return json({ error: "Method not allowed." }, 405);
  if (await limited(env.REPORT_LIMITER, request.headers.get("CF-Connecting-IP") || "unknown")) return json({ error: "Too many requests." }, 429);
  const { code } = await request.json().catch(() => ({}));
  if (!CODE_PATTERN.test(code ?? "")) return json({ error: "Link not found." }, 404);
  await db(env)`INSERT INTO reports (code) SELECT code FROM links WHERE code = ${code}`;
  return json({ ok: true }, 202);
}

async function createLink(request, env, keyId = null) {
  if (request.method !== "POST") {
    return json({ error: "Method not allowed." }, 405, { allow: "POST" });
  }

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (env.CREATE_LINK_LIMITER) {
    const { success } = await env.CREATE_LINK_LIMITER.limit({ key: ip });
    if (!success) {
      suspicious("create_rate_limited", request);
      return json({ error: "Too many requests. Try again in a minute." }, 429);
    }
  }

  // A JSON content type forces a CORS preflight, so other sites cannot post from a visitor's browser.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return json({ error: "Content-Type must be application/json." }, 415);
  }
  if (Number(request.headers.get("content-length")) > MAX_BODY) return json({ error: "Request body too large." }, 413);
  const text = await request.text();
  if (text.length > MAX_BODY) return json({ error: "Request body too large." }, 413);

  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: "Request body must be JSON." }, 400);
  }

  const { origin, host } = new URL(request.url);
  const check = validateUrl(body?.url, [host, ...OWN_HOSTS]);
  if (!check.ok) suspicious("url_rejected", request);
  if (!check.ok) return json({ error: check.error }, 400);

  const days = EXPIRY[body?.expires_in ?? ""];
  if (days === undefined) return json({ error: "Invalid expiry." }, 400);
  const password = body?.password || "";
  if (password && (typeof password !== "string" || password.length < 4 || password.length > 64)) return json({ error: "Password must be 4 to 64 characters." }, 400);
  const hash = password ? await hashPassword(password) : null;
  const hide = body?.hide_preview === true;

  const sql = db(env);
  const alias = typeof body?.alias === "string" ? normalizeAlias(body.alias) : "";

  if (alias) {
    const problem = validateAlias(alias);
    if (problem) return json({ error: problem }, 400);
    if (!problem && (await isUnsafe(check.url, env.SAFE_BROWSING_KEY))) return unsafe(request);

    const rows = await sql`
      INSERT INTO links (code, original_url, expires_at, password_hash, hide_preview, api_key_id)
      VALUES (${alias}, ${check.url}, now() + make_interval(days => ${days}::int), ${hash}, ${hide}, ${keyId})
      ON CONFLICT (code) DO NOTHING
      RETURNING code, original_url, click_count, created_at, expires_at, password_hash IS NOT NULL AS protected
    `;
    if (!rows.length) return json({ error: "That alias is already taken." }, 409);
    return json(linkResponse(rows[0], origin), 201);
  }

  if (!alias && (await isUnsafe(check.url, env.SAFE_BROWSING_KEY))) return unsafe(request);

  for (let attempt = 0; attempt < 5; attempt++) {
    const rows = await sql`
      INSERT INTO links (code, original_url, expires_at, password_hash, hide_preview, api_key_id)
      VALUES (${generateCode()}, ${check.url}, now() + make_interval(days => ${days}::int), ${hash}, ${hide}, ${keyId})
      ON CONFLICT (code) DO NOTHING
      RETURNING code, original_url, click_count, created_at, expires_at, password_hash IS NOT NULL AS protected
    `;
    if (rows.length) return json(linkResponse(rows[0], origin), 201);
  }

  return json({ error: "Could not generate a unique code. Try again." }, 503);
}

function unsafe(request) {
  suspicious("unsafe_url", request);
  return json({ error: "That link is flagged as unsafe." }, 422);
}

async function getLink(request, env, code) {
  if (request.method !== "GET") {
    return json({ error: "Method not allowed." }, 405, { allow: "GET" });
  }
  if (!CODE_PATTERN.test(code)) return json({ error: "Link not found." }, 404);
  // Slows down guessing of aliases.
  if (env.LOOKUP_LIMITER) {
    const { success } = await env.LOOKUP_LIMITER.limit({ key: request.headers.get("CF-Connecting-IP") || "unknown" });
    if (!success) {
      suspicious("lookup_rate_limited", request);
      return json({ error: "Too many requests. Try again in a minute." }, 429);
    }
  }

  const rows = await db(env)`
    SELECT code, original_url, click_count, created_at, expires_at, password_hash IS NOT NULL AS protected
    FROM links
    WHERE code = ${code} AND NOT disabled AND (expires_at IS NULL OR expires_at > now())
  `;
  if (!rows.length) return json({ error: "Link not found." }, 404);

  return json(linkResponse(rows[0], new URL(request.url).origin));
}

async function redirect(request, env, code, later) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed.", {
      status: 405,
      headers: { allow: "GET, HEAD", "cache-control": "no-store" },
    });
  }
  if (!CODE_PATTERN.test(code)) return notFound(request.method);

  const sql = db(env);
  const bot = PREVIEW_BOTS.test(request.headers.get("user-agent") ?? "");
  const go = (location) => new Response(null, { status: 302, headers: { location, "cache-control": "no-store", "x-content-type-options": "nosniff" } });

  // Only people count as clicks, not preview bots or HEAD checks.
  if (!bot && request.method === "GET") {
    const [hit] = await sql`UPDATE links SET click_count = click_count + 1 WHERE code = ${code} AND NOT disabled AND password_hash IS NULL AND (expires_at IS NULL OR expires_at > now()) RETURNING original_url, api_key_id`;
    if (hit) {
      if (hit.api_key_id) await later(notify(env, sql, hit.api_key_id, { event: "link.clicked", code }));
      return go(hit.original_url);
    }
  }
  const [row] = await sql`SELECT original_url, hide_preview, password_hash IS NOT NULL AS protected, COALESCE(expires_at <= now(), false) AS expired FROM links WHERE code = ${code} AND NOT disabled`;
  if (!row) return notFound(request.method);
  if (row.expired === true) return notFound(request.method, "eExpired", 410);
  if (bot && (row.hide_preview === true || row.protected === true)) return previewCard(new URL(request.url).origin);
  if (row.protected === true) return unlockPage(request.method);
  return go(row.original_url);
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

async function route(request, env, later) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (path === "/api/links") return await createLink(request, env);
      if (path === "/api/report") return await report(request, env);
      const locked = path.match(/^\/api\/links\/([A-Za-z0-9_-]{3,32})\/unlock$/);
      if (locked) return await unlock(request, env, locked[1], later);
      if (path.startsWith("/api/links/")) {
        let code = "";
        try {
          code = decodeURIComponent(path.slice("/api/links/".length));
        } catch {}
        return await getLink(request, env, code);
      }
      if (path === "/api/stars") {
        if (request.method !== "GET") {
          return json({ error: "Method not allowed." }, 405, { allow: "GET" });
        }
        return await stars(env);
      }
      if (path.startsWith("/api/v1/")) return await api(request, env, { sql: db(env), create: createLink, later });
      if (path.startsWith("/api/")) return json({ error: "Not found." }, 404);

      const match = path.match(/^\/([^/]+)\/?$/);
      if (match) {
        let code;
        try {
          code = decodeURIComponent(match[1]);
        } catch {
          return notFound(request.method);
        }
        return await redirect(request, env, code, later);
      }

      return notFound(request.method);
    } catch (error) {
      console.error("Mendekin Worker error:", String(error?.stack || error).replace(/postgres(ql)?:\/\/\S+/gi, "postgres://***"));
      if (path.startsWith("/api/")) {
        return json({ error: "Service temporarily unavailable." }, 503);
      }
      return new Response("Service temporarily unavailable.", {
        status: 503,
        headers: { "cache-control": "no-store" },
      });
    }
}

export default {
  async fetch(request, env, ctx) {
    // Webhooks are sent after the response, so visitors never wait for them.
    const later = (job) => {
      const safe = job.catch(() => console.warn(JSON.stringify({ event: "webhook_failed" })));
      return ctx?.waitUntil ? ctx.waitUntil(safe) : safe;
    };
    const response = await route(request, env, later);
    const secured = new Response(response.body, response);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) secured.headers.set(name, value);
    return secured;
  },
};
