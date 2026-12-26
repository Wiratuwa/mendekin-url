import { apply, lang, t } from "./i18n.js";
import { busy } from "./busy.js";

const $ = (s) => document.querySelector(s);
const pw = $("#pw");
const eye = $("#pw-eye");
const err = $("#error");
const btn = $("#unlock-btn");
const badge = $("#unlock-code");
let revealed = false;

function syncLangUI() {
  document.querySelectorAll("[data-l]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.l === lang)));
  if (eye) {
    eye.textContent = t(revealed ? "pwHide" : "pwShow");
    eye.setAttribute("aria-pressed", String(revealed));
  }
}

apply();
syncLangUI();
if (badge) badge.textContent = location.host + location.pathname.replace(/\/+$/, "");

document.querySelectorAll("[data-l]").forEach((b) => b.addEventListener("click", () => {
  apply(b.dataset.l);
  syncLangUI();
}));

eye?.addEventListener("click", () => {
  revealed = !revealed;
  pw.type = revealed ? "text" : "password";
  syncLangUI();
  pw.focus();
});

$("#unlock").addEventListener("submit", async (e) => {
  e.preventDefault();
  err.textContent = "";
  if (!pw.value) {
    err.textContent = t("ePass");
    pw.focus();
    return;
  }
  btn.disabled = true;
  busy(btn, true);
  try {
    const res = await fetch(`/api/links/${location.pathname.replace(/\//g, "")}/unlock`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: pw.value }),
    });
    if (res.ok) {
      location.assign((await res.json()).url);
      return;
    }
    err.textContent = t(res.status === 403 ? "eWrong" : res.status === 429 ? "eRate" : "eGen");
  } catch {
    err.textContent = t("eGen");
  } finally {
    btn.disabled = false;
    busy(btn, false);
  }
});
