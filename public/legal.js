import { lang } from "./i18n.js";
// Drafts exist in Indonesian and English only; other languages get English.
const shown = lang === "id" ? "id" : "en";
document.documentElement.lang = shown;
document.querySelectorAll("main > section").forEach((s) => (s.hidden = s.lang !== shown));
