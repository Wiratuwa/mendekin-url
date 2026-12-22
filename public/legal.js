import "./busy.js";
import { apply } from "./i18n.js";

// Legal text exists in Indonesian and English; other languages read English.
function show(next) {
  document.documentElement.lang = next;
  document.querySelectorAll("main > section").forEach((s) => (s.hidden = s.lang !== next));
  document.querySelectorAll("[data-l]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.l === next)));
}
let saved;
try { saved = localStorage.getItem("mendekin.lang"); } catch {}
const start = saved && saved !== "id" ? "en" : "id";
apply(start);
show(start);
try { if (saved) localStorage.setItem("mendekin.lang", saved); } catch {}
document.querySelectorAll("[data-l]").forEach((b) => b.addEventListener("click", () => {
  apply(b.dataset.l);
  show(b.dataset.l);
  try { localStorage.setItem("mendekin.lang", b.dataset.l); } catch {}
}));
