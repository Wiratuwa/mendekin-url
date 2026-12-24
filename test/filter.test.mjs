import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.mjs";

let sql = [], google = [], reply = () => Response.json({});
globalThis.fetch = async (url, init) => {
  if (String(url).includes("safebrowsing")) { google.push({ url: String(url), init }); return reply(); }
  const q = JSON.parse(init.body); sql.push(q);
  const names = ["code", "original_url", "click_count", "created_at"];
  return Response.json({ command: "INSERT", rowCount: 1, rowAsArray: true,
    fields: names.map((name) => ({ name, dataTypeID: 25 })), rows: [[q.params[0], q.params[1], "0", "2026-12-24"]] });
};
console.warn = () => {};
const post = (body, key) => worker.fetch(new Request("https://mendekin.my.id/api/links", { method: "POST",
  headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  { DATABASE_URL: "postgres://u:p@db.example.test/x", SAFE_BROWSING_KEY: key });

test("spaces in an alias become hyphens", async () => {
  sql = [];
  assert.equal((await post({ url: "https://example.com", alias: "  test   test " })).status, 201);
  assert.equal(sql[0].params[0], "test-test");
});
test("IP, local and other short links are refused", async () => {
  for (const url of ["http://192.168.1.1/x", "http://2130706433/", "http://[::1]/", "http://localhost/a", "https://bit.ly/abc", "https://www.tinyurl.com./a"])
    assert.equal((await post({ url })).status, 400, url);
});
test("flagged URL is refused before it reaches the database", async () => {
  sql = []; google = []; reply = () => Response.json({ matches: [{ threatType: "SOCIAL_ENGINEERING" }] });
  assert.equal((await post({ url: "https://phish.example" }, "k3y")).status, 422);
  assert.equal(sql.length, 0);
  assert.ok(!google[0].url.includes("k3y"));
});
test("Google outage or missing key does not block users", async () => {
  reply = () => new Response("", { status: 500 });
  assert.equal((await post({ url: "https://example.com" }, "k3y")).status, 201);
  google = [];
  assert.equal((await post({ url: "https://example.com" })).status, 201);
  assert.equal(google.length, 0);
});
