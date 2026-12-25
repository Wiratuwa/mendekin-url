// Light/dark switch with lightweight circular clip-path reveal. Loaded in <head> before first paint.
(() => {
  const KEY = "mendekin.theme";
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  let saved;
  try { saved = localStorage.getItem(KEY); } catch {}
  const set = (theme) => {
    root.dataset.theme = theme;
    document.querySelectorAll("[data-theme-toggle]").forEach((b) => b.setAttribute("aria-checked", String(theme === "dark")));
  };
  set(saved || (system.matches ? "dark" : "light"));
  addEventListener("DOMContentLoaded", () => set(root.dataset.theme));
  system.addEventListener("change", (e) => { if (!saved) set(e.matches ? "dark" : "light"); });

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let switching = false;

  const reveal = (button, update) => {
    if (!document.startViewTransition || still.matches || switching) return update();
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 16;

    switching = true;
    root.dataset.themeSwitching = "1";
    const transition = document.startViewTransition(update);
    transition.ready.then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${reach}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 520,
          easing: "cubic-bezier(.16, 1, .3, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    }).catch(() => {});
    transition.finished.finally(() => {
      switching = false;
      delete root.dataset.themeSwitching;
    });
  };

  addEventListener("click", (e) => {
    const button = e.target.closest("[data-theme-toggle]");
    if (!button) return;
    saved = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, saved); } catch {}
    const next = saved;
    reveal(button, () => set(next));
  });
})();
