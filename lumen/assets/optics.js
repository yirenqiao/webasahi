"use strict";
(() => {
  const one = (s) => document.querySelector(s),
    many = (s) => Array.from(document.querySelectorAll(s)),
    root = document.documentElement;
  const gate = one(".gateway"),
    dialog = one("dialog"),
    reel = one(".reel"),
    photo = one(".photo"),
    head = one("header"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n)),
    ease = (x) => x * x * (3 - 2 * x);
  if (dialog) {
    one(".menu").onclick = (e) => {
      if (dialog.showModal) {
        e.preventDefault();
        dialog.showModal();
      }
    };
    dialog.onclick = (e) => {
      if (e.target === dialog || e.target.closest("a")) dialog.close();
    };
  }
  let pending = false,
    move = false,
    dirty = true,
    running = false,
    lab,
    canvas,
    ctx,
    W,
    H,
    last = -1,
    level = 0;
  const input = (id) => one("#" + id),
    v = (id) => +input(id).value;
  const write = (el, value) => {
    if (el.textContent !== value) el.textContent = value;
  };
  function field(id, text) {
    write(input(id + "Val"), text);
    input(id).setAttribute("aria-valuetext", text);
  }
  function say(status, description) {
    write(input("status"), status);
    write(one(".response"), description);
  }
  function rng(seed) {
    return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  }
  function request() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }
  function update() {
    dirty = true;
    request();
  }
  function measure() {
    const scale = Math.min(1.7, devicePixelRatio || 1);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * scale) || canvas.height !== Math.round(H * scale)) {
      canvas.width = Math.round(W * scale);
      canvas.height = Math.round(H * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      dirty = true;
    }
  }
  function drag(cb) {
    let active = false,
      old;
    function point(e, start = false) {
      const rect = canvas.getBoundingClientRect(),
        x = clamp((e.clientX - rect.left) / rect.width),
        y = clamp((e.clientY - rect.top) / rect.height);
      cb(x, y, start ? x : old[0], start ? y : old[1], start);
      old = [x, y];
      update();
    }
    canvas.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      active = true;
      point(e, true);
    };
    canvas.onpointermove = (e) => {
      if (active && e.isPrimary) point(e);
    };
    canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = () => (active = false);
  }
  function init() {
    canvas = input("scene");
    ctx = canvas.getContext("2d");
    let selected = 0;
    const buttons = many("[data-choice]");
    function select(i) {
      selected = i;
      buttons.forEach((b, k) => b.setAttribute("aria-pressed", String(i === k)));
      update();
    }
    lab = window.experiment({
      one,
      input,
      v,
      pick: () => selected,
      field,
      say,
      rng,
      clamp,
      drag,
      update,
      quiet: () => reduced.matches,
    });
    one(".stage").prepend(photo);
    one(".lab").hidden = false;
    const jump = photo.querySelector(".down");
    jump.href = "#play";
    jump.lastChild.textContent = jump.dataset.start;
    input("play").onfocus = update;
    root.classList.add("js");
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          lab.stop?.();
          select(i);
        }),
    );
    one(".controls").oninput = (e) => {
      lab.stop?.();
      update();
    };
    input("reset").onclick = () => {
      many("input").forEach((el) => (el.value = el.defaultValue));
      select(0);
      lab.reset?.();
      update();
    };
    new ResizeObserver(update).observe(canvas);
    window.addEventListener("pagehide", () => lab.stop?.());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) lab.stop?.();
    });
  }
  function paint(clock) {
    pending = false;
    const y = scrollY,
      h = innerHeight;
    head.classList.toggle("past", y > 40);
    head.style.setProperty("--done", clamp(y / Math.max(1, root.scrollHeight - h)));
    if (gate) {
      const height = one(".port").offsetHeight,
        span = gate.offsetHeight - height,
        tiles = one(".tiles");
      const t = move ? clamp(y / span) : 0,
        view = one(".eye"),
        x = 0.695 * view.clientWidth,
        cy = 0.46 * view.clientHeight;
      gate.style.setProperty("--zoom", 1 + 6.4 * t * t);
      gate.style.setProperty("--leave", ease(clamp(t * 2.5)));
      tiles.style.setProperty("--lift", Math.max(0, span - y) + "px");
      tiles.style.setProperty("--x", x + "px");
      tiles.style.setProperty("--y", cy + "px");
      const d = Math.hypot(Math.max(x, innerWidth - x), Math.max(height - cy, cy));
      tiles.style.setProperty("--radius", Math.ceil(d * ease(clamp((t - 0.17) / 0.82))) + "px");
      return;
    }
    if (!lab) return;
    const note = one(".note"),
      article = one("article");
    const start = article.getBoundingClientRect().top;
    const signal =
      innerWidth > 800
        ? (h * 0.44 - start) / (h * 0.72)
        : (h * 0.9 - note.getBoundingClientRect().top) / (h * 0.47);
    note.style.setProperty("--ray", move ? ease(clamp(signal)) : 1);
    const p = move ? clamp(y / one(".stage").offsetHeight) : 1;
    const on = !move || p >= 0.77;
    if (last !== p || dirty) {
      reel.style.setProperty("--t", p);
      reel.style.setProperty("--leave", ease(clamp(p * 2.55)));
      reel.classList.toggle("gone", move && on);
      if (move) wipe(p);
      else photo.style.clipPath = "";
      const pane = one(".lab");
      pane.inert = !on;
      if (move && !on && pane.contains(document.activeElement)) document.activeElement.blur();
    }
    if (on && document.activeElement === input("play")) one(".lab").focus({ preventScroll: true });
    const area = canvas.getBoundingClientRect(),
      visible = area.bottom > 0 && area.top < h;
    if (running && !visible) lab.stop?.();
    if (visible && (p > 0 || dirty) && (last !== p || dirty || running)) {
      measure();
      dirty = false;
      if (W && H) {
        ctx.save();
        ctx.clearRect(0, 0, W, H);
        running = !!lab.draw(ctx, W, H, clock, ease(clamp(p / 0.77)));
        ctx.restore();
        if (running) request();
      }
    }
    if (!visible) dirty = true;
    last = p;
  }
  function wipe(p) {
    const t = ease(clamp((p - 0.03) / 0.73)),
      b = 100 * (1 - t);
    const body = document.body.className;
    let clip = "";
    if (body === "film") clip = "circle(" + b + "% at 65% 42%)";
    if (body === "lens") clip = "ellipse(" + b + "% " + b * 0.85 + "% at 65% 46%)";
    if (body === "slits") clip = "inset(0 " + 50 * t + "% 0 " + 50 * t + "%)";
    if (body === "transit") clip = "inset(0 0 0 " + t * 100 + "%)";
    if (body === "aurora" || body === "tide") {
      let path = "0% 0%,100% 0%";
      for (let i = 100; i >= 0; i--) {
        const r = i * 0.01,
          displacement =
            (body === "tide"
              ? Math.sin(r * 15 + p * 6) * 6 + Math.sin(35 * r) * 2
              : Math.sin(r * 7 + p * 5) * 10 + Math.cos(13 * r) * 6) * Math.sin(t * Math.PI);
        path += "," + i + "% " + (b + displacement) + "%";
      }
      clip = "polygon(" + path + ")";
    }
    photo.style.clipPath = clip;
  }
  function resize() {
    move = !reduced.matches && innerHeight >= (innerWidth > 800 ? 710 : 630) && innerWidth >= 320;
    root.classList.toggle("move", move && (gate || lab));
    if (lab) {
      lab.stop?.();
      one(".lab").inert = move && scrollY < 0.77 * one(".stage").offsetHeight;
    }
    last = -1;
    update();
  }
  if (gate) {
    root.classList.add("js");
    many(".tile").forEach((a) =>
      a.addEventListener("focus", () => {
        if (move && scrollY < one(".atlas").offsetTop) scrollTo(0, one(".atlas").offsetTop);
      }),
    );
  } else if (window.experiment) init();
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", resize);
  window.addEventListener("pageshow", resize);
  reduced.addEventListener("change", resize);
  document.fonts.ready.then(update);
  resize();
})();
