window.feature = ({ $, pick, num, setVal, say, drag }) => {
  const pi = Math.PI,
    field = $("#angle");
  function rad(w, h) {
    return Math.min(w * 0.4, h * 0.5);
  }
  drag((x, y, d, b, w, h) => {
    let a = Math.atan2(Math.max(0.01, (0.7 - y) * h), (x - 0.5) * w);
    field.value = Math.round((a * 180) / pi);
  });
  return {
    draw(c, w, h) {
      const a = num("angle"),
        r = rad(w, h),
        cx = w / 2,
        cy = h * 0.7,
        t = (a * pi) / 180,
        x = r * Math.cos(t),
        y = -r * Math.sin(t),
        gold = "#fff782",
        alpha = a / 2,
        beta = 90 - alpha;
      setVal("angle", a + "°");
      c.clearRect(0, 0, w, h);
      c.save();
      c.translate(cx, cy);
      for (let i = -20; i < 20; i++) {
        c.fillStyle = "#fff1";
        c.fillRect((i * r) / 10, -cy, 0.8, h);
        c.fillRect(-cx, (i * r) / 10, w, 0.8);
      }
      const path = (pairs, col, l = 2) => {
        c.strokeStyle = col;
        c.lineWidth = l;
        c.beginPath();
        for (let p of pairs) c.lineTo(...p);
        c.stroke();
      };
      c.beginPath();
      c.arc(0, 0, r, pi, pi * 2);
      c.strokeStyle = "#b8c7ff";
      c.lineWidth = 1.5;
      c.stroke();
      path(
        [
          [-r, 0],
          [x, y],
          [r, 0],
          [-r, 0],
        ],
        "white",
        2.2,
      );
      if (pick()) {
        path(
          [
            [0, 0],
            [x, y],
          ],
          gold,
          3,
        );
        for (const a of [0, -t, pi]) {
          const dx = Math.cos(a) * r * 0.46,
            dy = Math.sin(a) * r * 0.46;
          let u = -Math.sin(a) * 7,
            v = Math.cos(a) * 7;
          path(
            [
              [dx - u, dy - v],
              [dx + u, dy + v],
            ],
            gold,
          );
        }
      }
      c.font = "bold 15px Arial";
      c.textAlign = "center";
      for (let [l, u, v] of [
        ["A", -r, 0],
        ["B", r, 0],
        ["P", x, y],
        ["O", 0, 0],
      ]) {
        c.beginPath();
        c.arc(u, v, l === "P" ? 7 : 4, 0, 7);
        c.fillStyle = l === "P" || l === "O" ? gold : "white";
        c.fill();
        c.fillText(l, u, l === "P" ? v - 16 : v + 22);
      }
      if (pick() == 2) {
        for (const [px, from, to, tone] of [
          [-r, -t / 2, 0, "#77e9ff"],
          [r, pi, pi + (pi - t) / 2, "#ff9fd0"],
        ]) {
          c.beginPath();
          c.moveTo(px, 0);
          c.arc(px, 0, 0.24 * r, from, to);
          c.closePath();
          c.fillStyle = tone + "66";
          c.fill();
          c.beginPath();
          c.arc(px, 0, 0.24 * r, from, to);
          c.strokeStyle = tone;
          c.stroke();
        }
        const d = r * 0.104,
          ex = Math.cos(t / 2) * d,
          ey = Math.sin(t / 2) * d;
        path(
          [
            [x - ex, y + ey],
            [x - ex + ey, y + ey + ex],
            [x + ey, y + ex],
          ],
          gold,
          2,
        );
      }
      c.restore();
      say(
        pick() === 2 ? alpha + "° ＋ " + beta + "° ＝ 90°" : "∠APB ＝ 90°",
        [
          "見た目が変わっても ∠APB は直角のまま。中心 O から線を１本引くと、何が分かる？",
          "OA、OP、OB はどれも半径。二等辺三角形が二つできた。底角はそれぞれ " +
            alpha +
            "° と " +
            beta +
            "°。",
          "２組の底角で三角形の内角180°を分け合う。2α＋2β＝180° だから、∠APB＝α＋β＝90°。",
        ][pick()],
      );
    },
  };
};
