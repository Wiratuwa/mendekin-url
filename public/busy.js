// Spinner for anything that waits: form actions and page navigation.
export const busy = (el, on) => (on ? el.setAttribute("aria-busy", "true") : el.removeAttribute("aria-busy"));

addEventListener("click", (e) => {
  const a = e.target.closest("a[href]");
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (a.target === "_blank" || a.origin !== location.origin || (a.pathname === location.pathname && a.hash)) return;
  busy(a, true);
});
addEventListener("pageshow", () => document.querySelectorAll("a[aria-busy]").forEach((a) => busy(a, false)));
