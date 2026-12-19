// Procedural plates. Coordinates are dimensionless, not survey data.
const plates = (() => {
  const { sin, cos, sqrt, PI, random } = Math,
    TAU = PI * 2;
  function randomStream(seed) {
    return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  }
  function linework(c, w, h, turn = 0) {
    c.fillStyle = "#1515a7";
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w * 0.685, h * 0.5);
    c.scale(h * 0.41, h * 0.41);
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 1.7);
    grad.addColorStop(0, "#305cff");
    grad.addColorStop(0.68, "#1920ea");
    grad.addColorStop(1, "#1515a7");
    c.fillStyle = grad;
    c.fillRect(-2, -2, 4, 4);
    c.rotate(turn * 0.32);
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 340; i++) {
      let a = (i / 340) * TAU,
        rad = 0.58 + 0.31 * sin(a * 3 + turn);
      c.beginPath();
      c.ellipse(0.46 * cos(a), 0.46 * sin(a), rad, rad * 0.78, a * 2 + turn, 0, TAU);
      c.lineWidth = 0.0016;
      c.strokeStyle = "rgba(98,180,255,.29)";
      c.stroke();
    }
    c.globalCompositeOperation = "source-over";
    function poly(pts, color, l = 0.004) {
      c.beginPath();
      pts.forEach((p) => c.lineTo(...p));
      c.strokeStyle = color;
      c.lineWidth = l;
      c.stroke();
    }
    for (let i = 0; i < 180; i++) {
      const a = (i * TAU) / 180;
      poly(
        [
          [1.31 * cos(a), 1.31 * sin(a)],
          [(1.31 + (i % 5 ? 0.013 : 0.041)) * cos(a), (1.31 + (i % 5 ? 0.013 : 0.041)) * sin(a)],
        ],
        "#ffffff88",
        0.002,
      );
    }
    for (let r of [1.01, 1.31]) {
      c.beginPath();
      c.arc(0, 0, r, 0, TAU);
      c.lineWidth = 0.002;
      c.strokeStyle = "#fff8";
      c.stroke();
    }
    c.rotate(-0.37);
    let th = 1.1 + 0.42 * sin(turn),
      v = [cos(th), -sin(th)],
      l = [-1, 0],
      r = [1, 0];
    poly([l, v, r, l], "#fffa76", 0.009);
    poly([v, [0, 0]], "#ffffff", 0.004);
    for (let p of [v, l, r, [0, 0]]) {
      c.beginPath();
      c.arc(...p, 0.028, 0, TAU);
      c.fillStyle = "#fffc88";
      c.fill();
    }
    c.restore();
  }
  // A shrine gate drawn with a reproducible cloud of points on its surfaces.
  function scatter() {
    const rng = randomStream(9),
      cloud = [];
    function add(x, y, z, col, s = 1) {
      cloud.push([x, y, z, col, s]);
    }
    function beam(width, base, height, depth, bend, black, n) {
      for (let i = 0; i < n; i++) {
        let x = (rng() - 0.5) * width,
          k = (2 * x) / width,
          y = rng(),
          z = rng() - 0.5;
        if (rng() < 0.72) z = rng() < 0.87 ? 0.5 : -0.5;
        else y = rng() < 0.56 ? 1 : 0;
        add(
          x,
          base + y * height + bend * k * k,
          z * depth,
          black ? (y > 0.96 ? 3 : 4) : y > 0.95 ? 2 : y < 0.15 ? 0 : 1,
        );
      }
    }
    for (let side of [-1, 1]) {
      for (let i = 0; i < 5600; i++) {
        let a = TAU * rng(),
          y = 4.95 * rng(),
          r = 0.237 - 0.012 * y;
        add(
          side * (1.82 - y * 0.04) + r * cos(a),
          y,
          r * sin(a),
          y < 0.54 ? 4 : cos(a) > 0.55 ? 2 : cos(a) < -0.2 ? 0 : 1,
        );
      }
      for (let i = 0; i < 950; i++) {
        let a = TAU * rng();
        add(side * 1.62 + 0.34 * cos(a), 4.58 + 0.13 * rng(), 0.34 * sin(a), 3);
      }
      for (let j of [-1, 1])
        for (let i = 0; i < 1100; i++) {
          const a = TAU * rng();
          add(side * 1.8 + 0.127 * cos(a), 1.52 * rng(), j * 0.97 + 0.127 * sin(a), 1);
        }
      for (let i = 0; i < 950; i++)
        add(side * 1.8 + rng() * 0.19 - 0.095, 1.1 + 0.2 * rng(), (rng() - 0.5) * 2.45, 0);
    }
    beam(5.42, 3.53, 0.25, 0.24, 0, false, 3000);
    beam(6.45, 4.73, 0.24, 0.43, 0.34, false, 4600);
    beam(6.63, 4.97, 0.21, 0.6, 0.4, true, 5600);
    for (let i = 0; i < 1400; i++) add((rng() - 0.5) * 0.4, 3.77 + rng() * 0.97, rng() * 0.23, 1);
    for (let i = 0; i < 1400; i++) {
      let x = rng() * 3.13 - 1.565;
      add(x, 3.1 + (0.38 * x * x) / 2.45 + rng() * 0.06, 0.09, 3, 0.72);
    }
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 88; j++) {
        let a = rng();
        add(i * 0.56 + 0.048 * sin(12 * a) + 0.065 * rng(), 3.1 + 0.042 * i * i - 0.39 * a, 0.09, 5, 0.86);
      }
    // Water line and rippled reflections in the plane y=0.
    const count = cloud.length;
    for (let i = 0; i < count; i += 3) {
      let [x, y, z, k] = cloud[i];
      add(x + (rng() - 0.5) * (0.15 + 0.22 * y), -y, z, k < 3 ? 6 : 7, 0.92);
    }
    for (let i = 0; i < 14000; i++) {
      let x = rng() * 21 - 10.5;
      add(x, 0.024 * sin(x * 12), rng() * 15 - 9, rng() < 0.85 ? 7 : 5, 0.52);
    }
    for (let i = 0; i < 26000; i++) {
      let x = (rng() - 0.5) * 27,
        z = -5 - rng() * 5,
        Y =
          1.38 +
          0.55 * sin(x * 1.2 + z * 0.18) +
          0.32 * sin(x * 2.1) +
          0.7 * cos(z * 0.47 + x * 0.41) +
          rng() * 0.15;
      add(x, rng() * Y, z, 8, 0.72);
    }
    return cloud;
  }
  let cloud;
  function shrine(c, w, h, angle = -0.39, density = 1, size = 1, cover = false) {
    cloud ||= scatter();
    const W = cover ? h : Math.min(h, w * 0.98),
      X = cover ? w * 0.67 : w * 0.5,
      Y = h * 0.5;
    const g = c.createLinearGradient(0, 0, 0, h);
    for (let [p, col] of [
      [0, "#050411"],
      [0.38, "#240f34"],
      [0.58, "#753041"],
      [0.685, "#230e2a"],
      [1, "#060714"],
    ])
      g.addColorStop(p, col);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const rng = randomStream(200);
    c.save();
    c.translate(X, Y);
    const mx = W * 0.118,
      my = -W * 0.135;
    const glow = c.createRadialGradient(mx, my, 0, mx, my, W * 0.45);
    glow.addColorStop(0, "#ffb170e0");
    glow.addColorStop(0.53, "#ff512b60");
    glow.addColorStop(1, "#fa382400");
    c.fillStyle = glow;
    c.fillRect(-w, -h, w * 2, h * 2);
    c.beginPath();
    c.arc(mx, my, W * 0.162, 0, TAU);
    c.fillStyle = "#ffe3ae";
    c.fill();
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = i % 3 ? "#ffc89966" : "#e58cff88";
      c.fillRect((rng() - 0.66) * w * 1.45, (rng() - 0.58) * h, 1.2, 1.2);
    }
    const palette = [
      "#ff2b10a6",
      "#ff6922d9",
      "#ffce62",
      "#ffd68b",
      "#140e21ee",
      "#ffe2c0bb",
      "#ff532580",
      "#b648bb85",
      "#251439b0",
    ];
    const buckets = palette.map(() => []),
      a = cos(angle),
      b = sin(angle);
    let ix = 0;
    for (const point of cloud) {
      let [x, y, z, k, s] = point;
      if ((++ix * 0.61803398875) % 1 > density) continue;
      const u = x * a + z * b,
        d = z * a - x * b,
        m = 1 / (1 - d * 0.056);
      const xx = W * 0.115 * u * m,
        yy = W * (0.245 - y * 0.115) * m;
      if (xx + X < -3 || xx + X > w + 3 || yy + Y > h + 3) continue;
      buckets[k].push(xx, yy, s * m);
    }
    for (let k of [8, 7, 6, 4, 0, 1, 2, 3, 5]) {
      c.fillStyle = palette[k];
      const dots = buckets[k];
      for (let i = 0; i < dots.length; i += 3) {
        const t = dots[i + 2] * W * 0.0038 * size;
        c.fillRect(dots[i], dots[i + 1], t * (k == 6 ? 3 : 1), t);
      }
    }
    c.restore();
  }
  return { linework, shrine, randomStream };
})();
