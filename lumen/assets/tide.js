// Locations represent a synthetic distribution. No measurements of cell density or flash time.
window.experiment = ({ input, pick, drag, say, rng, update, quiet }) => {
  const random = rng(651),
    N = 3400;
  const points = Array.from({ length: N }, (_, i) => {
    let x = random(),
      y = random() ** 0.84;
    return { x, y, phase: random() * 6.28, weight: random() ** 3, hit: 0 };
  });
  let start = 0,
    still = false,
    blank = false;
  function wave(x) {
    return 0.48 + 0.106 * Math.sin(x * 7.4) + 0.068 * Math.cos(x * 11) + 0.025 * Math.sin(x * 32);
  }
  function flash(x, y, u, v) {
    const dx = x - u,
      dy = y - v,
      d2 = dx * dx + dy * dy;
    for (const p of points) {
      const t = d2 ? Math.max(0, Math.min(1, ((p.x - u) * dx + (p.y - v) * dy) / d2)) : 0;
      const d = (p.x - u - dx * t) ** 2 + (p.y - v - dy * t) ** 2;
      if (d < 0.014) p.hit = Math.max(p.hit, Math.exp(-170 * d));
    }
  }
  function stop() {
    start = 0;
    input("swell").textContent = "波を走らせる";
  }
  function clear() {
    stop();
    blank = true;
    still = true;
    points.forEach((p) => (p.hit = 0));
    update();
  }
  function reset() {
    clear();
    blank = false;
    still = false;
  }
  input("swell").onclick = () => {
    if (start) {
      stop();
      still = true;
      update();
      return;
    }
    clear();
    blank = false;
    if (quiet()) {
      still = false;
    } else {
      start = performance.now();
      input("swell").textContent = "波を止める";
    }
    update();
  };
  input("clear").onclick = clear;
  drag((x, y, u, v) => {
    if (!still || blank) {
      points.forEach((p) => (p.hit = 0));
      still = true;
    }
    blank = false;
    stop();
    flash(x, y, u, v);
    update();
  });
  const light = document.createElement("canvas");
  light.width = light.height = 64;
  const b = light.getContext("2d"),
    g = b.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let [u, col] of [
    [0, "#ecffff"],
    [0.09, "#72faff"],
    [0.21, "#0adffcaa"],
    [0.45, "#0077ef46"],
    [1, "#0033dd00"],
  ])
    g.addColorStop(u, col);
  b.fillStyle = g;
  b.fillRect(0, 0, 64, 64);
  let then = 0;
  return {
    reset,
    stop,
    draw(c, w, h, now, t) {
      const count = pick() ? N : 1200,
        s = Math.min(w, h),
        dt = Math.min(80, Math.max(0, now - then));
      then = now;
      const y0 = start ? ((now - start) / 2400) * 1.5 - 0.26 : 0.5;
      const grd = c.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, "#010510");
      grd.addColorStop(0.55, "#00203b");
      grd.addColorStop(1, "#010810");
      c.fillStyle = grd;
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "lighter";
      for (let j = 0; j < 90; j++) {
        c.beginPath();
        c.strokeStyle = "rgba(13,114,169," + (0.07 + 0.05 * Math.sin(j)) + ")";
        for (let i = 0; i <= 100; i++) {
          let x = i / 100,
            y =
              j / 88 +
              0.02 * Math.sin(12 * x + j * 0.55) +
              0.018 * Math.sin(x * 21 + j * 0.36) +
              0.035 * Math.sin(x * 7 + j * 0.06 + t);
          c.lineTo(x * w, y * h);
        }
        c.stroke();
      }
      let alive = 0,
        more = false;
      for (let i = 0; i < count; i++) {
        const p = points[i],
          dy = p.y - wave(p.x) - (y0 - 0.5) - 0.29 * (1 - t);
        const val = Math.exp(-Math.abs(dy) * 15) * (1 + 0.2 * Math.cos(p.phase));
        if (!still) p.hit = val;
        if (start) p.hit = Math.max(p.hit, val);
        if (p.hit > 0.13) alive++;
        const power = Math.max(0.018, p.hit) * (0.58 + p.weight * 0.6);
        if (p.hit > 0.015 && still && !quiet() && !blank) {
          more = true;
          p.hit *= Math.exp(-dt / 760);
        }
        const x = p.x * w,
          y = p.y * h;
        c.globalAlpha = Math.min(1, 0.03 + power);
        const r = (s * 0.019 + 5) * (0.6 + p.weight * 1.7);
        c.drawImage(light, x - r, y - r, r * 2, r * 2);
      }
      c.globalAlpha = 1;
      if (start && now - start > 2600) {
        stop();
        still = true;
      }
      if (start || more) input("status").textContent = "発光中　" + alive.toLocaleString("ja-JP") + " 点";
      else
        say(
          "発光中　" + alive.toLocaleString("ja-JP") + " 点",
          blank
            ? "波を走らせるか、画面に触れると、刺激が加わった場所が光る。"
            : "模式図の粒は" +
                count.toLocaleString("ja-JP") +
                "点。動いた水の近くで、粒が集まって光の筋をつくる。",
        );
      return start !== 0 || more;
    },
  };
};
