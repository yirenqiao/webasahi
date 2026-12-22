"use strict";
(() => {
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const clamp = (v) => Math.max(0, Math.min(v, 1));
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  root.classList.add("js");

  // Derive every frame from current geometry so reverse scrolling and history restores agree.
  const opening = $(".opening"),
    lead = $(".lead"),
    layers = all(".layer"),
    rows = all(".rows a");
  const folds = all(".blinds i"),
    detail = $(".detail");
  let frame = 0;
  function paint() {
    frame = 0;
    const h = innerHeight;
    const mobile = matchMedia("(max-width:760px)").matches;
    const animate = root.classList.contains("motion");
    if (lead) {
      lead.style.setProperty("--p", animate ? clamp(scrollY / h) : 0);
      rows.forEach((row, i) => {
        if (!i) return;
        const b = row.getBoundingClientRect();
        const pos = (h * (mobile ? 0.61 : 0.48) - b.top) / Math.min(b.height * 0.45, h * 0.24);
        layers[i].style.clipPath =
          "inset(" + 100 * (1 - (animate ? clamp(pos) : Number(pos > 0.5))) + "% 0 0)";
      });
    }
    if (opening) {
      const box = opening.getBoundingClientRect();
      const p = animate ? clamp(-box.top / Math.max(1, box.height - $(".stage").offsetHeight)) : 0;
      opening.style.setProperty("--p", p);
      opening.classList.toggle("exited", p >= 0.405);
      opening.style.setProperty("--rise", clamp(p * 2.35));
      opening.style.setProperty("--in", clamp((p - 0.29) * 2.3));
      folds.forEach((fold, i) => fold.style.setProperty("--fold", clamp(2 * p - i * 0.18)));
      const rect = detail.getBoundingClientRect();
      detail.style.setProperty("--pan", animate ? 2 * clamp((h - rect.top) / (h + rect.height)) - 1 : 0);
    }
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function setup() {
    root.classList.toggle("motion", !reduced.matches && innerHeight >= (innerWidth <= 760 ? 580 : 660));
    queue();
  }
  addEventListener("scroll", queue, { passive: true });
  addEventListener("pageshow", queue);
  addEventListener("resize", setup);
  reduced.addEventListener("change", setup);
  document.fonts.ready.then(queue);
  setup();
})();
