const $ = (s) => document.querySelector(s);
const say = (text) => ($("#out").textContent = text);

async function call(path, method = "GET", body) {
  const headers = { "content-type": "application/json" };
  if ($("#key").value) headers.authorization = `Bearer ${$("#key").value.trim()}`;
  const res = await fetch(`/api/v1/${path}`, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed.");
  return data;
}
const on = (id, run) => $(id).addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  say("Working…");
  try { await run(); } catch (err) { say(err.message); }
  btn.disabled = false;
});

on("#make", async () => {
  $("#key").value = "";
  $("#key").value = (await call("keys", "POST")).api_key;
  say("Key created. Copy it now; it cannot be shown again.");
});
on("#revoke", async () => { await call("keys", "DELETE"); $("#key").value = ""; say("Key revoked."); });
on("#add", async () => { const hook = await call("webhooks", "POST", { url: $("#hook").value }); say(`Added. ID ${hook.id}\nSigning secret (shown once): ${hook.secret}`); });
on("#list", async () => { const { webhooks } = await call("webhooks"); say(webhooks.map((h) => `${h.id}  ${h.url}`).join("\n") || "No webhooks yet."); });
on("#remove", async () => { await call(`webhooks/${encodeURIComponent($("#hook-id").value)}`, "DELETE"); say("Removed."); });
