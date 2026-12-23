// Light/dark switch. Loaded in <head> so the right theme is set before first paint.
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
  const DURATION = 1100;
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // A wobbling blob that grows from the switch until it covers the window.
  const blob = (x, y, t) => {
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 90;
    const radius = reach * (t * t * (3 - 2 * t));
    const wobble = Math.min(90, radius * 0.3);
    const points = Array.from({ length: 180 }, (_, i) => {
      const a = (i / 180) * Math.PI * 2;
      const r = radius + wobble * (Math.sin(a * 4 + t * 9) * 0.6 + Math.sin(a * 7 - t * 13) * 0.3 + Math.sin(a * 13 + t * 17) * 0.1);
      return `${(x + Math.cos(a) * r).toFixed(1)}px ${(y + Math.sin(a) * r).toFixed(1)}px`;
    });
    return `polygon(${points.join(",")})`;
  };

  // Phones and tablets: a wavy ink blob drawn once, then only scaled and faded, so the GPU does the work.
  const ink = (x, y, color, update) => {
    const size = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 2.7;
    const path = Array.from({ length: 90 }, (_, i) => {
      const a = (i / 90) * Math.PI * 2;
      const r = 1 + 0.09 * Math.sin(a * 4) + 0.045 * Math.sin(a * 7 + 1);
      return `${(Math.cos(a) * r).toFixed(3)} ${(Math.sin(a) * r).toFixed(3)}`;
    }).join("L");
    const drop = document.createElement("div");
    drop.className = "ink";
    drop.setAttribute("aria-hidden", "true");
    drop.innerHTML = `<svg viewBox="-1.15 -1.15 2.3 2.3" width="100%" height="100%"><path fill="${color}" d="M${path}Z"/></svg>`;
    drop.style.cssText = `position:fixed;z-index:99;pointer-events:none;width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px;will-change:transform,opacity`;
    document.body.append(drop);
    drop.animate(
      [{ transform: "scale(0) rotate(0deg)" }, { transform: "scale(1) rotate(60deg)" }],
      { duration: 450, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" },
    ).finished.then(() => {
      update();
      return drop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" }).finished;
    }).finally(() => drop.remove());
  };

  const liquify = (button, update) => {
    if (!document.startViewTransition || still.matches) return update();
    const box = button.getBoundingClientRect();
    const x = box.left + box.width / 2, y = box.top + box.height / 2;
    if (matchMedia("(max-width:1023px)").matches) {
      return ink(x, y, root.dataset.theme === "dark" ? "#E3E8F4" : "#14245C", update);
    }
    const transition = document.startViewTransition(update);
    transition.ready.then(() => {
      const frames = Array.from({ length: 41 }, (_, i) => ({ clipPath: blob(x, y, i / 40) }));
      root.animate(frames, { duration: DURATION, fill: "both", pseudoElement: "::view-transition-new(root)" });
      root.animate(
        [{ filter: "sepia(.9) contrast(1.15) saturate(1.3)" }, { filter: "sepia(.5)", offset: 0.65 }, { filter: "sepia(0)" }],
        { duration: DURATION, fill: "both", pseudoElement: "::view-transition-new(root)" },
      );
      // The outgoing screen sways and smears like wet ink while the new one pours in.
      root.animate(
        [
          { transform: "none", filter: "sepia(0) blur(0)" },
          { transform: "scale(1.04, 1.07) skewX(-3deg)", offset: 0.3 },
          { transform: "scale(1.08, 1.03) skewX(3deg)", offset: 0.6 },
          { transform: "scale(1.05, 1.12) translateY(3%)", filter: "sepia(.9) blur(4px)" },
        ],
        { duration: DURATION, fill: "both", easing: "ease-in-out", pseudoElement: "::view-transition-old(root)" },
      );
    }).catch(() => {});
  };

  addEventListener("click", (e) => {
    const button = e.target.closest("[data-theme-toggle]");
    if (!button || document.querySelector(".ink")) return;
    saved = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, saved); } catch {}
    const next = saved;
    liquify(button, () => set(next));
  });
})();
