import { animate } from "./vendor/motion.js";
import { animate as anime } from "./vendor/anime.js";

import { t, apply, lang, names } from "./i18n.js";

const $ = (s) => document.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = [0.22, 1, 0.36, 1];
let current = null;
let shown = 0;
let copyTimer;

const say = (sel, key) => { const e = $(sel); if (key) { e.dataset.i = key; e.textContent = t(key); } else { delete e.dataset.i; e.textContent = ""; } };
const ERR = [["Enter a URL","eEmpty"],["URL must be","eLong"],["valid URL","eInvalid"],["Only http","eProto"],["already points","eSelf"],["Alias must","eAlias"],["reserved","eReserved"],["already taken","eTaken"],["not found","eNotFound"]];
const errKey = (err) => ERR.find(([m]) => err.message.includes(m))?.[1] ?? "eGen";
const num = (n) => n.toLocaleString(lang);
const unit = (n) => t(new Intl.PluralRules(lang).select(n) === "one" ? "click" : "clicks");

$("#prefix").textContent = location.host + "/";

async function api(path, opts) {
  const res = await fetch(path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
  return data;
}

// Click count ticks up with Anime.js. Screen readers get the final number once.
function countTo(n) {
  const el = $("#count");
  const done = () => {
    el.textContent = num(n);
    $("#unit").textContent = unit(n);
    $("#status").textContent = `${t("found")}: ${num(n)} ${unit(n)}`;
  };
  if (reduce || n === shown) { shown = n; return done(); }
  const state = { v: shown };
  shown = n;
  anime(state, {
    v: n,
    duration: 700,
    ease: "outExpo",
    onUpdate: () => { el.textContent = num(Math.round(state.v)); },
    onComplete: done,
  });
}

function show(d) {
  const changed = !current || current.code !== d.code;
  if (changed) shown = 0;
  current = d;
  $("#empty").hidden = true;
  const url = $("#short");
  url.textContent = d.short_url.replace(/^https?:\/\//, "");
  url.href = d.short_url;
  $("#dest").textContent = d.original_url;
  resetCopy();
  $("#result").hidden = false;
  // Mask wipe reveals the new link.
  if (changed && !reduce) {
    animate(url, { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] }, { duration: 0.55, ease });
  }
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
  say("#copy-label", "copy");
  swapIcon(false);
}

$("#copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(current.short_url);
  } catch {
    say("#copy-label", "copyFail");
    return;
  }
  say("#copy-label", "copied");
  swapIcon(true);
  if (!reduce) animate($("#copy"), { transform: ["scale(1)", "scale(1.05)", "scale(1)"] }, { duration: 0.25 });
  clearTimeout(copyTimer);
  copyTimer = setTimeout(resetCopy, 1800);
});

$("#refresh").addEventListener("click", async () => {
  try { show(await api(`/api/links/${encodeURIComponent(current.code)}`)); }
  catch (err) { $("#status").textContent = t(errKey(err)); }
});

$("#alias-toggle").addEventListener("click", (e) => {
  const open = e.currentTarget.getAttribute("aria-expanded") !== "true";
  e.currentTarget.setAttribute("aria-expanded", String(open));
  $("#alias-wrap").classList.toggle("open", open);
  $("#alias-wrap .inner").inert = !open;
  if (open) $("#alias").focus();
});

$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#submit");
  say("#error");
  btn.disabled = true;
  say("#submit", "loading");
  try {
    show(await api("/api/links", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: $("#url").value, alias: $("#alias").value }),
    }));
  } catch (err) {
    say("#error", errKey(err));
  } finally {
    btn.disabled = false;
    say("#submit", "go");
  }
});

$("#lookup").addEventListener("submit", async (e) => {
  e.preventDefault();
  say("#lookup-error");
  const code = $("#code").value.trim().replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop();
  if (!code) { say("#lookup-error", "eCode"); return; }
  $("#check").disabled = true;
  say("#check", "loading");
  try {
    show(await api(`/api/links/${encodeURIComponent(code)}`));
    $("#result").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  } catch (err) {
    say("#lookup-error", errKey(err));
  } finally {
    $("#check").disabled = false;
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
function setLang(next) {
  apply(next);
  $("#flag").className = `flag f-${next}`;
  $("#abbr").textContent = next.toUpperCase();
  menu.querySelectorAll("button").forEach((b) => b.setAttribute("aria-checked", String(b.lang === next)));
  if (current) countTo(current.click_count);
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
