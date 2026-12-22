/* shapes.js：6つの場面の「粒の置き場所」を作る。1粒 = unit 人。
   返す配列は [x, y, z, 素材+明るさ/2] × 粒の数。素材 0金 1螺鈿 2朱 3銀 4白金 */
(() => {
  "use strict";
  const { rng, shuffle, glyph } = window.Grain, D = window.DATA, TAU = Math.PI * 2;
  const mat = (m, light = 1) => m + Math.min(.98, light / 2);

  window.buildShapes = function (unit, box, font) {
    const N = Math.round(D.totalPeople / unit), R = rng(20261222), S = [];
    const { w: bw, h: bh } = box, floor = -bh / 2 - .02, seeds = new Float32Array(N * 4);
    const gauss = () => (R() + R() + R() + R() - 2) * .87;
    for (let i = 0; i < N * 4; i++) seeds[i] = i % 4 === 3 ? 0 : R();
    const arr = () => { const a = new Float32Array(N * 4); S.push(a); return a; };
    const put = (a, i, x, y, z, m) => { a[i * 4] = x; a[i * 4 + 1] = y; a[i * 4 + 2] = z; a[i * 4 + 3] = m; };
    const labels = [[], [], [], [], [], []];

    /* ---- 場面0：「漏」の字と、しずく ---- */
    {
      const a = arr(), g = glyph("漏", font, 420), [x0, y0, x1, y1] = g.box, gw = x1 - x0, gh = y1 - y0;
      const s = Math.min(bw * .98 / gw, (bh * .93) / gh), base = floor + bh * .115, n = g.pts.length / 2;
      const toX = (px) => (px - (x0 + x1) / 2) * s, toY = (py) => base + (y1 - py) * s;
      const tips = [];
      for (let k = 0; k < n; k++) { const i = g.pts[k * 2], j = g.pts[k * 2 + 1]; if (!g.on(i, j + 1) && !g.on(i, j + 8) && !g.on(i - 2, j + 1) && !g.on(i + 2, j + 1)) tips.push([i, j]); }
      const drops = [];
      for (let t = 0; t < 4000 && drops.length < 9 && tips.length; t++) {
        const c = tips[(R() * tips.length) | 0], low = (c[1] - y0) / gh;
        if (low < .35 || R() > low) continue;
        if (drops.every((d) => Math.abs(d[0] - c[0]) > gw * .075)) drops.push(c);
      }
      box.drips = drops.map((d) => [toX(d[0]), .3 + R() * .7]);
      for (let i = 0; i < N; i++) {
        const r = R();
        if (r < .055 && drops.length) { const d = drops[(R() * drops.length) | 0]; put(a, i, toX(d[0]) + gauss() * .004, toY(d[1]) - .004, gauss() * .01, mat(0, 1.5)); seeds[i * 4 + 3] = .001 + ((Math.floor(R() * 3) / 3 + R() * .10 + d[0] * .137) % 1) * .998; }
        else if (r < .115 && drops.length) { const d = drops[(R() * drops.length) | 0], q = Math.sqrt(-Math.log(1 - R() * .97)) * .055, t = R() * TAU; put(a, i, toX(d[0]) + Math.cos(t) * q * 1.7, floor + R() * .004, Math.sin(t) * q * 1.5, mat(0, .8)); }
        else { const k = (R() * n) | 0; put(a, i, toX(g.pts[k * 2] + R() - .5), toY(g.pts[k * 2 + 1] + R() - .5), gauss() * .05, mat(0, 1)); }
      }
    }

    /* ---- 場面1・2：年ごとの人数（面積＝人数）---- */
    const sum = D.people.reduce((p, c) => p + c, 0), before = D.totalPeople - sum;
    const slot = bw / 12.5, maxH = bh * .9, perH = maxH / Math.max(...D.people);
    const cols = [{ from: "2012", to: "2020", years: 9, people: before }, ...D.years.map((y, i) => ({ from: String(y), years: 1, people: D.people[i] }))];
    let cx = -bw / 2; for (const c of cols) { c.x = cx; c.w = slot * .8 * c.years; c.h = c.people / c.years * perH; cx += c.w + slot * (c.years > 1 ? .4 : .2); }
    const dep = Math.min(.17, slot * 1.1), order = shuffle(N, R), a1 = arr(), a2 = arr();
    const yearOf = new Uint8Array(N); let at = 0;
    cols.forEach((c, ci) => {
      const n = ci === cols.length - 1 ? N - at : Math.round(c.people / unit), bigs = D.big.filter((b) => String(b.year) === c.from);
      let cut = 1; const slabs = bigs.map((b) => { const f = b.people / c.people, o = { b, lo: cut - f, hi: cut }; cut -= f; return o; });
      for (let k = 0; k < n; k++) {
        const i = order[at + k], f = (k + R()) / n, x = c.x + R() * c.w, z = (R() - .5) * dep, y = floor + f * c.h + (f > .985 ? gauss() * .006 : 0);
        yearOf[i] = ci; put(a1, i, x, y, z, mat(0, ci === 0 ? .62 : c.from === "2023" ? 1.25 : 1));
        const j = slabs.findIndex((q) => f >= q.lo && f < q.hi);
        if (j >= 0) put(a2, i, x + (c.from === "2023" ? -.0 : .0), y + .035 * (slabs.length - j), z + .10, mat(1, 1.25)); else put(a2, i, x, y, z, mat(0, .34));
      }
      at += n;
      labels[1].push({ p: [c.x + c.w / 2, floor, dep / 2], cls: "under", html: c.years > 1 ? "2012〜2020年<small>9年分</small>" : box.short ? "’" + c.from.slice(2) : c.from + "年" });
      if (c.from === "2023" || c.from === "2025" || c.years > 1) labels[1].push({ p: [c.x + c.w / 2, floor + c.h, dep / 2], cls: "over", html: c.years > 1 ? `年平均 ${Math.round(before / 9 / 10000).toLocaleString("ja-JP")}万人` : `${Math.floor(c.people / 10000).toLocaleString("ja-JP")}万人` });
      slabs.forEach((q, j) => labels[2].push({ p: [c.from === "2023" ? c.x : c.x + c.w, floor + (q.lo + q.hi) / 2 * c.h + .035 * (slabs.length - j), .1 + dep / 2], cls: c.from === "2023" ? "left" : "right", html: `${q.b.name}<b>${Math.floor(q.b.people / 10000)}万人</b>` }));
      if (ci >= 3) labels[2].push({ p: [c.x + c.w / 2, floor, dep / 2], cls: "under", html: box.short ? "’" + c.from.slice(2) : c.from + "年" });
    });
    box.focus2 = [(cols[3].x + cols[5].x + cols[5].w) / 2, floor + maxH * .60, 0];

    /* ---- 紋：1件の事故を1つの円で表す。原因ごとに模様を変える ---- */
    const crest = (kind, i, n) => {            // 半径1の円の中の点
      for (let t = 0; t < 12; t++) {
        const r = Math.sqrt((i + .5) / n), th = i * 2.399963; let x = r * Math.cos(th), y = r * Math.sin(th);
        if (t) { const q = Math.sqrt(R()), u = R() * TAU; x = q * Math.cos(u); y = q * Math.sin(u); }
        const rr = Math.hypot(x, y), an = Math.atan2(y, x); let ok = true;
        if (rr > .88) ok = true;
        else if (rr > .78) ok = false;
        else if (kind === "access") ok = rr < .20 || (rr > .27 && rr < .5 + .26 * Math.abs(Math.cos(an * 2.5 + .3)));
        else if (kind === "mis") { const s = ((an + rr * 3.4) / TAU * 3 % 1 + 1) % 1; ok = s < .56; }
        else if (kind === "lost") ok = rr > .50 || rr < .2;
        else if (kind === "theft") ok = (Math.abs(x) + Math.abs(y) < .74) && Math.abs(x - y) > .10 && Math.abs(x + y) > .10;
        else if (kind === "other") ok = rr < .42;
        if (ok) return [x, y];
      }
      return [.94, 0];
    };

    /* ---- 場面3：5年分の事故 846件。螺鈿＝不正アクセス ---- */
    const total5 = D.cases.reduce((p, c) => p + c, 0), a3 = arr();
    let best = { c: 0 };
    for (let k = 3; k < 14; k++) { const c = Math.min(bw / (5 * k + 4 * 1.7), bh * .94 / Math.ceil(189 / k)); if (c > best.c) best = { c, k }; }
    const cell = best.c, k3 = best.k, w3 = cell * (5 * k3 + 4 * 1.7), discs = [];
    D.years.forEach((yr, yi) => {
      const X = -w3 / 2 + yi * cell * (k3 + 1.7);
      for (let j = 0; j < D.cases[yi]; j++) discs.push({ yi, x: X + (j % k3 + .5) * cell, y: floor + (Math.floor(j / k3) + .5) * cell, acc: j < D.access[yi] });
      const rows = Math.ceil(D.cases[yi] / k3), accRows = D.access[yi] / k3;
      labels[3].push({ p: [X + k3 * cell / 2, floor, 0], cls: "under", html: yr + "年" });
      labels[3].push({ p: [X + k3 * cell / 2, floor + rows * cell, 0], cls: "over", html: D.cases[yi] + "件" });
      if (yi === 0 || yi === 4) labels[3].push({ p: [X + k3 * cell / 2, floor + accRows * cell * .5, .02], cls: "in", html: `<b>${Math.round(D.access[yi] / D.cases[yi] * 100)}%</b>` });
    });
    { const o = shuffle(N, R), per = N / total5;
      for (let q = 0; q < N; q++) { const d = Math.min(total5 - 1, Math.floor(q / per)), i = o[q], c = discs[d], n = Math.ceil(per), [x, y] = crest(c.acc ? "access" : "plain", q - Math.floor(d * per), n), rr = x * x + y * y;
        put(a3, i, c.x + x * cell * .44, c.y + y * cell * .44, (1 - rr) * cell * .16, c.acc ? mat(1, 1.15) : mat(0, .55)); } }

    /* ---- 場面4：2025年の180件を原因で分ける ---- */
    const a4 = arr(), wide = bw > 1.25, C4 = wide ? 20 : 12, rows4 = Math.ceil(180 / C4), c4 = Math.min(bw / C4, bh * .96 / rows4), d4 = [];
    let idx = 0; D.causes2025.forEach((q) => { for (let j = 0; j < q.n; j++, idx++) d4.push({ q, x: (idx % C4 - (C4 - 1) / 2) * c4, y: (rows4 / 2 - .5 - Math.floor(idx / C4)) * c4 }); });
    box.units = { cells: d4, r: c4 * .5 };
    { const o = shuffle(N, R), per = N / 180;
      for (let q = 0; q < N; q++) { const d = Math.min(179, Math.floor(q / per)), i = o[q], c = d4[d], [x, y] = crest(c.q.key, q - Math.floor(d * per), Math.ceil(per)), rr = x * x + y * y;
        put(a4, i, c.x + x * c4 * .455, c.y + y * c4 * .455, (1 - rr) * c4 * .14 + (R() - .5) * .006, mat(c.q.mat, c.q.key === "access" ? .50 : c.q.key === "other" ? .8 : 1.35)); } }

    /* ---- 場面5：円相。輪は1日、輪の上の66の玉は報告 ---- */
    const a5 = arr(), rad = Math.min(bw, bh) * .435, perDay = Math.round((D.ppc.q1 + D.ppc.q2) / D.ppc.days);
    box.ring = rad; box.perDay = perDay;
    for (let i = 0; i < N; i++) {
      if (R() < .15) { const b = (R() * perDay) | 0, t = Math.PI / 2 - (b + .5) / perDay * TAU, u = Math.acos(2 * R() - 1), v = R() * TAU, q = rad * .0225; put(a5, i, Math.cos(t) * rad * 1.17 + q * Math.sin(u) * Math.cos(v), Math.sin(t) * rad * 1.17 + q * Math.sin(u) * Math.sin(v), q * Math.cos(u) + .03, mat(1, 1.35)); }
      else {
        const f = Math.pow(R(), .86), th = -Math.PI * .62 - f * TAU * .945, thick = rad * (.30 * Math.pow(1 - f, .6) * Math.min(1, .35 + f * 9) + .05) * (.86 + .14 * Math.sin(f * 9));
        let lane, dry; let tries = 0;
        do { lane = R(); dry = Math.sin(lane * 61) * .45 + Math.sin(lane * 149 + 2) * .35 + Math.sin(lane * 23 + f * 4) * .35; } while (dry < -.75 + f * 1.05 && ++tries < 9);
        const r = rad + (lane - .5) * thick + gauss() * .003 + (tries >= 6 ? gauss() * .02 : 0);
        put(a5, i, Math.cos(th) * r, Math.sin(th) * r, gauss() * .018, mat(0, 1.05 - f * .35));
      }
    }
    return { targets: S, seeds, labels, floor, N, unit };
  };
})();
