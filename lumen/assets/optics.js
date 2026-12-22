"use strict";
/* LUMEN：表紙の動き。場面の描き方は assets/scenes/ にある。 */
(() => {
  const one = (s) => document.querySelector(s),
    many = (s) => [...document.querySelectorAll(s)],
    root = document.documentElement,
    gate = one(".gateway"),
    reel = one(".reel"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)"),
    clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n)),
    ease = (x) => x * x * (3 - 2 * x);
  let pending = false,
    move = false;
  root.classList.add("js");
  function paint() {
    pending = false;
    const y = scrollY;
    if (reel) {
      const p = move ? clamp(y / innerHeight) : 0;
      reel.style.setProperty("--t", p);
      reel.style.setProperty("--leave", ease(clamp(p * 1.9)));
      return;
    }
    /* 目次：瞳の奥から、六つの光が開く */
    const height = one(".port").offsetHeight,
      span = gate.offsetHeight - height,
      tiles = one(".tiles"),
      t = move ? clamp(y / span) : 0,
      view = one(".eye"),
      x = 0.695 * view.clientWidth,
      cy = 0.46 * view.clientHeight,
      far = Math.hypot(Math.max(x, innerWidth - x), Math.max(height - cy, cy));
    gate.style.setProperty("--zoom", 1 + 6.4 * t * t);
    gate.style.setProperty("--leave", ease(clamp(t * 2.5)));
    tiles.style.setProperty("--lift", Math.max(0, span - y) + "px");
    tiles.style.setProperty("--x", x + "px");
    tiles.style.setProperty("--y", cy + "px");
    tiles.style.setProperty("--radius", Math.ceil(far * ease(clamp((t - 0.17) / 0.82))) + "px");
  }
  function request() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }
  function resize() {
    move = !reduced.matches && innerHeight >= (innerWidth > 800 ? 600 : 560);
    root.classList.toggle("move", move);
    request();
  }
  many(".tile").forEach((a) =>
    a.addEventListener("focus", () => {
      if (move && scrollY < one(".atlas").offsetTop) scrollTo(0, one(".atlas").offsetTop);
    }),
  );
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", resize);
  addEventListener("pageshow", resize);
  reduced.addEventListener("change", resize);
  resize();
})();
