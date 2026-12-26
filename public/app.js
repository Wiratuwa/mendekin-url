import { animate } from "./vendor/motion.js";
import { countTo as animateCount, flyEnvelope, initMotion, pulse, reduce, slideTabPill } from "./motion-kit.js";

import { t, apply, lang, names, dict } from "./i18n.js";
import { busy } from "./busy.js";

const $ = (s) => document.querySelector(s);
const ease = [0.22, 1, 0.36, 1];
let current = null;
let shown = 0;
let copyTimer;
let reportTimer;
let lastRefresh = 0;

const say = (sel, key) => { const e = $(sel); if (key) { e.dataset.i = key; e.textContent = t(key); } else { delete e.dataset.i; e.textContent = ""; } };
const ERR = [["Enter a URL","eEmpty"],["URL must be","eLong"],["valid URL","eInvalid"],["Only http","eProto"],["already points","eSelf"],["Alias must","eAlias"],["reserved","eReserved"],["already taken","eTaken"],["not found","eNotFound"],["Wrong password","eWrong"],["Password must","ePass"],["flagged as unsafe","eUnsafe"],["blocked address","eBlocked"],["another short link","eShort"],["Too many requests","eRate"]];
const errKey = (err) => ERR.find(([m]) => err.message.includes(m))?.[1] ?? "eGen";
const num = (n) => n.toLocaleString(lang);
const unit = (n) => t(new Intl.PluralRules(lang).select(n) === "one" ? "click" : "clicks");

$("#prefix").textContent = location.host + "/";

// Phones: the GitHub star button lives under "How it works" to free up the header.
const phone = matchMedia("(max-width:599px)");
const gh = $(".gh-btn");
const ghHome = gh?.parentElement;
const placeGh = () => { if (gh) phone.matches ? $("#gh-slot").append(gh) : ghHome.prepend(gh); };
phone.addEventListener("change", placeGh);
placeGh();

// Keeps the spinner on screen long enough to be seen.
const pause = () => new Promise((done) => setTimeout(done, 450));

async function api(path, opts) {
  const [res] = await Promise.all([fetch(path, opts), pause()]);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
  return data;
}

// Click count ticks up smoothly via rAF (no anime.js). Screen readers get the final number once.
function countTo(n) {
  const el = $("#count");
  const done = () => {
    $("#unit").textContent = unit(n);
    $("#status").textContent = `${t("found")}: ${num(n)} ${unit(n)}`;
  };
  const from = shown;
  shown = n;
  $("#unit").textContent = unit(n);
  animateCount(el, from, n, { duration: 700, format: num, onDone: done });
}

let mode = "link", svg = "";
function drawQr() {
  $("#qr").hidden = mode !== "qr" || !current;
  if (!current) return;
  const qr = window.qrcode(0, "M");
  qr.addData(current.short_url);
  qr.make();
  svg = qr.createSvgTag({ cellSize: 8, margin: 32, scalable: true });
  $("#qr-img").innerHTML = svg;
}
const save = (href) => Object.assign(document.createElement("a"), { href, download: `mendekin-${current.code}.${href.startsWith("data:image/png") ? "png" : "svg"}` }).click();
const svgUrl = () => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg width="1024" height="1024" '));
async function download(btn, run) {
  busy(btn, true);
  await pause();
  run();
  busy(btn, false);
}
$("#svg").addEventListener("click", (e) => download(e.currentTarget, () => save(svgUrl())));
const savePng = () => {
  const img = new Image();
  img.onload = () => {
    const c = Object.assign(document.createElement("canvas"), { width: 1024, height: 1024 });
    c.getContext("2d").drawImage(img, 0, 0, 1024, 1024);
    save(c.toDataURL("image/png"));
  };
  img.src = svgUrl();
};
$("#png").addEventListener("click", (e) => download(e.currentTarget, savePng));
function scrollSheet(extra = 0) {
  const behavior = reduce ? "auto" : "smooth";
  const expanded = mode === "bulk" || $("#alias-wrap").classList.contains("open");
  if (!expanded) { window.scrollTo({ top: 0, behavior }); return; }
  const sheet = $(".sheet.first");
  const formWrap = $(".form-wrap");
  const tick = $(".sheet.first > .tick");
  if (!sheet || !formWrap || !tick) return;
  const nextBottom = Math.max(sheet.getBoundingClientRect().bottom, formWrap.getBoundingClientRect().bottom + extra + tick.offsetHeight + 3);
  const top = Math.max(0, window.scrollY + nextBottom - window.innerHeight);
  window.scrollTo({ top, behavior });
}

document.querySelectorAll("[data-mode]").forEach((btn) => btn.addEventListener("click", () => {
  mode = btn.dataset.mode;
  document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
  const many = mode === "bulk";
  $("#bulk-wrap").hidden = !many;
  $(".grow").hidden = many;
  document.querySelectorAll("[data-single]").forEach((el) => (el.hidden = many));
  drawQr();
  if (current && mode === "qr" && !reduce) animate($("#qr-img"), { clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] }, { duration: 0.4, ease });
  scrollSheet(0);
}));

new IntersectionObserver(([e]) => { $("#start").hidden = e.isIntersecting || e.boundingClientRect.top > 0; }).observe($("#form"));

function resetReport() {
  clearTimeout(reportTimer);
  const btn = $("#report");
  delete btn.dataset.armed;
  btn.disabled = false;
  busy(btn, false);
  say("#report-label", "repL");
}

function show(d, { fromLookup = false } = {}) {
  const changed = !current || current.code !== d.code;
  if (changed) { shown = 0; resetReport(); }
  current = d;
  lastRefresh = Date.now();
  if ($("#empty")) $("#empty").hidden = true;
  $("#report-row").hidden = !fromLookup;
  const url = $("#short");
  url.textContent = d.short_url.replace(/^https?:\/\//, "");
  url.href = d.short_url;
  $("#dest").textContent = d.original_url ?? t("locked");
  resetCopy();
  $("#result").hidden = false;
  drawQr();
  if (changed && !reduce) animate($("#result"), { opacity: [0, 1], clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] }, { duration: 0.6, ease })
    .then(() => { $("#result").style.clipPath = ""; });
  // Mask wipe reveals the new link.
  if (changed && !reduce) {
    animate(url, { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] }, { duration: 0.55, ease });
  }
  // Postmark carries the link's creation date and lands like a rubber stamp.
  $("#pm-date").textContent = d.created_at ? new Date(d.created_at).toLocaleDateString(lang, { day: "2-digit", month: "2-digit", year: "numeric" }) : "";
  if (changed && !reduce) animate($("#postmark"), { transform: ["rotate(-12deg) scale(1.7)", "rotate(-12deg) scale(1)"] }, { duration: 0.25, delay: 0.5, ease });
  countTo(d.click_count);
}

// Copy icon and check icon crossfade with a little scale and blur.
function swapIcon(done) {
  const on = $(done ? "#i-check" : "#i-copy");
  const off = $(done ? "#i-copy" : "#i-check");
  if (reduce) { on.style.opacity = 1; on.style.filter = "none"; on.style.transform = "none"; off.style.opacity = 0; return; }
  animate(off, { opacity: 0, transform: "scale(0.6)", filter: "blur(3px)" }, { duration: 0.18 });
  animate(on, { opacity: 1, transform: "scale(1)", filter: "blur(0px)" }, { duration: 0.18 });
}

function resetCopy() {
  clearTimeout(copyTimer);
  $("#copy-note").hidden = true;
  $("#copy-note").textContent = "";
  say("#copy-label", "copy");
  swapIcon(false);
}

$("#copy").addEventListener("click", async () => {
  clearTimeout(copyTimer);
  const ok = await navigator.clipboard.writeText(current.short_url).then(() => true, () => false);
  if (!ok) {
    $("#copy-note").textContent = t("copyFail");
    $("#copy-note").hidden = false;
    return;
  }
  $("#copy-note").hidden = true;
  say("#copy-label", "copied");
  swapIcon(true);
  pulse($("#copy"));
  copyTimer = setTimeout(resetCopy, 1800);
});

async function refreshCount() {
  if (document.hidden || !current || Date.now() - lastRefresh < 5000) return;
  const code = current.code;
  lastRefresh = Date.now();
  try {
    const res = await fetch(`/api/links/${encodeURIComponent(code)}`);
    if (!res.ok) return;
    const data = await res.json();
    if (current?.code !== code || typeof data.click_count !== "number") return;
    if (data.click_count !== current.click_count) {
      current.click_count = data.click_count;
      countTo(data.click_count);
    }
  } catch {}
}
document.addEventListener("visibilitychange", refreshCount);

$("#alias-toggle").addEventListener("click", (e) => {
  const wrap = $("#alias-wrap");
  const inner = $("#alias-wrap .inner");
  const open = e.currentTarget.getAttribute("aria-expanded") !== "true";
  const currentH = wrap.offsetHeight;
  e.currentTarget.setAttribute("aria-expanded", String(open));
  wrap.classList.toggle("open", open);
  inner.inert = !open;
  if (open) $(mode === "bulk" ? "#expiry" : "#alias").focus({ preventScroll: true });
  const delta = open ? Math.max(0, inner.scrollHeight + 8 - currentH) : -currentH;
  scrollSheet(delta);
});

$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#submit");
  say("#error");
  const options = { expires_in: $("#expiry").value, hide_preview: $("#hide").checked };
  const create = (body) => api("/api/links", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, ...options }) });
  btn.disabled = true;
  busy(btn, true);
  say("#submit", "loading");
  try {
    $("#alias").value = $("#alias").value.trim().replace(/\s+/g, "-");
    if (mode === "bulk") {
      // One request per line, so the normal rate limit (10 per minute) still applies.
      const lines = $("#bulk").value.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 10);
      if (!lines.length) throw new Error("Enter a URL");
      const out = [];
      for (const url of lines) out.push(await create({ url }).then((d) => d.short_url, (err) => `${url} : ${t(errKey(err))}`));
      $("#bulk").value = out.join("\n");
    } else {
      show(await create({ url: $("#url").value, alias: $("#alias").value, password: $("#password").value }));
      flyEnvelope(btn, $("#result"));
    }
  } catch (err) {
    say("#error", errKey(err));
  } finally {
    btn.disabled = false;
    busy(btn, false);
    say("#submit", "go");
  }
});

$("#lookup").addEventListener("submit", async (e) => {
  e.preventDefault();
  say("#lookup-error");
  const code = $("#code").value.trim().replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop();
  if (!code) { say("#lookup-error", "eCode"); return; }
  $("#check").disabled = true;
  busy($("#check"), true);
  say("#check", "loading");
  try {
    show(await api(`/api/links/${encodeURIComponent(code)}`), { fromLookup: true });
    $("#result").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  } catch (err) {
    say("#lookup-error", errKey(err));
  } finally {
    $("#check").disabled = false;
    busy($("#check"), false);
    say("#check", "check");
  }
});

// Language menu
const menu = $("#menu"), langBtn = $("#lang-btn");
const toggle = (open) => {
  menu.hidden = !open;
  langBtn.setAttribute("aria-expanded", String(open));
  if (open) { if (!reduce) animate(menu, { clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] }, { duration: 0.2, ease }); menu.querySelector("[aria-checked=true]").focus(); }
};
// Fit the caveman statement banner strictly onto one single line in every language and viewport.
function fitBang() {
  const b = $(".marquee-lights .bang");
  const box = $(".marquee-lights");
  if (!b || !box) return;
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font-family:LS,'Noto Sans JP',system-ui,sans-serif;font-size:100px;text-transform:uppercase;letter-spacing:.01em";
  probe.textContent = b.textContent;
  box.append(probe);
  const w = probe.offsetWidth;
  probe.remove();
  if (!w) return;
  const avail = Math.max(200, b.clientWidth - 16);
  const size = Math.max(15, Math.min(88, (avail * 94) / w));
  b.style.fontSize = `${size}px`;
}

// Two headline lines, same size in every language: fit the longest one, capped by screen height.
function fit() {
  const h = $("h1");
  const probe = document.createElement("span");
  probe.style.cssText = "position:absolute;visibility:hidden;font-size:100px";
  h.append(probe);
  const width = (d) => ((probe.textContent = d.h1b), probe.offsetWidth);
  const latin = Math.max(...Object.entries(dict).filter(([code]) => code !== "ja").map(([, d]) => width(d)));
  const japanese = width(dict.ja);
  probe.remove();
  const cap = innerWidth > 820 ? innerHeight * (innerHeight > 860 ? 0.14 : 0.13) : 240;
  let size = Math.min(cap, (98 * h.clientWidth) / latin);
  // Japanese glyphs are full-width and look larger, so they get a slightly smaller size.
  if (document.documentElement.lang === "ja") size = Math.min(size * 0.85, (98 * h.clientWidth) / japanese);
  h.style.fontSize = `${size}px`;
  fitBang();
}
addEventListener("resize", fit);
document.fonts.ready.then(fit);
document.fonts.addEventListener("loadingdone", fit);

function setLang(next) {
  apply(next);
  document.querySelectorAll("[data-days]").forEach((o) => (o.textContent = new Intl.NumberFormat(next, { style: "unit", unit: "day", unitDisplay: "long" }).format(o.dataset.days)));
  $("#flag").className = `flag f-${next}`;
  $("#abbr").textContent = next.toUpperCase();
  menu.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", String(b.lang === next)));
  if (current) countTo(current.click_count);
  fit();
}
for (const [code, name] of Object.entries(names)) {
  const li = document.createElement("li");
  li.role = "none";
  li.innerHTML = `<button type="button" role="menuitemradio" lang="${code}"><span class="flag f-${code}"></span>${name}</button>`;
  li.firstChild.addEventListener("click", () => { setLang(code); toggle(false); langBtn.focus(); });
  menu.append(li);
}
langBtn.addEventListener("click", () => toggle(menu.hidden));
$(".lang").addEventListener("keydown", (e) => {
  if (e.key === "Escape") { toggle(false); langBtn.focus(); }
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  if (menu.hidden) return toggle(true);
  const items = [...menu.querySelectorAll("button")];
  items[(items.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : 5)) % 6].focus();
});
document.addEventListener("click", (e) => { if (!e.target.closest(".lang")) toggle(false); });
$(".lang").addEventListener("focusout", (e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) toggle(false); });
let saved = "id";
try { saved = localStorage.getItem("mendekin.lang") || "id"; } catch {}
setLang(names[saved] ? saved : "id");

// Star count is polled through our Worker, only while the tab is visible.
async function loadStars() {
  if (document.hidden) return;
  try {
    const res = await fetch("/api/stars");
    if (!res.ok) return;
    const { stars } = await res.json();
    if (!Number.isInteger(stars)) return;
    const el = $("#stars"), wrap = $("#star-wrap"), next = num(stars);
    if (el.textContent && el.textContent !== next && !reduce) animate(wrap, { transform: ["scale(1.2)", "scale(1)"] }, { duration: 0.25, ease });
    el.textContent = next;
    wrap.hidden = false;
    const ossEl = $("#oss-stars"), ossWrap = $("#oss-star-wrap");
    if (ossEl && ossWrap) {
      ossEl.dataset.target = String(stars);
      ossEl.textContent = next;
      ossWrap.hidden = false;
    }
  } catch {}
}
loadStars();
setInterval(loadStars, 60000);
document.addEventListener("visibilitychange", loadStars);

// Developer preview curl copy button (crossfade icon with blur + pulse to confirm)
let devCopyTimer;
function swapDevIcon(done) {
  const on = $(done ? "#dev-i-check" : "#dev-i-copy");
  const off = $(done ? "#dev-i-copy" : "#dev-i-check");
  if (!on || !off) return;
  if (reduce) { on.style.opacity = 1; on.style.filter = "none"; on.style.transform = "none"; off.style.opacity = 0; return; }
  animate(off, { opacity: 0, transform: "scale(0.6)", filter: "blur(3px)" }, { duration: 0.18 });
  animate(on, { opacity: 1, transform: "scale(1)", filter: "blur(0px)" }, { duration: 0.18 });
}
$("#dev-copy")?.addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  const code = $("#dev-curl")?.textContent ?? "";
  const ok = await navigator.clipboard.writeText(code).then(() => true, () => false);
  if (!ok) return;
  clearTimeout(devCopyTimer);
  say("#dev-copy-label", "copied");
  swapDevIcon(true);
  pulse(btn);
  btn.dataset.done = "true";
  devCopyTimer = setTimeout(() => {
    delete btn.dataset.done;
    swapDevIcon(false);
    say("#dev-copy-label", "copyCode");
  }, 1600);
});

slideTabPill($(".tabs"));
initMotion();

$("#report").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  if (!current) return;
  if (!btn.dataset.armed) {
    btn.dataset.armed = "true";
    say("#report-label", "repConfirm");
    clearTimeout(reportTimer);
    reportTimer = setTimeout(resetReport, 4000);
    return;
  }
  clearTimeout(reportTimer);
  delete btn.dataset.armed;
  btn.disabled = true;
  busy(btn, true);
  try {
    const res = await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: current.code }) });
    if (res.ok) {
      say("#report-label", "repDone");
      $("#status").textContent = t("repDone");
      pulse(btn);
      return;
    }
    const key = res.status === 429 ? "eRate" : "eGen";
    $("#status").textContent = t(key);
    btn.disabled = false;
    say("#report-label", "repL");
  } catch {
    $("#status").textContent = t("eGen");
    btn.disabled = false;
    say("#report-label", "repL");
  } finally {
    busy(btn, false);
  }
});
