const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

// 50,000 rounds keeps the CPU cost low enough for Workers.
export async function hashPassword(password, salt = hex(crypto.getRandomValues(new Uint8Array(16)))) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 50000 }, key, 256);
  return `${salt}:${hex(bits)}`;
}

export const verifyPassword = async (password, stored) => (await hashPassword(password, stored.split(":")[0])) === stored;
