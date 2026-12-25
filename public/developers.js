import { busy } from "./busy.js";
import { apply } from "./i18n.js";
import { initMotion, pulse, slideTabPill } from "./motion-kit.js";

const $ = (s) => document.querySelector(s);

const copyDict = {
  id: {
    h1: "Developer",
    intro: "Buat link pendek dan terima event klik langsung dari aplikasimu lewat REST API dan webhook bertanda tangan.",
    qs1t: "Buat API key",
    qs1d: "Tekan Buat API key di panel bawah. Simpan di server, jangan di kode browser.",
    qs2t: "Kirim request",
    qs2d: "Tambahkan header Authorization: Bearer mk_... ke setiap endpoint.",
    qs3t: "Pasang webhook",
    qs3d: "Daftarkan URL https:// untuk menerima event link.created dan link.clicked.",
    tabKey: "API Key",
    tabHooks: "Webhooks",
    keyEmpty: "Belum ada API key. Buat key baru atau tempel key lamamu di bawah.",
    keyLabel: "API key kamu",
    keyPh: "Tempel mk_... atau buat key baru",
    show: "Tampil",
    hide: "Sembunyi",
    copy: "Salin",
    copied: "Tersalin",
    copyFail: "Gagal menyalin. Salin manual dari kotak teks.",
    keyOnce: "Simpan key ini sekarang. Hanya tampil sekali dan tidak bisa ditampilkan ulang.",
    makeBtn: "Buat API key",
    revokeBtn: "Cabut key",
    revokeConfirm: "Yakin cabut? Webhook ikut terhapus",
    keyNoStore: "Key hanya berada di memori halaman ini dan tidak pernah disimpan di browser.",
    keyCreated: "API key berhasil dibuat.",
    keyRevoked: "API key dicabut dan semua webhook terkait dihapus.",
    working: "Memproses…",
    hooksNeedKey: "Masukkan atau buat API key terlebih dulu untuk mengelola webhook.",
    goKeyTab: "Ke tab API Key",
    hookUrlL: "URL endpoint webhook (https://)",
    hookAddBtn: "Tambah webhook",
    secretOnce: "Signing secret (hanya tampil sekali). Simpan di server untuk verifikasi signature.",
    hooksListH: "Webhook aktif",
    reload: "Muat ulang",
    hooksEmpty: "Belum ada webhook terdaftar.",
    hookAdded: "Webhook berhasil ditambahkan.",
    hookRemoved: "Webhook dihapus.",
    delBtn: "Hapus",
    delConfirm: "Yakin?",
    loadingHooks: "Memuat daftar webhook…",
    epH: "Daftar endpoint",
    epIntro: "Semua endpoint kecuali POST /api/v1/keys membutuhkan header Authorization: Bearer mk_...",
    exToggle: "Contoh curl",
    epKeysPost: "Membuat API key baru. Batas 3 key per menit per IP.",
    epKeysDel: "Mencabut API key aktif sekaligus menghapus semua webhook miliknya.",
    epLinksPost: "Membuat link pendek. Field opsional: alias, expires_in (1d, 7d, 30d), password (4–64 karakter), hide_preview.",
    epLinksGet: "Menampilkan maksimal 50 link aktif terbaru milik API key ini.",
    epLinkOne: "Menampilkan detail dan jumlah klik satu link milik API key ini.",
    epLinkDel: "Menonaktifkan satu link milik API key ini.",
    epHooksPost: "Mendaftarkan webhook https:// (maksimal 3 per key). Endpoint harus membalas challenge saat didaftarkan.",
    epHooksGet: "Menampilkan daftar webhook milik API key ini.",
    epHooksDel: "Menghapus webhook berdasarkan ID numeriknya.",
    sigH: "Verifikasi signature webhook",
    sigChallenge: "Saat webhook didaftarkan, server mengirim {\"event\":\"ping\",\"challenge\":\"…\"} dan endpoint harus membalas teks yang memuat nilai challenge tersebut (status 2xx).",
    sigVerify: "Setiap pengiriman menyertakan header x-mendekin-signature: sha256=HMAC_SHA256(secret, body). Bandingkan secara constant-time:",
    limH: "Batas request",
    lim1: "60 request per menit per API key.",
    lim2: "10 link baru per menit per alamat IP.",
    lim3: "3 API key baru per menit per alamat IP.",
    lim4: "Maksimal 3 webhook per API key dan 60 pengiriman webhook per menit per key.",
    errH: "Kode error",
    errCode: "Status",
    errMean: "Arti",
    e400: "Input tidak valid (URL, alias, masa berlaku, password, atau JSON rusak).",
    e401: "API key tidak ada, salah format, atau sudah dicabut.",
    e404: "Endpoint atau link tidak ditemukan.",
    e409: "Konflik: alias sudah dipakai, webhook sudah terdaftar, atau batas 3 webhook tercapai.",
    e413: "Body request melebihi batas 8 KB.",
    e415: "Header Content-Type harus application/json.",
    e422: "URL ditandai berbahaya atau endpoint webhook gagal membalas challenge.",
    e429: "Terlalu banyak permintaan (kena rate limit). Tunggu 1 menit lalu coba lagi.",
    e503: "Layanan sementara tidak tersedia atau gagal membuat kode unik.",
    errRate: "Terlalu banyak permintaan. Tunggu 1 menit lalu coba lagi.",
    errAuth: "API key tidak valid atau sudah dicabut.",
    errUrl: "Gunakan URL https:// publik yang valid.",
    errGeneric: "Permintaan gagal. Coba lagi.",
  },
  en: {
    h1: "Developers",
    intro: "Create short links and receive click events straight from your app with a REST API and signed webhooks.",
    qs1t: "Create an API key",
    qs1d: "Press Create API key below. Keep it on your server, never in browser code.",
    qs2t: "Send a request",
    qs2d: "Add Authorization: Bearer mk_... header to each endpoint call.",
    qs3t: "Attach a webhook",
    qs3d: "Register an https:// URL to receive link.created and link.clicked events.",
    tabKey: "API Key",
    tabHooks: "Webhooks",
    keyEmpty: "No API key yet. Create a new key or paste an existing one below.",
    keyLabel: "Your API key",
    keyPh: "Paste mk_... or create a new key",
    show: "Show",
    hide: "Hide",
    copy: "Copy",
    copied: "Copied",
    copyFail: "Copy failed. Select and copy manually.",
    keyOnce: "Save this key now. It is shown once and cannot be recovered.",
    makeBtn: "Create API key",
    revokeBtn: "Revoke key",
    revokeConfirm: "Confirm? Deletes webhooks too",
    keyNoStore: "The key lives only in this page's memory and is never saved in your browser.",
    keyCreated: "API key created.",
    keyRevoked: "API key revoked and its webhooks deleted.",
    working: "Working…",
    hooksNeedKey: "Create or paste an API key first to manage webhooks.",
    goKeyTab: "Go to API Key tab",
    hookUrlL: "Webhook endpoint URL (https://)",
    hookAddBtn: "Add webhook",
    secretOnce: "Signing secret (shown once). Save it on your server to verify signatures.",
    hooksListH: "Active webhooks",
    reload: "Reload",
    hooksEmpty: "No webhooks registered yet.",
    hookAdded: "Webhook added.",
    hookRemoved: "Webhook removed.",
    delBtn: "Delete",
    delConfirm: "Confirm?",
    loadingHooks: "Loading webhooks…",
    epH: "Endpoints",
    epIntro: "All endpoints except POST /api/v1/keys require Authorization: Bearer mk_...",
    exToggle: "curl example",
    epKeysPost: "Creates a new API key. Limited to 3 keys per minute per IP.",
    epKeysDel: "Revokes the current API key and deletes all of its webhooks.",
    epLinksPost: "Creates a short link. Optional: alias, expires_in (1d, 7d, 30d), password (4–64 chars), hide_preview.",
    epLinksGet: "Lists up to 50 latest active links created with this key.",
    epLinkOne: "Returns details and click count for one link owned by this key.",
    epLinkDel: "Disables one link owned by this key.",
    epHooksPost: "Registers an https:// webhook (max 3 per key). The endpoint must echo the challenge.",
    epHooksGet: "Lists webhooks registered to this key.",
    epHooksDel: "Removes a webhook by its numeric ID.",
    sigH: "Verifying webhook signatures",
    sigChallenge: "When you add a URL, Mendekin sends {\"event\":\"ping\",\"challenge\":\"…\"} and expects a 2xx reply containing that challenge string.",
    sigVerify: "Every delivery includes x-mendekin-signature: sha256=HMAC_SHA256(secret, body). Compare in constant time:",
    limH: "Rate limits",
    lim1: "60 requests per minute per API key.",
    lim2: "10 new links per minute per IP address.",
    lim3: "3 new API keys per minute per IP address.",
    lim4: "Max 3 webhooks per key and 60 webhook deliveries per minute per key.",
    errH: "Error codes",
    errCode: "Status",
    errMean: "Meaning",
    e400: "Invalid input (URL, alias, expiry, password, or malformed JSON).",
    e401: "Missing, malformed, or revoked API key.",
    e404: "Endpoint or link not found.",
    e409: "Conflict: alias taken, webhook already exists, or 3-webhook limit reached.",
    e413: "Request body exceeds the 8 KB limit.",
    e415: "Content-Type header must be application/json.",
    e422: "URL flagged as unsafe or webhook endpoint failed the challenge check.",
    e429: "Too many requests (rate limited). Wait a minute and try again.",
    e503: "Service temporarily unavailable or could not generate a unique code.",
    errRate: "Too many requests. Wait a minute and try again.",
    errAuth: "Missing or invalid API key.",
    errUrl: "Enter a valid public https:// URL.",
    errGeneric: "Request failed. Try again.",
  },
};

let uiLang = "id";
const d = (k) => copyDict[uiLang][k] ?? copyDict.en[k] ?? k;

const keyInput = $("#key");
const keyEye = $("#key-eye");
const keyCopy = $("#key-copy");
const keyOnce = $("#key-once");
const revokeBtn = $("#revoke");
const keyMsg = $("#key-msg");
const keyErr = $("#key-err");
const hookMsg = $("#hook-msg");
const hookErr = $("#hook-err");
const hookList = $("#hook-list");
const hookEmpty = $("#hook-empty");
const hookSecretBox = $("#hook-secret-box");
const hookSecretEl = $("#hook-secret");

let revokeTimer;
let activeTab = "key";
let hooksLoadedFor = null;
let cachedHooks = [];
let keyRevealed = false;
let keyCreated = false;
let msgKeys = { key: "", keyErr: "", hook: "", hookErr: "" };

function renderLang(next) {
  uiLang = next === "en" ? "en" : "id";
  document.documentElement.lang = uiLang;
  document.querySelectorAll("[data-l]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.l === uiLang)));
  document.querySelectorAll("[data-d]").forEach((el) => { el.textContent = d(el.dataset.d); });
  document.querySelectorAll("[data-dp]").forEach((el) => { el.placeholder = d(el.dataset.dp); });
  keyEye.textContent = d(keyRevealed ? "hide" : "show");
  if (revokeBtn.dataset.armed) revokeBtn.textContent = d("revokeConfirm");
  if (msgKeys.key) keyMsg.textContent = d(msgKeys.key);
  if (msgKeys.keyErr) keyErr.textContent = msgKeys.keyErr.startsWith("raw:") ? msgKeys.keyErr.slice(4) : d(msgKeys.keyErr);
  if (msgKeys.hook) hookMsg.textContent = d(msgKeys.hook);
  if (msgKeys.hookErr) hookErr.textContent = msgKeys.hookErr.startsWith("raw:") ? msgKeys.hookErr.slice(4) : d(msgKeys.hookErr);
  renderHooks(cachedHooks);
}

const setMsg = (slot, el, keyOrText, isRaw = false) => {
  msgKeys[slot] = keyOrText ? (isRaw ? `raw:${keyOrText}` : keyOrText) : "";
  el.textContent = keyOrText ? (isRaw ? keyOrText : d(keyOrText)) : "";
};

function syncKeyUI() {
  const hasKey = Boolean(keyInput.value.trim());
  $("#key-empty").hidden = hasKey;
  keyCopy.hidden = !hasKey;
  revokeBtn.hidden = !hasKey;
  $("#hooks-need-key").hidden = hasKey;
  $("#hooks-body").hidden = !hasKey;
  if (!hasKey) {
    resetRevoke();
    keyCreated = false;
    keyOnce.hidden = true;
    hooksLoadedFor = null;
    cachedHooks = [];
    renderHooks([]);
    hookSecretBox.hidden = true;
    hookSecretEl.textContent = "";
  }
}

function setReveal(on) {
  keyRevealed = on;
  keyInput.type = on ? "text" : "password";
  keyEye.setAttribute("aria-pressed", String(on));
  keyEye.textContent = d(on ? "hide" : "show");
}

function resetRevoke() {
  clearTimeout(revokeTimer);
  delete revokeBtn.dataset.armed;
  revokeBtn.textContent = d("revokeBtn");
}

function setTab(tab) {
  activeTab = tab;
  document.querySelectorAll("[data-dev-tab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.devTab === tab)));
  $("#panel-key").hidden = tab !== "key";
  $("#panel-hooks").hidden = tab !== "webhooks";
  syncKeyUI();
  const key = keyInput.value.trim();
  if (tab === "webhooks" && key && hooksLoadedFor !== key) loadHooks();
}

async function apiCall(path, method = "GET", body) {
  const headers = { "content-type": "application/json" };
  const token = keyInput.value.trim();
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(`/api/v1/${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "");
    err.status = res.status;
    throw err;
  }
  return data;
}

function handleApiErr(slot, el, err) {
  if (err.status === 429) return setMsg(slot, el, "errRate");
  if (err.status === 401) return setMsg(slot, el, "errAuth");
  if (err.message) return setMsg(slot, el, err.message, true);
  setMsg(slot, el, "errGeneric");
}

async function copyText(text, labelEl, fallbackEl, btnEl) {
  const ok = await navigator.clipboard.writeText(text).then(() => true, () => false);
  if (!ok) {
    if (fallbackEl) setMsg(fallbackEl === keyErr ? "keyErr" : "hookErr", fallbackEl, "copyFail");
    return;
  }
  labelEl.textContent = d("copied");
  if (btnEl) { btnEl.dataset.done = "true"; pulse(btnEl); }
  else pulse(labelEl.closest("button"));
  setTimeout(() => {
    labelEl.textContent = d("copy");
    if (btnEl) delete btnEl.dataset.done;
  }, 1600);
}

function renderHooks(list) {
  hookList.innerHTML = "";
  const hasKey = Boolean(keyInput.value.trim());
  hookEmpty.hidden = !hasKey || list.length > 0;
  for (const h of list) {
    const li = document.createElement("li");
    li.className = "hook-item";

    const meta = document.createElement("div");
    meta.className = "hook-meta";
    const idBadge = document.createElement("span");
    idBadge.className = "hook-id";
    idBadge.textContent = `#${h.id}`;
    const urlSpan = document.createElement("span");
    urlSpan.className = "hook-url";
    urlSpan.textContent = h.url;
    meta.append(idBadge, urlSpan);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn danger";
    del.textContent = d("delBtn");
    let armTimer;
    del.addEventListener("click", async () => {
      if (!del.dataset.armed) {
        del.dataset.armed = "true";
        del.textContent = d("delConfirm");
        clearTimeout(armTimer);
        armTimer = setTimeout(() => {
          delete del.dataset.armed;
          del.textContent = d("delBtn");
        }, 4000);
        return;
      }
      clearTimeout(armTimer);
      delete del.dataset.armed;
      del.disabled = true;
      busy(del, true);
      setMsg("hookErr", hookErr, "");
      setMsg("hook", hookMsg, "working");
      try {
        await apiCall(`webhooks/${encodeURIComponent(h.id)}`, "DELETE");
        cachedHooks = cachedHooks.filter((x) => x.id !== h.id);
        renderHooks(cachedHooks);
        setMsg("hook", hookMsg, "hookRemoved");
      } catch (err) {
        setMsg("hook", hookMsg, "");
        handleApiErr("hookErr", hookErr, err);
        del.disabled = false;
        del.textContent = d("delBtn");
      } finally {
        busy(del, false);
      }
    });

    li.append(meta, del);
    hookList.append(li);
  }
}

async function loadHooks() {
  const token = keyInput.value.trim();
  if (!token) return;
  const btn = $("#hook-refresh");
  btn.disabled = true;
  busy(btn, true);
  setMsg("hookErr", hookErr, "");
  setMsg("hook", hookMsg, "loadingHooks");
  try {
    const data = await apiCall("webhooks");
    if (keyInput.value.trim() !== token) return;
    hooksLoadedFor = token;
    cachedHooks = Array.isArray(data.webhooks) ? data.webhooks : [];
    renderHooks(cachedHooks);
    setMsg("hook", hookMsg, "");
  } catch (err) {
    setMsg("hook", hookMsg, "");
    handleApiErr("hookErr", hookErr, err);
  } finally {
    btn.disabled = false;
    busy(btn, false);
  }
}

// Language setup (preserves non-id saved preference just like legal.js)
let saved;
try { saved = localStorage.getItem("mendekin.lang"); } catch {}
const start = saved && saved !== "id" ? "en" : "id";
apply(start);
renderLang(start);
try { if (saved) localStorage.setItem("mendekin.lang", saved); } catch {}

document.querySelectorAll("[data-l]").forEach((b) => b.addEventListener("click", () => {
  apply(b.dataset.l);
  renderLang(b.dataset.l);
  try { localStorage.setItem("mendekin.lang", b.dataset.l); } catch {}
}));

// Tabs
document.querySelectorAll("[data-dev-tab]").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.devTab)));
$("#go-key").addEventListener("click", () => { setTab("key"); keyInput.focus(); });

// Key input & actions
keyInput.addEventListener("input", () => {
  if (keyCreated) {
    keyCreated = false;
    keyOnce.hidden = true;
  }
  hooksLoadedFor = null;
  setMsg("keyErr", keyErr, "");
  syncKeyUI();
});

keyEye.addEventListener("click", () => setReveal(!keyRevealed));
keyCopy.addEventListener("click", () => copyText(keyInput.value.trim(), $("#key-copy-label"), keyErr));
$("#secret-copy").addEventListener("click", () => copyText(hookSecretEl.textContent, $("#secret-copy-label"), hookErr));

$("#make").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  busy(btn, true);
  resetRevoke();
  setMsg("keyErr", keyErr, "");
  setMsg("key", keyMsg, "working");
  try {
    const data = await apiCall("keys", "POST");
    keyInput.value = data.api_key;
    keyCreated = true;
    hooksLoadedFor = data.api_key;
    cachedHooks = [];
    renderHooks([]);
    hookSecretBox.hidden = true;
    setReveal(true);
    keyOnce.hidden = false;
    syncKeyUI();
    setMsg("key", keyMsg, "keyCreated");
  } catch (err) {
    setMsg("key", keyMsg, "");
    handleApiErr("keyErr", keyErr, err);
  } finally {
    btn.disabled = false;
    busy(btn, false);
  }
});

revokeBtn.addEventListener("click", async () => {
  if (!keyInput.value.trim()) return;
  if (!revokeBtn.dataset.armed) {
    revokeBtn.dataset.armed = "true";
    revokeBtn.textContent = d("revokeConfirm");
    clearTimeout(revokeTimer);
    revokeTimer = setTimeout(resetRevoke, 4000);
    return;
  }
  clearTimeout(revokeTimer);
  delete revokeBtn.dataset.armed;
  revokeBtn.disabled = true;
  busy(revokeBtn, true);
  setMsg("keyErr", keyErr, "");
  setMsg("key", keyMsg, "working");
  try {
    await apiCall("keys", "DELETE");
    keyInput.value = "";
    setReveal(false);
    syncKeyUI();
    setMsg("key", keyMsg, "keyRevoked");
  } catch (err) {
    setMsg("key", keyMsg, "");
    handleApiErr("keyErr", keyErr, err);
  } finally {
    revokeBtn.disabled = false;
    busy(revokeBtn, false);
    revokeBtn.textContent = d("revokeBtn");
  }
});

// Webhooks actions
$("#hook-refresh").addEventListener("click", loadHooks);
$("#hook-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const url = $("#hook").value.trim();
  setMsg("hookErr", hookErr, "");
  if (!url || !url.startsWith("https://")) {
    setMsg("hookErr", hookErr, "errUrl");
    return;
  }
  const btn = $("#hook-add");
  btn.disabled = true;
  busy(btn, true);
  setMsg("hook", hookMsg, "working");
  try {
    const hook = await apiCall("webhooks", "POST", { url });
    hookSecretEl.textContent = hook.secret;
    hookSecretBox.hidden = false;
    $("#hook").value = "";
    cachedHooks = [...cachedHooks, { id: hook.id, url: hook.url }];
    renderHooks(cachedHooks);
    setMsg("hook", hookMsg, "hookAdded");
  } catch (err) {
    setMsg("hook", hookMsg, "");
    handleApiErr("hookErr", hookErr, err);
  } finally {
    btn.disabled = false;
    busy(btn, false);
  }
});

// Copy code snippets in docs
document.querySelectorAll(".code-box .copy-code").forEach((btn) => {
  btn.addEventListener("click", () => {
    const code = btn.parentElement.querySelector("code")?.textContent ?? "";
    copyText(code, btn, null, btn);
  });
});

syncKeyUI();
slideTabPill(document.querySelector(".tabs"));
initMotion();
