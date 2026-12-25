// Runs the real Worker and Neon driver; only the network call to the database is faked.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import worker from "../src/worker.mjs";

const env = { DATABASE_URL: "postgres://u:p@db.example.test/x" };
let queries = [], dbDown = false, logs = [];
globalThis.fetch = async (_url, init) => {
  if (dbDown) throw new Error("boom postgres://u:supersecret@host/x");
  const q = JSON.parse(init.body);
  queries.push(q);
  const hit = /^\s*(INSERT|UPDATE)/.test(q.query) || q.params[0] === "abc1234";
  const names = ["code", "original_url", "click_count", "created_at"];
  return Response.json({ command: "SELECT", rowCount: hit ? 1 : 0, rowAsArray: true,
    fields: names.map((name) => ({ name, dataTypeID: 25 })),
    rows: hit ? [["abc1234", "https://example.com/", "0", "2026-12-23"]] : [] });
};
console.warn = console.error = (...a) => logs.push(a.join(" "));
const call = (path, init, extra) => worker.fetch(new Request("https://mendekin.my.id" + path, init), { ...env, ...extra });
const post = (body, type = "application/json", extra) =>
  call("/api/links", { method: "POST", headers: { "content-type": type }, body: typeof body === "string" ? body : JSON.stringify(body) }, extra);

test("normal use still works", async () => {
  assert.equal((await post({ url: "https://example.com" })).status, 201);
  assert.equal((await call("/api/links/abc1234")).status, 200);
  assert.equal((await call("/abc1234")).status, 302);
});
test("queries are parameterised", async () => {
  queries = [];
  await post({ url: "https://example.com/?q=';DROP TABLE links;--", alias: "ok-alias" });
  assert.ok(!queries[0].query.includes("DROP"));
  assert.ok(queries[0].params.some((p) => p.includes("DROP")));
});
test("hostile input is rejected", async () => {
  for (const url of ["javascript:alert(1)", "data:text/html,x", "https://bank.com@evil.test/", "https://mendekin.my.id./a", "https://mendekin.wiratetualoysius.workers.dev/a"])
    assert.equal((await post({ url })).status, 400, url);
  assert.equal((await post({ url: "https://example.com" }, "text/plain")).status, 415);
  assert.equal((await post("x".repeat(9000))).status, 413);
  assert.equal((await call("/api/links/%E0%A4%A")).status, 404);
});
test("limits are enforced and logged without the URL", async () => {
  logs = [];
  const no = { limit: async () => ({ success: false }) };
  assert.equal((await post({ url: "https://private.test" }, undefined, { CREATE_LINK_LIMITER: no })).status, 429);
  assert.equal((await call("/api/links/abc1234", {}, { LOOKUP_LIMITER: no })).status, 429);
  assert.equal(logs.length, 2);
  assert.ok(!logs.join().includes("private.test"));
});
test("errors hide internals and logs hide credentials", async () => {
  dbDown = true; logs = [];
  const res = await call("/api/links/abc1234");
  dbDown = false;
  assert.equal(res.status, 503);
  assert.ok(!(await res.text()).includes("supersecret"));
  assert.ok(!logs.join().includes("supersecret"));
});
test("security headers on Worker and static responses; no inline script", async () => {
  const res = await call("/nope/nope");
  const csp = res.headers.get("content-security-policy");
  assert.match(csp ?? "", /script-src 'self'/);
  assert.match(res.headers.get("strict-transport-security"), /max-age=31536000/);
  assert.ok(readFileSync("public/_headers", "utf8").includes(csp));
  assert.ok(!/<script(?![^>]*src=)/.test(await res.text()));
});
test("public HTML has no inline script or style, and footer links to developers", () => {
  for (const name of ["index.html", "privacy.html", "terms.html", "developers.html"]) {
    const html = readFileSync(`public/${name}`, "utf8");
    assert.ok(!/<script(?![^>]*src=)/.test(html), `inline script in ${name}`);
    assert.ok(!/\sstyle\s*=/.test(html), `inline style in ${name}`);
    assert.match(html, /<footer>[\s\S]*href="\/developers\.html"[\s\S]*<\/footer>/, `footer developer link missing in ${name}`);
  }
  const index = readFileSync("public/index.html", "utf8");
  assert.ok(!index.includes("dev-cta"), "old dev-cta button should be removed");
  assert.ok(!index.includes('id="refresh"'), "refresh button should be removed");
  assert.ok(!existsSync("public/vendor/anime.js"), "anime.js should be removed");
  assert.ok(existsSync("public/motion-kit.js"), "motion-kit.js should exist");
  assert.ok(existsSync("DESIGN.md"), "DESIGN.md should exist");
  assert.ok(!existsSync("public/grain.png"), "grain.png should be removed");
  assert.ok(existsSync("public/cursors/cursor.svg"), "cursor.svg should exist");
  assert.ok(existsSync("public/cursors/pointer.svg"), "pointer.svg should exist");
});
test("worker-rendered 404 page has no inline script or style", async () => {
  const html = await (await call("/nope/nope")).text();
  assert.ok(!/<script(?![^>]*src=)/.test(html));
  assert.ok(!/\sstyle\s*=/.test(html));
  assert.ok(html.includes("mascot-stamp.webp"));
});
