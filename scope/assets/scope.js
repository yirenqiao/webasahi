"use strict";
(() => {
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s)),
    root = document.documentElement,
    reduce = matchMedia("(prefers-reduced-motion: reduce)"),
    menu = $("dialog");
  const clamp = (n) => Math.max(0, Math.min(1, n)),
    { sin, cos, PI } = Math;
  root.classList.add("js");
  $(".menu").onclick = (e) => {
    if (menu.showModal) {
      e.preventDefault();
      menu.showModal();
    }
  };
  menu.onclick = (e) => {
    if (e.target === menu || e.target.closest("a")) menu.close();
  };
  const header = $("header"),
    slides = all(".slide"),
    links = all(".rail a"),
    lead = $(".opening"),
    mode = document.body.className,
    fx = $(".fx");
  let frame = 0,
    anim = false,
    lab,
    screen,
    prev = -1;
  function size(canvas, limit = 1.6) {
    const ratio = Math.min(devicePixelRatio || 1, limit),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return null;
    if (canvas.width != Math.round(w * ratio) || canvas.height != Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { ctx, w, h };
  }
  function render() {
    if (screen) {
      const dims = size(screen, 2);
      if (dims) lab.draw(dims.ctx, dims.w, dims.h);
    }
  }
  if (lead && window.feature) {
    const panel = $(".panel"),
      range = all(".panel input"),
      bts = all(".choice button");
    let selected = 0;
    const setVal = (name, txt) => {
      const field = $("#" + name);
      field.setAttribute("aria-valuetext", txt);
      $("#" + name + "Txt").textContent = txt;
    };
    const say = (out, msg) => {
      for (const [sel, v] of [
        ["#readout", out],
        ["#response", msg],
      ])
        if ($(sel).textContent !== v) $(sel).textContent = v;
    };
    const num = (id) => Number($("#" + id).value);
    const pick = () => selected;
    const refresh = () => {
      lab.change?.();
      render();
    };
    const choose = (i) => {
      selected = i;
      bts.forEach((b, n) => b.setAttribute("aria-pressed", String(i === n)));
      refresh();
    };
    const drag = (fn) => {
      let down = false,
        start;
      screen.onpointerdown = (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        screen.setPointerCapture(e.pointerId);
        down = true;
        start = e.clientX;
        move(e, true);
      };
      function move(e, first = false) {
        if (!down || !e.isPrimary) return;
        let r = screen.getBoundingClientRect();
        fn(
          (e.clientX - r.x) / r.width,
          (e.clientY - r.y) / r.height,
          (e.clientX - start) / r.width,
          first,
          r.width,
          r.height,
        );
        refresh();
      }
      screen.onpointermove = (e) => move(e);
      screen.onpointercancel = screen.onlostpointercapture = screen.onpointerup = () => (down = false);
    };
    screen = $("#viz");
    try {
      lab = window.feature({ $, num, pick, say, setVal, drag, render, reduce });
      $(".lab").hidden = false;
      $(".offline").hidden = true;
      panel.oninput = refresh;
      bts.forEach((b, i) => (b.onclick = () => choose(i)));
      $("#reset").onclick = () => {
        range.forEach((el) => {
          el.value = el.defaultValue;
          el.checked = el.defaultChecked;
        });
        choose(0);
      };
      choose(0);
      new ResizeObserver(render).observe(screen);
    } catch (e) {
      $(".lab").hidden = true;
      $(".offline").hidden = false;
      screen = null;
      console.error(e);
    }
  }
  function overlay(t) {
    const { ctx: c, w, h } = size(fx, 1.4);
    c.clearRect(0, 0, w, h);
    if (!anim || !t) return;
    const mobile = innerWidth <= 820,
      s = Math.min(w * 0.82, h);
    const photo = $(".backdrop img"),
      ox = parseFloat(getComputedStyle(photo).objectPosition) / 100;
    const pixelWidth = Math.max(w, h * (photo.naturalWidth / photo.naturalHeight || 1.78));
    const origin = mode === "storm" ? 0.705 : mode === "shadow" ? 0.675 : 0.69;
    const x = mode === "fly" && mobile ? w * 0.5 : w * ox + (origin - ox) * pixelWidth,
      y = h * (mode === "shadow" ? 0.5 : 0.46);
    const color = getComputedStyle(document.body).getPropertyValue("--accent");
    c.save();
    if (mode === "math" || mode === "splat") {
      const W = Math.max(w, h * 1.71),
        H = W / 1.71;
      c.translate((w - W) * ox, (h - H) * 0.48);
      if (mode === "math") plates.linework(c, W, H, t * 2.3);
      else plates.shrine(c, W, H, -0.42 + t * 1.42, 1 - 0.92 * t * t, 1, true);
    } else if (mode === "coda") {
      c.strokeStyle = color;
      c.lineWidth = 1;
      c.globalAlpha = clamp(t * 3);
      const cy = h * (0.12 + t * 0.65);
      for (let a = 0; a < 10; a++) {
        c.beginPath();
        for (let i = 0; i < w; i += 2) {
          let u = i / w,
            amp = 0;
          for (let p of [0.13, 0.31, 0.49, 0.67, 0.92]) amp += Math.exp(-Math.abs(u - p) * 80);
          c.lineTo(
            i,
            cy + s * (amp * 0.12 * sin(i * 0.61 + a * 0.55) + 0.007 * cos(i * 0.04 + a * 0.63 + 10 * t)),
          );
        }
        c.stroke();
        c.globalAlpha = 0.28 * t;
      }
    } else if (mode === "storm") {
      c.translate(x, y);
      c.globalAlpha = t;
      c.lineWidth = 0.9;
      for (let i = 0; i < 34; i++) {
        c.strokeStyle = i % 4 ? "#95ebff90" : "white";
        c.beginPath();
        for (let j = 0; j <= 150 * t; j++) {
          let l = j / 150,
            r = s * (0.045 + l * 0.5),
            a = i * 0.185 + l * 3.3 - 2 * t;
          c.lineTo(cos(a) * r, sin(a) * r * 0.67);
        }
        c.stroke();
      }
    } else if (mode === "fly") {
      c.globalAlpha = t;
      c.fillStyle = "#100108";
      c.fillRect(0, 0, w, h);
      c.translate(x, y);
      c.scale(1 + 0.3 * t, 1 + 0.3 * t);
      const rng = plates.randomStream(18);
      for (let j = 0; j < 260; j++) {
        const a = rng() * 2 * PI,
          l = s * (0.08 + 0.36 * rng());
        c.beginPath();
        c.moveTo(0, 0);
        const dx = l * cos(a + t),
          dy = l * sin(a + t);
        c.quadraticCurveTo(-dy * 0.35, dx * 0.3, dx, dy);
        c.strokeStyle = "#ff786239";
        c.stroke();
        c.beginPath();
        c.arc(dx, dy, 2 * rng() + 0.4, 0, 7);
        c.fillStyle = color;
        c.fill();
      }
    } else {
      c.translate(x, y);
      c.strokeStyle = color;
      c.lineWidth = 1.1;
      c.globalAlpha = t;
      for (let j = 0; j < 16; j++) {
        c.beginPath();
        c.setLineDash([1 + j, 6 + j]);
        c.arc(0, 0, s * (0.115 + j * 0.016), t * j * 0.09, t * j * 0.09 + 2 * PI);
        c.stroke();
      }
    }
    c.restore();
  }
  function paint() {
    frame = 0;
    const h = innerHeight;
    header.classList.toggle("slim", scrollY > 42);
    header.style.setProperty("--done", clamp(scrollY / (root.scrollHeight - h || 1)));
    if (slides.length) {
      let active = 0;
      slides.forEach((el, i) => {
        const top = el.getBoundingClientRect().top;
        if (top < h * 0.5) active = i;
        if (anim) {
          const pos = (scrollY - el.previousElementSibling.offsetTop) / h;
          el.style.setProperty("--travel", clamp(pos));
          el.querySelector(".covercopy").style.setProperty("--away", clamp(pos * 1.4));
        }
      });
      links.forEach((a, i) => {
        if (i === active) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
      });
    }
    if (lead) {
      const t = anim ? clamp(scrollY / (lead.offsetHeight - $(".cover").offsetHeight || 1)) : 0;
      if (t !== prev) {
        prev = t;
        lead.classList.toggle("gone", t >= 0.39);
        lead.style.setProperty("--p", t);
        lead.style.setProperty("--away", clamp(t * 2.55));
        lead.style.setProperty("--show", clamp((t - 0.3) * 2.2));
        overlay(t);
      }
    }
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function resize() {
    prev = -1;
    anim = !reduce.matches && innerHeight >= (innerWidth <= 820 ? 600 : 690);
    root.classList.toggle("motion", anim);
    slides.forEach((el) => {
      el.style.removeProperty("--travel");
      el.querySelector(".covercopy").style.removeProperty("--away");
    });
    queue();
  }
  addEventListener("scroll", queue, { passive: true });
  addEventListener("pageshow", resize);
  addEventListener("resize", resize);
  reduce.addEventListener("change", resize);
  slides.forEach((el, i) => {
    el.querySelector(".entry").addEventListener("focus", () => {
      if (anim && Math.abs(scrollY - el.previousElementSibling.offsetTop) > 2)
        scrollTo(0, el.previousElementSibling.offsetTop);
    });
  });
  resize();
})();
