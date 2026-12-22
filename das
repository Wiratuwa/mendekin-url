[1mdiff --git a/public/app.js b/public/app.js[m
[1mindex 419c3ab..90d1717 100644[m
[1m--- a/public/app.js[m
[1m+++ b/public/app.js[m
[36m@@ -19,8 +19,11 @@[m [mconst unit = (n) => t(new Intl.PluralRules(lang).select(n) === "one" ? "click" :[m
 [m
 $("#prefix").textContent = location.host + "/";[m
 [m
[32m+[m[32m// Keeps the spinner on screen long enough to be seen.[m
[32m+[m[32mconst pause = () => new Promise((done) => setTimeout(done, 450));[m
[32m+[m
 async function api(path, opts) {[m
[31m-  const res = await fetch(path, opts);[m
[32m+[m[32m  const [res] = await Promise.all([fetch(path, opts), pause()]);[m
   const data = await res.json().catch(() => ({}));[m
   if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");[m
   return data;[m
[36m@@ -58,8 +61,14 @@[m [mfunction drawQr() {[m
 }[m
 const save = (href) => Object.assign(document.createElement("a"), { href, download: `mendekin-${current.code}.${href.startsWith("data:image/png") ? "png" : "svg"}` }).click();[m
 const svgUrl = () => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", '<svg width="1024" height="1024" '));[m
[31m-$("#svg").addEventListener("click", () => save(svgUrl()));[m
[31m-$("#png").addEventListener("click", () => {[m
[32m+[m[32masync function download(btn, run) {[m
[32m+[m[32m  busy(btn, true);[m
[32m+[m[32m  await pause();[m
[32m+[m[32m  run();[m
[32m+[m[32m  busy(btn, false);[m
[32m+[m[32m}[m
[32m+[m[32m$("#svg").addEventListener("click", (e) => download(e.currentTarget, () => save(svgUrl())));[m
[32m+[m[32mconst savePng = () => {[m
   const img = new Image();[m
   img.onload = () => {[m
     const c = Object.assign(document.createElement("canvas"), { width: 1024, height: 1024 });[m
[36m@@ -67,7 +76,8 @@[m [m$("#png").addEventListener("click", () => {[m
     save(c.toDataURL("image/png"));[m
   };[m
   img.src = svgUrl();[m
[31m-});[m
[32m+[m[32m};[m
[32m+[m[32m$("#png").addEventListener("click", (e) => download(e.currentTarget, savePng));[m
 document.querySelectorAll("[data-mode]").forEach((btn) => btn.addEventListener("click", () => {[m
   mode = btn.dataset.mode;[m
   document.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));[m
[36m@@ -89,7 +99,8 @@[m [mfunction show(d) {[m
   resetCopy();[m
   $("#result").hidden = false;[m
   drawQr();[m
[31m-  if (changed && !reduce) animate($("#result"), { opacity: [0, 1], clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] }, { duration: 0.6, ease });[m
[32m+[m[32m  if (changed && !reduce) animate($("#result"), { opacity: [0, 1], clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] }, { duration: 0.6, ease })[m
[32m+[m[32m    .then(() => { $("#result").style.clipPath = ""; });[m
   // Mask wipe reveals the new link.[m
   if (changed && !reduce) {[m
     animate(url, { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] }, { duration: 0.55, ease });[m
[36m@@ -112,16 +123,18 @@[m [mfunction resetCopy() {[m
   swapIcon(false);[m
 }[m
 [m
[31m-$("#copy").addEventListener("click", async () => {[m
[31m-  try {[m
[31m-    await navigator.clipboard.writeText(current.short_url);[m
[31m-  } catch {[m
[31m-    say("#copy-label", "copyFail");[m
[31m-    return;[m
[31m-  }[m
[32m+[m[32m$("#copy").addEventListener("click", async (e) => {[m
[32m+[m[32m  const btn = e.currentTarget;[m
[32m+[m[32m  clearTimeout(copyTimer);[m
[32m+[m[32m  busy(btn, true);[m
[32m+[m[32m  say("#copy-label", "loading");[m
[32m+[m[32m  // Write first: the clipboard needs the click that is still fresh.[m
[32m+[m[32m  const written = navigator.clipboard.writeText(current.short_url).then(() => true, () => false);[m
[32m+[m[32m  const [ok] = await Promise.all([written, pause()]);[m
[32m+[m[32m  busy(btn, false);[m
[32m+[m[32m  if (!ok) { say("#copy-label", "copyFail"); return; }[m
   say("#copy-label", "copied");[m
   swapIcon(true);[m
[31m-  if (!reduce) animate($("#copy"), { transform: ["scale(1)", "scale(1.05)", "scale(1)"] }, { duration: 0.25 });[m
   clearTimeout(copyTimer);[m
   copyTimer = setTimeout(resetCopy, 1800);[m
 });[m
