// Lightweight vanilla motion kit: no React, no anime.js, respects prefers-reduced-motion.
export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const outExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const activeCounts = new WeakMap();

export function pulse(el) {
  if (reduce || !el) return;
  el.classList.remove("is-pulsing");
  void el.offsetWidth;
  el.classList.add("is-pulsing");
}

export function countTo(el, from, to, { duration = 700, format = String, onDone } = {}) {
  if (!el) return;
  const prev = activeCounts.get(el);
  if (prev) cancelAnimationFrame(prev);
  const start = Number.isFinite(from) ? from : 0;
  const end = Number.isFinite(to) ? to : 0;
  const finish = () => {
    activeCounts.delete(el);
    el.textContent = format(end);
    onDone?.();
  };
  if (reduce || start === end) return finish();
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / duration);
    el.textContent = format(Math.round(start + (end - start) * outExpo(p)));
    if (p < 1) activeCounts.set(el, requestAnimationFrame(step));
    else finish();
  };
  activeCounts.set(el, requestAnimationFrame(step));
}

export function slideTabPill(tabsEl) {
  if (!tabsEl || tabsEl.querySelector(".tab-pill")) return;
  const buttons = [...tabsEl.querySelectorAll("button")];
  if (!buttons.length) return;
  const pill = document.createElement("span");
  pill.className = "tab-pill";
  pill.setAttribute("aria-hidden", "true");
  tabsEl.prepend(pill);
  tabsEl.classList.add("has-pill");

  const place = (instant = false) => {
    const active = buttons.find((b) => b.getAttribute("aria-pressed") === "true") || buttons[0];
    if (!active || !active.offsetWidth) return;
    if (instant || reduce) pill.classList.add("no-anim");
    pill.style.width = `${active.offsetWidth}px`;
    pill.style.height = `${active.offsetHeight}px`;
    pill.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
    if (instant || reduce) {
      void pill.offsetWidth;
      pill.classList.remove("no-anim");
    }
  };

  place(true);
  buttons.forEach((b) => b.addEventListener("click", () => requestAnimationFrame(() => place(false))));
  if ("ResizeObserver" in window) new ResizeObserver(() => place(true)).observe(tabsEl);
  document.fonts?.ready.then(() => place(true));
  addEventListener("resize", () => place(true));
}

export function flyEnvelope(fromEl, toEl) {
  if (reduce || !fromEl || !toEl) return;
  const a = fromEl.getBoundingClientRect();
  const b = toEl.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const sx = a.left + a.width / 2 - 22;
  const sy = a.top + a.height / 2 - 16;
  const ex = b.left + Math.min(b.width - 56, b.width * 0.78);
  const ey = b.top + 28;
  const mx = (sx + ex) / 2;
  const my = Math.min(sy, ey) - 52;

  const env = document.createElement("div");
  env.className = "fly-env";
  env.setAttribute("aria-hidden", "true");
  env.innerHTML = `<svg viewBox="0 0 44 32" width="44" height="32" fill="none"><rect x="2" y="2" width="40" height="28" rx="4" fill="#fff" stroke="#000" stroke-width="3"/><path d="M3 5 22 19 41 5" stroke="#000" stroke-width="3" stroke-linejoin="round"/><rect x="30" y="6" width="7" height="8" fill="#FFC94D" stroke="#000" stroke-width="1.5"/></svg>`;
  document.body.append(env);
  env.animate(
    [
      { transform: `translate3d(${sx}px, ${sy}px, 0) scale(.65) rotate(-14deg)`, opacity: 0 },
      { transform: `translate3d(${sx}px, ${sy}px, 0) scale(1) rotate(-8deg)`, opacity: 1, offset: 0.14 },
      { transform: `translate3d(${mx}px, ${my}px, 0) scale(1.05) rotate(6deg)`, opacity: 1, offset: 0.56 },
      { transform: `translate3d(${ex}px, ${ey}px, 0) scale(.55) rotate(-12deg)`, opacity: 0 },
    ],
    { duration: 540, easing: "cubic-bezier(.16, 1, .3, 1)", fill: "forwards" },
  ).finished.finally(() => env.remove());
}

function typeCode(el) {
  const full = el.textContent ?? "";
  if (!full || reduce) return;
  el.textContent = "";
  const t0 = performance.now();
  const dur = Math.min(1100, Math.max(550, full.length * 7));
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    el.textContent = full.slice(0, Math.ceil(full.length * p));
    if (p < 1) requestAnimationFrame(step);
    else el.textContent = full;
  };
  requestAnimationFrame(step);
}

// Compact interactive workbench (no scroll-hijacking, no empty vertical space).
function setupStage() {
  const track = document.querySelector("[data-stage-track]");
  if (!track) return;
  const stage = track.querySelector("[data-stage]");
  const countEl = track.querySelector("#stage-count");
  const buttons = [...track.querySelectorAll("[data-beat-btn]")];
  if (!buttons.length) return;

  let currentBeat = 1;
  let userTookControl = false;
  let autoTimer = 0;

  const setBeat = (n, fromUser = false) => {
    currentBeat = n;
    const beat = String(n);
    if (stage) stage.setAttribute("data-beat", beat);
    buttons.forEach((b) => {
      if (b.dataset.beatBtn === beat) {
        b.setAttribute("aria-current", "step");
        if (fromUser) pulse(b);
      } else {
        b.removeAttribute("aria-current");
      }
    });
    if (n === 3 && countEl) countTo(countEl, 0, 12, { duration: 650 });
  };

  setBeat(1, false);

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      userTookControl = true;
      clearInterval(autoTimer);
      setBeat(Number(btn.dataset.beatBtn) || 1, true);
    });
    btn.addEventListener("pointerenter", () => {
      if (!userTookControl && matchMedia("(hover: hover)").matches) {
        clearInterval(autoTimer);
        setBeat(Number(btn.dataset.beatBtn) || 1, false);
      }
    });
    btn.addEventListener("focus", () => {
      userTookControl = true;
      clearInterval(autoTimer);
    });
  });

  if (!reduce && "IntersectionObserver" in window) {
    const sio = new IntersectionObserver(([entry]) => {
      clearInterval(autoTimer);
      if (entry.isIntersecting && !userTookControl && !document.hidden) {
        autoTimer = setInterval(() => {
          if (document.hidden || userTookControl) return clearInterval(autoTimer);
          setBeat((currentBeat % 3) + 1, false);
        }, 4500);
      }
    }, { threshold: 0.35 });
    sio.observe(track);
  }
}

function initMagnetic() {
  if (reduce || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const targets = document.querySelectorAll("[data-magnetic]");
  targets.forEach((el) => {
    const reset = () => {
      el.classList.add("mag-settle");
      el.style.transform = "";
    };
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const ox = (e.clientX - (r.left + r.width / 2)) * 0.2;
      const oy = (e.clientY - (r.top + r.height / 2)) * 0.22;
      const dx = Math.max(-6, Math.min(6, ox));
      const dy = Math.max(-5, Math.min(5, oy));
      el.classList.remove("mag-settle");
      el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    el.addEventListener("pointerleave", reset);
    el.addEventListener("pointercancel", reset);
    el.addEventListener("blur", reset);
  });
}

function initMascotCycle() {
  if (reduce) return;
  document.querySelectorAll("[data-mascot-cycle]").forEach((wrap) => {
    const poses = [...wrap.querySelectorAll(".oss-pose")];
    if (poses.length < 2) return;
    let idx = Math.max(0, poses.findIndex((p) => p.classList.contains("is-active")));
    let timer = 0;
    const swap = () => {
      if (document.hidden) return;
      poses[idx].classList.remove("is-active");
      idx = (idx + 1) % poses.length;
      poses[idx].classList.add("is-active");
    };
    const start = () => {
      if (!timer && !document.hidden) timer = setInterval(swap, 3200);
    };
    const stop = () => {
      if (timer) { clearInterval(timer); timer = 0; }
    };
    if ("IntersectionObserver" in window) {
      let visible = false;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start(); else stop();
      }, { threshold: 0.2 });
      io.observe(wrap);
      document.addEventListener("visibilitychange", () => (visible && !document.hidden ? start() : stop()));
    } else {
      start();
      document.addEventListener("visibilitychange", () => (!document.hidden ? start() : stop()));
    }
  });
}

export function initMotion() {
  document.addEventListener("visibilitychange", () => {
    document.documentElement.classList.toggle("doc-hidden", document.hidden);
  });

  if (reduce) return;
  document.documentElement.classList.add("m-live");

  const enters = document.querySelectorAll("[data-enter]");
  if (enters.length) {
    requestAnimationFrame(() => requestAnimationFrame(() => enters.forEach((el) => el.classList.add("is-entered"))));
  }

  const revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target;
        io.unobserve(el);
        const kind = el.dataset.reveal;
        if (kind === "type-code") typeCode(el);
        if (kind === "count-once") {
          const target = Number((el.dataset.target ?? el.textContent).replace(/[^\d]/g, ""));
          if (Number.isFinite(target) && target > 0) countTo(el, 0, target, { duration: 900, format: (v) => v.toLocaleString(document.documentElement.lang || "id") });
        }
      }
    }, { threshold: 0.2 });
    revealEls.forEach((el) => io.observe(el));
  }

  const loopEls = document.querySelectorAll(".tick, .marquee-lights, .obj-float, .mascot-breathe, .trust-objects, .fx-sparkles");
  if (loopEls.length && "IntersectionObserver" in window) {
    const lio = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.classList.toggle("is-paused", !e.isIntersecting);
    }, { threshold: 0.01 });
    loopEls.forEach((el) => lio.observe(el));
  }

  initMagnetic();
  initMascotCycle();
  setupStage();
}
