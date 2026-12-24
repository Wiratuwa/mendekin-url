import { apply, t } from "./i18n.js";
apply();
document.querySelector("#unlock").addEventListener("submit", async (e) => {
  e.preventDefault();
  const res = await fetch(`/api/links/${location.pathname.replace(/\//g, "")}/unlock`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ password: document.querySelector("#pw").value }),
  });
  if (res.ok) location.assign((await res.json()).url);
  else document.querySelector("#error").textContent = t(res.status === 403 ? "eWrong" : "eGen");
});
