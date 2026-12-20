window.experiment = ({ v, pick, field, say }) => {
  const { PI, sin, cos, hypot } = Math;
  const ca = document.createElement("canvas"),
    b = ca.getContext("2d");
  return {
    draw(c, w, h, now, t) {
      const wave = v("wave"),
        d = v("gap"),
        single = pick() == 1;
      const spacing = (2 * wave) / d,
        half = Math.min(w * 0.43, h * 0.58),
        x = w / 2,
        y = h * 0.25;
      const color =
        wave < 450
          ? "146,103,255"
          : wave < 500
            ? "69,169,255"
            : wave < 570
              ? "102,255,147"
              : wave < 590
                ? "255,236,95"
                : wave < 630
                  ? "255,125,40"
                  : "255,46,50";
      const rgb = color.split(",").map(Number);
      const sep = half * (0.1 + d / 800) * (0.45 + 0.55 * t),
        period = half * (0.054 + (wave - 400) * 0.00012);
      c.font = "12px sans-serif";
      c.fillStyle = "#eee";
      c.textAlign = "center";
      c.fillText("すき間", x, y - 31);
      c.fillStyle = "#ffffffac";
      c.fillRect(x - half, y, half * 2, 1);
      for (let s of [-1, 1]) {
        if (single && s === 1) continue;
        const xx = x + s * sep * 0.5;
        c.fillStyle = "rgb(" + color + ")";
        c.fillRect(xx - 2, y - 22, 4, 26);
        c.fillStyle = "white";
        c.fillRect(xx - 3, y - 1, 6, 4);
      }
      const ny = Math.ceil(Math.min(h * 0.34, h * 0.435 - 30)),
        nx = Math.ceil(2 * half);
      ca.width = nx;
      ca.height = ny;
      const buf = b.createImageData(nx, ny);
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          let u = i - half;
          const a = cos((hypot(u + sep / 2, j) * 2 * PI) / period - 9 * t),
            z = single ? 0 : cos((hypot(u - sep / 2, j) * 2 * PI) / period - 9 * t);
          let p = (i + j * nx) * 4,
            m = 0.06 + (0.38 * (a + z + 2) ** 2) / 8;
          buf.data[p] = rgb[0] * m;
          buf.data[p + 1] = rgb[1] * m;
          buf.data[p + 2] = rgb[2] * m;
          buf.data[p + 3] = 255;
        }
      b.putImageData(buf, 0, 0);
      c.drawImage(ca, x - half, y + 4);
      const base = h * 0.685,
        H = Math.max(21, h * 0.094);
      c.fillStyle = "#eee";
      c.fillText("壁の明るさ　／　中央からの距離", x, base - 9);
      for (let i = 0; i < 2 * half; i++) {
        let u = (i / half - 1) * 18;
        let power = single ? 0.25 : cos((PI * u) / spacing) ** 2;
        c.fillStyle = "rgba(" + color + "," + power + ")";
        c.fillRect(x - half + i, base, 1.15, H);
      }
      c.fillStyle = "#fff";
      for (let i = -2; i <= 2; i++)
        c.fillText(i * 9 + (i === 2 ? " mm" : ""), x + (i * half) / 2, base + H + 14);
      field("wave", wave + " nm");
      field("gap", (d / 1000).toFixed(2) + " mm");
      say(
        single ? "縞なし" : "縞の間隔　約 " + Number(spacing.toFixed(2)) + " mm",
        single
          ? "片方を閉じると、波の打ち消し合いがなくなる。暗かった場所にも光が届く。"
          : "中央は二つの波が強め合う。最初の暗い場所は、中央から左右に約" +
              Number((spacing / 2).toFixed(2)) +
              " mm。",
      );
    },
  };
};
