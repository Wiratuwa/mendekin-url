import { test } from "node:test";
import assert from "node:assert/strict";
import { generateCode, validateAlias, validateUrl, CODE_PATTERN } from "../src/lib/links.mjs";

test("generateCode returns valid codes of the requested length", () => {
  for (let i = 0; i < 200; i++) assert.match(generateCode(), CODE_PATTERN);
  assert.equal(generateCode(10).length, 10);
});

test("validateUrl accepts http(s) and normalizes", () => {
  const r = validateUrl("  https://example.com/a b  ", "short.test");
  assert.equal(r.ok, true);
  assert.equal(r.url, "https://example.com/a%20b");
});

test("validateUrl rejects bad input", () => {
  for (const bad of ["", "   ", "example.com", "javascript:alert(1)", "ftp://x.com", null, 42]) {
    assert.equal(validateUrl(bad, "short.test").ok, false, String(bad));
  }
  assert.equal(validateUrl("https://short.test/abc", "short.test").ok, false);
  assert.equal(validateUrl("https://x.com/" + "a".repeat(2100), "short.test").ok, false);
});

test("validateAlias enforces format and reserved words", () => {
  assert.equal(validateAlias("my-event_1"), null);
  assert.notEqual(validateAlias("ab"), null);
  assert.notEqual(validateAlias("has space"), null);
  assert.notEqual(validateAlias("API"), null);
});
