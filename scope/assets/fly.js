window.feature = ({ $, num, pick, setVal, say, drag }) => {
  const rand = plates.randomStream(128),
    points = [],
    { sin, cos } = Math;
  for (let i = 0; i < 1350; i++) {
    let g = (i % 3) - 1,
      a = rand() * 6.283,
      b = 2 * rand() - 1,
      r = Math.cbrt(rand()),
      v = Math.sqrt(1 - b * b) * r;
    points.push({
      x: g * 0.61 + cos(a) * v * (g ? 0.34 : 0.43),
      y: b * r * (g ? 0.39 : 0.56) - 0.08 * g * g,
      z: sin(a) * v * 0.37,
      to: [],
    });
  }
  const dist = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
  for (let i = 0; i < points.length; i++) {
    let pt = points[i],
      near = [];
    for (let j = 0; j < 92; j++) {
      const n = Math.floor(rand() * points.length);
      if (n !== i) near.push(n);
    }
    near.sort((a, b) => dist(pt, points[a]) - dist(pt, points[b]));
    pt.to = [...new Set(near.slice(0, 3))];
    if (rand() > 0.72) pt.to.push(near[15]);
  }
  const origin = [0, 1, 2].map((k) =>
    points.reduce(
      (best, p, i) =>
        dist(p, { x: (k - 1) * 0.71, y: 0, z: 0 }) < dist(points[best], { x: (k - 1) * 0.71, y: 0, z: 0 })
          ? i
          : best,
      0,
    ),
  );
  let rot;
  drag((x, y, d, first) => {
    if (first) rot = num("spin");
    $("#spin").value = rot + d * 160;
  });
  return {
    draw(c, w, h) {
      const t = (num("spin") * Math.PI) / 180,
        level = num("hops"),
        src = origin[pick()];
      const seen = new Map([[src, 0]]);
      for (let [n, j] of seen)
        if (j < level) for (let b of points[n].to) if (!seen.has(b)) seen.set(b, j + 1);
      const pos = points.map((p) => {
        const z = p.z * cos(t) - p.x * sin(t),
          scale = Math.min(w * 0.456, h * 0.665) / (1 - z * 0.23);
        return [w * 0.5 + (p.x * cos(t) + p.z * sin(t)) * scale, h * 0.49 + p.y * scale, z];
      });
      c.clearRect(0, 0, w, h);
      for (let state of [false, true]) {
        c.beginPath();
        points.forEach((p, i) => {
          if ((seen.has(i) && seen.get(i) < level) !== state) return;
          for (let to of p.to) {
            c.moveTo(...pos[i].slice(0, 2));
            c.lineTo(...pos[to].slice(0, 2));
          }
        });
        c.lineWidth = state ? 1.25 : 0.55;
        c.strokeStyle = state ? "#ff895eae" : "#f6929635";
        c.stroke();
        pos.forEach(([x, y, z], i) => {
          if (seen.has(i) !== state) return;
          c.fillStyle = state ? (i === src ? "white" : "#ffc176") : "#d794a3ad";
          c.beginPath();
          c.arc(x, y, state ? 2.6 : 1.15 + 0.58 * z, 0, 7);
          c.fill();
        });
      }
      let [x, y] = pos[src];
      c.beginPath();
      c.arc(x, y, 7, 0, 7);
      c.fillStyle = "white";
      c.shadowColor = "#ff7a5c";
      c.shadowBlur = 15;
      c.fill();
      c.shadowBlur = 0;
      setVal("spin", num("spin") + "°");
      setVal("hops", level + " 段");
      say(
        "到達　" + seen.size.toLocaleString("ja-JP") + " / 1,350 点",
        level +
          "段以内で、出発点を含む" +
          seen.size +
          "点に到達。各点は最初の１回だけ数える。視点を変えても接続は同じだ。",
      );
    },
  };
};
