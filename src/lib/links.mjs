const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
export const CODE_LENGTH = 7;
export const MAX_URL_LENGTH = 2048;
export const CODE_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

const RESERVED = new Set(["api", "index.html", "favicon.ico", "robots.txt", "stats", "admin", "privacy", "terms", "developers", "report"]);

/** Random base62 code. Rejects biased bytes so every character is equally likely. */
export function generateCode(length = CODE_LENGTH) {
  const limit = 256 - (256 % ALPHABET.length);
  const out = [];
  while (out.length < length) {
    for (const b of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (b < limit && out.length < length) out.push(ALPHABET[b % ALPHABET.length]);
    }
  }
  return out.join("");
}

/** Returns { ok: true, url } with a normalized URL, or { ok: false, error }. */
const SHORTENERS = new Set(["bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly", "s.id", "rebrand.ly", "ow.ly", "shorturl.at", "buff.ly", "tiny.cc", "t.ly", "rb.gy"]);

export const normalizeAlias = (alias) => alias.trim().replace(/\s+/g, "-");

export function validateUrl(input, ownHost) {
  if (typeof input !== "string" || !input.trim()) return { ok: false, error: "Enter a URL to shorten." };
  const raw = input.trim();
  if (raw.length > MAX_URL_LENGTH) return { ok: false, error: `URL must be ${MAX_URL_LENGTH} characters or fewer.` };
  let url;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, error: "That doesn't look like a valid URL. Include https:// at the start." };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "Only http:// and https:// links can be shortened." };
  }
  const name = url.hostname.replace(/\.$/, "").replace(/^www\./, "");
  if (name.startsWith("[") || /^[\d.]+$/.test(name) || !name.includes(".")) {
    return { ok: false, error: "That is a blocked address: IP addresses and local hosts are not accepted." };
  }
  if (SHORTENERS.has(name)) return { ok: false, error: "Shortening another short link is not accepted." };
  if (url.username || url.password) return { ok: false, error: "Not a valid URL: remove the username and password." };
  const bare = (h) => String(h).toLowerCase().replace(/\.(?=:|$)/, "");
  if ([].concat(ownHost ?? []).some((own) => bare(own) === bare(url.host))) {
    return { ok: false, error: "This link already points to this site." };
  }
  return { ok: true, url: url.href };
}

/** Returns an error message, or null when the alias is acceptable. */
export function validateAlias(alias) {
  if (!CODE_PATTERN.test(alias)) {
    return "Alias must be 3–32 characters: letters, numbers, hyphens or underscores.";
  }
  if (RESERVED.has(alias.toLowerCase())) return "That alias is reserved. Choose another.";
  return null;
}
