// Public API (/api/v1): API keys, own links, webhooks.
import { CODE_PATTERN, validateUrl } from "./links.mjs";

const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const sha256 = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const json = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
const limited = async (limiter, key) => (limiter ? !(await limiter.limit({ key })).success : false);

async function send(url, secret, payload) {
  const body = JSON.stringify(payload);
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = hex(await crypto.subtle.sign("HMAC", key, enc.encode(body)));
  return fetch(url, { method: "POST", body, redirect: "manual", signal: AbortSignal.timeout(3000),
    headers: { "content-type": "application/json", "x-mendekin-signature": `sha256=${signature}` } });
}

export async function notify(env, sql, keyId, payload) {
  if (!keyId || (await limited(env.WEBHOOK_LIMITER, String(keyId)))) return;
  const hooks = await sql`SELECT url, secret FROM webhooks WHERE api_key_id = ${keyId}`;
  await Promise.allSettled(hooks.map((h) => send(h.url, h.secret, { ...payload, at: new Date().toISOString() })));
}

export async function api(request, env, { sql, create, later }) {
  const { pathname, origin, host } = new URL(request.url);
  const [resource, id, extra] = pathname.slice("/api/v1/".length).split("/");
  const method = request.method;
  if (extra !== undefined) return json({ error: "Not found." }, 404);

  if (resource === "keys" && method === "POST") {
    if (await limited(env.KEY_LIMITER, request.headers.get("CF-Connecting-IP") || "unknown")) return json({ error: "Too many requests." }, 429);
    const key = `mk_${random()}`;
    await sql`INSERT INTO api_keys (key_hash) VALUES (${await sha256(key)})`;
    return json({ api_key: key }, 201);
  }

  const token = request.headers.get("authorization")?.match(/^Bearer (mk_[0-9a-f]{64})$/)?.[1];
  const [owner] = token ? await sql`SELECT id FROM api_keys WHERE key_hash = ${await sha256(token)} AND revoked_at IS NULL` : [];
  if (!owner) return json({ error: "Missing or invalid API key." }, 401);
  if (await limited(env.API_LIMITER, String(owner.id))) return json({ error: "Too many requests." }, 429);

  if (resource === "keys" && method === "DELETE" && !id) {
    await sql`DELETE FROM webhooks WHERE api_key_id = ${owner.id}`;
    await sql`UPDATE api_keys SET revoked_at = now() WHERE id = ${owner.id}`;
    return json({ ok: true });
  }

  if (resource === "links") {
    if (!id && method === "POST") {
      const res = await create(request, env, owner.id);
      if (res.status === 201) {
        const { code, short_url } = await res.clone().json();
        await later(notify(env, sql, owner.id, { event: "link.created", code, short_url }));
      }
      return res;
    }
    if (!id && method === "GET") {
      return json({ links: await sql`SELECT code, original_url, click_count, created_at, expires_at FROM links WHERE api_key_id = ${owner.id} AND NOT disabled ORDER BY id DESC LIMIT 50` });
    }
    if (CODE_PATTERN.test(id ?? "") && (method === "GET" || method === "DELETE")) {
      const rows = method === "GET"
        ? await sql`SELECT code, original_url, click_count, created_at, expires_at FROM links WHERE code = ${id} AND api_key_id = ${owner.id} AND NOT disabled`
        : await sql`UPDATE links SET disabled = true WHERE code = ${id} AND api_key_id = ${owner.id} AND NOT disabled RETURNING code`;
      return rows.length ? json(rows[0]) : json({ error: "Link not found." }, 404);
    }
  }

  if (resource === "webhooks") {
    if (!id && method === "GET") return json({ webhooks: await sql`SELECT id, url FROM webhooks WHERE api_key_id = ${owner.id} ORDER BY id` });
    if (/^\d{1,15}$/.test(id ?? "") && method === "DELETE") {
      await sql`DELETE FROM webhooks WHERE id = ${id} AND api_key_id = ${owner.id}`;
      return json({ ok: true });
    }
    if (!id && method === "POST") {
      const body = await request.json().catch(() => ({}));
      const check = validateUrl(body?.url, [host]);
      if (!check.ok || !check.url.startsWith("https://")) return json({ error: "Use a public https:// URL." }, 400);
      const [{ n }] = await sql`SELECT count(*)::int AS n FROM webhooks WHERE api_key_id = ${owner.id}`;
      if (n >= 3) return json({ error: "Maximum 3 webhooks per key." }, 409);
      // The endpoint must echo the challenge, so nobody can aim webhooks at a site they do not control.
      const secret = random(), challenge = random();
      const reply = await send(check.url, secret, { event: "ping", challenge }).then((r) => (r.ok ? r.text() : ""), () => "");
      if (!reply.includes(challenge)) return json({ error: "Endpoint did not echo the challenge." }, 422);
      const [hook] = await sql`INSERT INTO webhooks (api_key_id, url, secret) VALUES (${owner.id}, ${check.url}, ${secret}) ON CONFLICT (api_key_id, url) DO NOTHING RETURNING id`;
      return hook ? json({ id: hook.id, url: check.url, secret }, 201) : json({ error: "Already registered." }, 409);
    }
  }
  return json({ error: "Not found." }, 404);
}
