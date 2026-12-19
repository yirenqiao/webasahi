window.feature = ({ $, num, pick, setVal, say, render }) => {
  const rad = Math.PI / 180,
    { sin, cos, asin, sqrt } = Math,
    rand = plates.randomStream(17);
  const cities = [
    [139.69, 35.69, "東京"],
    [135.5, 34.69, "大阪"],
    [130.56, 31.6, "鹿児島"],
  ];
  const paths = Array.from({ length: 50 }, () => {
    const shift = (rand() - 0.5) * 22,
      pace = rand() * 0.44 - 0.22,
      phase = rand() * 6;
    return Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      return [
        135 - 14 * t + 20 * t * t + shift * t ** 1.25 + sin(t * 6 + phase) * t,
        17 + 23 * t * (1 + pace) + sin(phase + t * 8) * t,
      ];
    });
  });
  const avg = paths[0].map((v, j) => [0, 1].map((k) => paths.reduce((s, p) => s + p[j][k], 0) / 50));
  function near([x, y], [a, b]) {
    return (
      12742 *
        asin(
          sqrt(sin(((b - y) * rad) / 2) ** 2 + cos(y * rad) * cos(b * rad) * sin(((a - x) * rad) / 2) ** 2),
        ) <=
      200
    );
  }
  let base, timer;
  const btn = $("#forecast"),
    hour = $("#hours");
  function halt() {
    clearInterval(timer);
    timer = 0;
    btn.textContent = "▶　０時間から再生";
  }
  btn.onclick = () => {
    if (timer) {
      halt();
      return;
    }
    hour.value = 0;
    render();
    btn.textContent = "Ⅱ　停止する";
    timer = setInterval(() => {
      hour.stepUp();
      render();
      if (num("hours") >= 120) halt();
    }, 160);
  };
  addEventListener("pagehide", halt);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) halt();
  });

  return {
    change: halt,
    draw(c, w, h) {
      const city = cities[pick()],
        i = num("hours") / 3;
      const s = Math.min(w / 29, h / 34),
        X = (a) => w * 0.5 + (a - 136) * s * cos(32 * rad),
        Y = (b) => h * 0.478 - (b - 30.5) * s;
      if (!base || base.width !== c.canvas.width || base.height !== c.canvas.height) {
        base = document.createElement("canvas");
        base.width = c.canvas.width;
        base.height = c.canvas.height;
        const b = base.getContext("2d");
        b.setTransform(c.getTransform());
        b.fillStyle = "#061629";
        b.fillRect(0, 0, w, h);
        b.fillStyle = "#193b55";
        b.strokeStyle = "#537b96";
        b.lineWidth = 1;
        for (let poly of coast) {
          b.beginPath();
          for (let [x, y] of poly) b.lineTo(X(x), Y(y));
          b.closePath();
          b.fill();
          b.stroke();
        }
        b.strokeStyle = "#aceaff26";
        b.beginPath();
        for (let x = 110; x < 166; x += 5) {
          b.moveTo(X(x), 0);
          b.lineTo(X(x), h);
        }
        for (let y = 10; y < 51; y += 5) {
          b.moveTo(0, Y(y));
          b.lineTo(w, Y(y));
        }
        b.stroke();
      }
      c.drawImage(base, 0, 0, w, h);
      const trace = (p, col, l) => {
        c.strokeStyle = col;
        c.fillStyle = col;
        c.lineWidth = l;
        c.beginPath();
        for (let k = 0; k <= i; k++) c.lineTo(X(p[k][0]), Y(p[k][1]));
        c.stroke();
        c.beginPath();
        c.arc(X(p[i][0]), Y(p[i][1]), l + 1, 0, 7);
        c.fill();
      };
      let hits = paths.filter((p) => p.slice(0, i + 1).some((pt) => near(pt, city)));
      paths.filter((p) => !hits.includes(p)).forEach((p) => trace(p, "#70dfff85", 1.15));
      hits.forEach((p) => trace(p, "#ffbb56ee", 2));
      if ($("#mean").checked) {
        c.setLineDash([5, 4]);
        trace(avg, "white", 3);
        c.setLineDash([]);
      }
      c.beginPath();
      c.ellipse(
        X(city[0]),
        Y(city[1]),
        (((s * 200) / 111.2) * cos(32 * rad)) / cos(city[1] * rad),
        (s * 200) / 111.2,
        0,
        0,
        7,
      );
      c.fillStyle = "#ffca6738";
      c.fill();
      c.strokeStyle = "#ffd493";
      c.lineWidth = 1.6;
      c.stroke();
      c.font = "bold 13px sans-serif";
      c.textAlign = "center";
      for (let [x, y, label] of cities) {
        c.fillStyle = "#061629";
        c.fillRect(X(x) - 22, Y(y) - 30, 44, 19);
        c.fillStyle = city[2] === label ? "#ffcb76" : "#f7faff";
        c.fillText(label, X(x), Y(y) - 15);
        c.beginPath();
        c.arc(X(x), Y(y), 3.5, 0, 7);
        c.fill();
      }
      c.textAlign = "left";
      c.fillStyle = "#fff";
      c.font = "12px sans-serif";
      c.fillText("架空の進路　／　防災利用不可", 12, 22);
      setVal("hours", i * 3 + " 時間");
      say(
        city[2] + "　" + hits.length + " / 50 本",
        i * 3 +
          "時間後までに、" +
          city[2] +
          "の中心から200 km以内に入った経路は" +
          hits.length +
          "本。該当する線を橙色で太く示す。" +
          ($("#mean").checked ? "白い破線は平均。" : ""),
      );
    },
  };
};
