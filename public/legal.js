import "./busy.js";
import { apply } from "./i18n.js";
import { initMotion } from "./motion-kit.js";

function buildToc(activeSection) {
  let nav = document.querySelector(".doc-toc");
  const main = document.querySelector("main.docs");
  if (!activeSection || !main) return;
  let layout = main.querySelector(".doc-layout");
  if (!layout) {
    layout = document.createElement("div");
    layout.className = "doc-layout";
    nav = document.createElement("nav");
    nav.className = "doc-toc";
    nav.setAttribute("aria-label", "On this page");
    const sections = [...main.querySelectorAll(":scope > section")];
    layout.append(nav, ...sections);
    main.append(layout);
  }
  nav.innerHTML = "";
  activeSection.querySelectorAll("h3").forEach((h, i) => {
    if (!h.id) h.id = `${activeSection.lang}-sec-${i + 1}`;
    const a = document.createElement("a");
    a.href = `#${h.id}`;
    a.textContent = h.textContent;
    nav.append(a);
  });
}

// Legal text exists in Indonesian and English; other languages read English.
function show(next) {
  document.documentElement.lang = next;
  let active = null;
  document.querySelectorAll("main section.doc").forEach((s) => {
    s.hidden = s.lang !== next;
    if (!s.hidden) active = s;
  });
  document.querySelectorAll("[data-l]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.l === next)));
  buildToc(active);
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
initMotion();
