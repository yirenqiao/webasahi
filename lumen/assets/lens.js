// Inverse ray mapping for a point lens: beta = theta - m theta / |theta|².
window.experiment = ({ input, v, say, field, rng, drag, update }) => {
  const { PI, exp, sqrt, sin, cos, atan2, hypot, round } = Math;
  const off = document.createElement("canvas"),
    b = off.getContext("2d");
  let size, texture, grid, buf;
  function prepare(n) {
    size = n;
    off.width = off.height = n;
    buf = b.createImageData(n, n);
    grid = new Float32Array(n * n * 2);
    const pix = buf.data,
      seed = rng(555);
    for (let i = 0; i < n * n; i++) {
      const x = (((i % n) + 0.5) / n) * 5 - 2.5,
        y = ((Math.floor(i / n) + 0.5) / n) * 5 - 2.5;
      const r2 = x * x + y * y,
        r = sqrt(r2),
        a = 1 / (0.00001 + r2);
      const halo = 140 * exp(-r * 3.95) + 165 * exp(-r2 * 46) + 120 * exp(-r2 * 380),
        star = seed() > 0.997 ? 220 * seed() ** 3 : 0;
      grid[2 * i] = a;
      grid[2 * i + 1] = halo + star;
      pix[4 * i + 3] = 255;
    }
    texture = new Float32Array(256 * 256);
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        const x = (i - 128) / 128,
          y = (j - 128) / 128,
          r = hypot(x, y),
          a = atan2(y, x);
        const arms = 0.32 + 0.68 * (0.5 + 0.5 * sin(3 * a + 12 * r + 0.5 * cos(a * 3))) ** 2;
        texture[j * 256 + i] =
          Math.min(1, (0.8 + 0.5 * seed()) * (2 * exp(-r * 6) + 0.94 * arms * exp(-r * 2.6))) *
          Math.max(0, 1 - r * r);
      }
  }
  drag((x) => {
    input("offset").value = (x - 0.5) * 270;
  });
  input("align").onclick = () => {
    input("offset").value = 0;
    update();
  };
  return {
    draw(c, w, h, now, t) {
      const mass = v("mass") / 100,
        offset = v("offset") / 100,
        side = Math.min(w, h * 0.88),
        n = Math.min(630, round(side * 1.25));
      if (size !== n) prepare(n);
      const pix = buf.data;
      for (let j = 0; j < n; j++) {
        const y = ((j + 0.5) / n) * 5 - 2.5;
        for (let i = 0; i < n; i++) {
          const x = ((i + 0.5) / n) * 5 - 2.5,
            k = j * n + i,
            f = 1 - grid[k * 2] * mass * t;
          const X = 128 + Math.floor((x * f - offset) * 480),
            Y = 128 + Math.floor(y * f * 480);
          let f1 = 0;
          if (X >= 0 && X < 256 && Y >= 0 && Y < 256) f1 = texture[Y * 256 + X];
          const h1 = grid[k * 2 + 1];
          pix[4 * k] = h1 + 230 * f1;
          pix[4 * k + 1] = h1 * 0.82 + 338 * f1;
          pix[4 * k + 2] = h1 * 0.63 + 565 * f1;
        }
      }
      b.putImageData(buf, 0, 0);
      const x = w / 2,
        y = h * 0.456;
      c.drawImage(off, x - side / 2, y - side / 2, side, side);
      const bg = c.createRadialGradient(x, y, side * 0.34, x, y, side * 0.5);
      bg.addColorStop(0, "#01020700");
      bg.addColorStop(1, "#010207");
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      const random = rng(1999);
      for (let i = 0; i < 1800; i++) {
        const a = random() * w,
          z = random() * h;
        c.fillStyle = "rgba(217,231,255," + random() ** 6 * 0.58 + ")";
        c.fillRect(a, z, 1, 1);
      }
      field("mass", mass.toFixed(2) + " 倍");
      field("offset", offset.toFixed(2));
      say(
        "整列時の半径　" + sqrt(mass).toFixed(2) + " 倍",
        offset === 0
          ? "二つの中心が重なった。質量を0.25倍から１倍にすると、輪の半径は0.5倍から１倍になる。"
          : "手前の質量を固定したまま、背景の銀河がずれると、輪がほどけて弧や二つの像になる。",
      );
    },
  };
};
