// Normal-incidence two-ray approximation with a single phase inversion.
window.experiment = ({ input, v, pick, drag, field, say, update }) => {
  const off = document.createElement("canvas"),
    b = off.getContext("2d");
  const n = 1.333,
    table = [];
  for (let d = 0; d <= 1000; d++)
    table.push([650, 530, 460].map((lambda) => Math.sin((2 * Math.PI * n * d) / lambda) ** 2));
  let depth,
    side = 0,
    texture;
  drag((x, y, u, z, first) => {
    if (first) depth = v("depth") - x * 610;
    input("depth").value = depth + x * 610;
  });
  input("dark").onclick = () => {
    input("depth").value = 244;
    document.querySelector('[data-choice="1"]').click();
    update();
  };
  function init(s) {
    side = s;
    off.width = off.height = s;
    texture = new Float32Array(s * s);
    const { sin, cos, hypot } = Math;
    for (let j = 0; j < s; j++)
      for (let i = 0; i < s; i++) {
        const x = (i - s / 2) / (s / 2),
          y = (j - s / 2) / (s / 2),
          r = hypot(x, y);
        const u = x + 0.24 * sin(4 * y + sin(x * 6)) + 0.08 * sin(y * 8),
          a = y + 0.2 * sin(u * 5 + x * 2) + 0.11 * cos(8 * y + 3 * x);
        texture[j * s + i] =
          y * 195 +
          r *
            (74 * sin(a * 8 + u * 4) +
              24 * sin(a * 16 + sin(x * 14)) +
              10 * sin(a * 33 + x * 15) +
              8 * cos(31 * u - y * 6));
      }
  }
  return {
    draw(c, w, h, now, t) {
      const d = v("depth"),
        single = pick() === 1;
      const size = Math.min(w * 0.94, h * 0.8),
        s = Math.min(620, Math.ceil(size));
      if (side !== s) init(s);
      const data = b.createImageData(s, s),
        pix = data.data;
      for (let j = 0; j < s; j++)
        for (let i = 0; i < s; i++) {
          const k = j * s + i,
            dx = (2 * i) / s - 1,
            dy = (2 * j) / s - 1,
            r = dx * dx + dy * dy;
          if (r > 1) continue;
          const th = Math.round(Math.max(0, d + texture[k] * (1 + 0.18 * (1 - t))));
          const rgb = table[Math.min(1000, th)],
            p = k * 4,
            l = 0.65 + 0.31 * Math.sqrt(1 - r);
          pix[p] = 12 + 241 * Math.sqrt(rgb[0]) * l;
          pix[p + 1] = 6 + (single ? 0 : 218 * Math.sqrt(rgb[1]) * l);
          pix[p + 2] = 12 + (single ? 0 : 240 * Math.sqrt(rgb[2]) * l);
          pix[p + 3] = 255;
        }
      b.putImageData(data, 0, 0);
      const x = w / 2,
        y = h * 0.455,
        r = size / 2;
      c.drawImage(off, x - r, y - r, size, size);
      let edge = c.createRadialGradient(x, y, 0, x, y, r);
      edge.addColorStop(0, "#0000");
      edge.addColorStop(0.82, "#0000");
      edge.addColorStop(0.98, "#08061588");
      edge.addColorStop(0.995, "#fff7");
      edge.addColorStop(1, "#fff2");
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = edge;
      c.fill();
      c.strokeStyle = "#fff";
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(x, y, 7, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = "#000b";
      c.beginPath();
      c.arc(x, y, 8.5, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([2, 5]);
      c.beginPath();
      c.moveTo(x + 9, y);
      c.lineTo(w * 0.98, y);
      c.strokeStyle = "#ffffffe0";
      c.stroke();
      field("depth", d + " nm");
      const a = table[d].map((u) => Math.round(u * 100));
      say(
        "中央　" + d + " nm",
        single
          ? "中央の赤の強さは最大時の約" + a[0] + "％。122 nm と244 nm を比べてみよう。"
          : "中央の相対強度　赤 " +
              a[0] +
              "％、緑 " +
              a[1] +
              "％、青 " +
              a[2] +
              "％。各色が最も強いときを100％とした。",
      );
    },
  };
};
