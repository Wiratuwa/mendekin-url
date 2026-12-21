import { animate } from "./vendor/motion.js";
import { animate as anime } from "./vendor/anime.js";

const $ = (s) => document.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = [0.22, 1, 0.36, 1];
let current = null;
let shown = 0;
let copyTimer;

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
    el.textContent = n.toLocaleString();
    $("#unit").textContent = n === 1 ? "click" : "clicks";
    $("#status").textContent = `${n.toLocaleString()} ${n === 1 ? "click" : "clicks"}`;
  };
  if (reduce || n === shown) { shown = n; return done(); }
  const state = { v: shown };
  shown = n;
  anime(state, {
    v: n,
    duration: 700,
    ease: "outExpo",
    onUpdate: () => { el.textContent = Math.round(state.v).toLocaleString(); },
    onComplete: done,
  });
}

function show(d) {
  const changed = !current || current.code !== d.code;
  if (changed) shown = 0;
  current = d;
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
  $("#copy-label").textContent = "Copy link";
  swapIcon(false);
}

$("#copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(current.short_url);
  } catch {
    $("#copy-label").textContent = "Select the link and copy it";
    return;
  }
  $("#copy-label").textContent = "Copied";
  swapIcon(true);
  if (!reduce) animate($("#copy"), { transform: ["scale(1)", "scale(1.05)", "scale(1)"] }, { duration: 0.25 });
  clearTimeout(copyTimer);
  copyTimer = setTimeout(resetCopy, 1800);
});

$("#refresh").addEventListener("click", async () => {
  try { show(await api(`/api/links/${encodeURIComponent(current.code)}`)); }
  catch (err) { $("#status").textContent = err.message; }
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
  $("#error").textContent = "";
  btn.disabled = true;
  try {
    show(await api("/api/links", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: $("#url").value, alias: $("#alias").value }),
    }));
  } catch (err) {
    $("#error").textContent = err.message;
  } finally {
    btn.disabled = false;
  }
});

$("#lookup").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("#lookup-error").textContent = "";
  const code = $("#code").value.trim().replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop();
  if (!code) { $("#lookup-error").textContent = "Paste a short link or code."; return; }
  try {
    show(await api(`/api/links/${encodeURIComponent(code)}`));
    $("#result").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  } catch (err) {
    $("#lookup-error").textContent = err.message;
  }
});
