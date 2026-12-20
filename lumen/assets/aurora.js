window.experiment = ({ input, v, field, pick, rng, drag, update, quiet, say }) => {
  const { sin, cos, PI } = Math;
  let run = 0,
    initial,
    pan;
  function stop() {
    run = 0;
    input("wind").textContent = "幕を動かす";
  }
  drag((x, y, u, w, first) => {
    stop();
    if (first) pan = v("fold") - x * 100;
    input("fold").value = pan + x * 100;
  });
  input("wind").onclick = () => {
    if (run) stop();
    else if (quiet()) input("fold").value = (v("fold") + 25) % 101;
    else {
      initial = v("fold");
      run = performance.now();
      input("wind").textContent = "一時停止";
    }
    update();
  };
  const colours = ["#f44766", "#52ffac", "#ff70d4"];
  return {
    stop,
    reset: stop,
    draw(c, w, h, time, t) {
      const r = rng(11746),
        id = pick(),
        alt = (y) => h * (0.8 - y * 0.0021),
        start = w * 0.16,
        end = w * 0.96;
      if (run) {
        let u = (time - run) / 1000;
        input("fold").value = 50 + 50 * sin(u * 0.9 + Math.asin(initial / 50 - 1));
        if (u > 7) stop();
      }
      const phase = v("fold") * 0.064 + t * 2;
      for (let i = 0; i < 600; i++) {
        c.fillStyle = "rgba(255,255,255," + r() * 0.7 + ")";
        c.fillRect(r() * w, h * r() * 0.86, r() * 1.8, r() * 1.8);
      }
      c.save();
      c.globalCompositeOperation = "lighter";
      for (let j = 0; j < 3; j++) {
        if (id && id !== j + 1) continue;
        const g = c.createLinearGradient(0, 0, 0, 1);
        g.addColorStop(0, colours[j] + "00");
        g.addColorStop(0.35, colours[j] + "75");
        g.addColorStop(0.88, colours[j] + "fc");
        g.addColorStop(1, colours[j] + "00");
        const hi = [354, 215, 108][j],
          low = [192, 97, 75][j];
        for (let ribbon = 0; ribbon < 3; ribbon++) {
          const steps = Math.floor(Math.min(880, w * 1.25));
          for (let i = 0; i < steps; i++) {
            const u = i / steps,
              a = u * 10 + phase + ribbon * 1.1;
            const fold =
              sin(a) * 0.068 +
              0.026 * sin(2 * a + phase) +
              0.011 * sin(4 * a + sin(11 * u)) +
              0.002 * sin(53 * a + phase);
            const dx = start + (end - start) * (u + fold);
            const z = sin(a * 1.6 + phase) * 6 + 4 * cos(13 * a) * 0.18 + 9 * cos(a * 0.7) - ribbon * 5;
            const y = alt(hi + z + sin(a * 2.55) * 8),
              bottom = alt(low + z);
            c.save();
            c.translate(dx, y);
            c.scale(1, bottom - y);
            c.globalAlpha = (0.15 + 0.32 * r()) * (1 - ribbon * 0.26) * Math.pow(sin(PI * u), 0.48);
            c.fillStyle = g;
            c.fillRect(0, 0, (w / steps) * 1.4, 1);
            c.restore();
          }
        }
      }
      c.restore();
      c.font = "12px monospace";
      c.fillStyle = "#ddd";
      c.fillText("高度", 10, Math.max(13, alt(300) - 21));
      c.strokeStyle = "#dbf7ff41";
      c.lineWidth = 0.8;
      for (let z of [0, 100, 200, 300]) {
        const y = alt(z);
        c.fillText(z + " km", 10, y - 5);
        c.beginPath();
        c.moveTo(9, y);
        c.lineTo(w - 8, y);
        c.stroke();
      }
      field("fold", v("fold") + "％");
      say(
        ["高度による色の違い", "酸素　約200 km 以上", "酸素　約100〜200 km", "窒素　約100 km 以下"][id],
        [
          "同じ酸素から、赤と緑の光が生まれる。窒素のピンクは幕の下端を彩る。",
          "高い場所では空気が薄く、酸素は赤い光を放つまでの間に他の粒子と衝突しにくい。",
          "見慣れた緑の光。酸素が赤い光を出すときとは、エネルギーの状態が違う。",
          "低いところまで電子が届くと、窒素が発するピンクの光が見えることがある。",
        ][id],
      );
      return !!run;
    },
  };
};
