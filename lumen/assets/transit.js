// Area of intersection of two discs in units of the stellar disc area.
window.experiment = ({ input, v, field, rng, drag, update, say, quiet, clamp }) => {
  const { PI, sqrt, acos, abs } = Math;
  let run = 0,
    span = 0.32;
  function loss(r, d) {
    if (d >= 1 + r) return 0;
    if (d <= 1 - r) return r * r;
    const u = (1 + d * d - r * r) / (2 * d),
      a = acos(clamp(u, -1, 1)),
      b = acos(clamp((d - u) / r, -1, 1));
    return (a + r * r * b - d * sqrt(Math.max(0, 1 - u * u))) / PI;
  }
  function stop() {
    run = 0;
    input("pass").textContent = "通過を再生";
  }
  drag((x) => {
    stop();
    input("time").value = (0.5 + (x - 0.5) / span) * 100;
  });
  input("pass").onclick = () => {
    if (run) stop();
    else if (quiet()) {
      input("time").value = (v("time") + 25) % 125;
    } else {
      run = performance.now();
      input("pass").textContent = "停止する";
    }
    update();
  };
  const star = document.createElement("canvas");
  star.width = star.height = 600;
  const b = star.getContext("2d"),
    seed = rng(665);
  b.fillStyle = "#ffad35";
  b.beginPath();
  b.arc(300, 300, 299, 0, PI * 2);
  b.fill();
  b.clip();
  for (let i = 0; i < 92000; i++) {
    b.fillStyle = i % 3 ? "#ffdd6577" : "#b6251166";
    b.fillRect(seed() * 600, seed() * 600, seed() * 5, seed() * 5);
  }
  return {
    stop,
    reset: stop,
    draw(c, w, h, now, t) {
      if (run) {
        let u = clamp((now - run) / 6200);
        input("time").value = Math.round(u * 100);
        if (u === 1) stop();
      }
      const r = v("radius") / 100,
        u = v("time") / 100,
        x = w / 2,
        y = h * 0.31,
        R = Math.min(w * 0.242, h * 0.226),
        distance = (u - 0.5) * 3.2,
        amount = loss(r, abs(distance));
      span = (R * 3.2) / w;
      const random = rng(988);
      for (let i = 0; i < 390; i++) {
        c.fillStyle = "rgba(255,255,255," + random() * 0.69 + ")";
        c.fillRect(random() * w, random() * h * 0.6, random() * 2, 1);
      }
      c.save();
      c.shadowColor = "#ff6506";
      c.shadowBlur = R * 0.38;
      c.drawImage(star, x - R, y - R, 2 * R, 2 * R);
      c.restore();
      c.beginPath();
      c.arc(x + R * (distance + (1 - t) * 1.45), y, R * r, 0, PI * 2);
      c.fillStyle = "#040307";
      c.fill();
      c.strokeStyle = "#ffdd9560";
      c.lineWidth = 1;
      c.stroke();
      const x0 = Math.min(59, w * 0.17),
        x1 = w - 14,
        base = h * 0.652,
        k = h * 2.12;
      c.font = "11px monospace";
      c.textAlign = "right";
      c.fillStyle = "#eedccd";
      for (let a of [0, 3, 6]) {
        const yy = base + (a * k) / 100;
        c.fillText(100 - a + "%", x0 - 6, yy + 4);
        c.fillStyle = "#f49f432a";
        c.fillRect(x0, yy, x1 - x0, 1);
        c.fillStyle = "#eedccd";
      }
      c.textAlign = "left";
      c.fillText("明るさ（通過前＝100%）", x0, base - 12);
      c.beginPath();
      for (let i = 0; i <= 200; i++) {
        const p = i / 200;
        c.lineTo(x0 + (x1 - x0) * p, base + k * loss(r, abs((p - 0.5) * 3.2)));
      }
      c.lineWidth = 2;
      c.strokeStyle = "#ffb660";
      c.stroke();
      const cx = x0 + u * (x1 - x0);
      c.fillStyle = "#fff";
      c.fillRect(cx, base, 1, k * 0.066);
      c.beginPath();
      c.arc(cx, base + k * amount, 4.4, 0, PI * 2);
      c.fill();
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.fillText("通過の進み具合　0 → 100%", (x0 + x1) / 2, base + k * 0.066 + 18);
      field("radius", v("radius") + "％");
      field("time", v("time") + "％");
      say(
        "明るさ　" + (100 - amount * 100).toFixed(2) + "％",
        "最大の減光率は " +
          (100 * r * r).toFixed(2) +
          "％。恒星にすっぽり重なる間、半径比の２乗だけ光が減る。",
      );
      return !!run;
    },
  };
};
