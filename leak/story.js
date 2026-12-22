/* story.js：スクロールの位置から場面を決めて、粒と文字を動かす */
{
  const D = window.DATA, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t);
  const q = new URLSearchParams(location.search), SHOT = q.has("s");
  const mq = matchMedia("(prefers-reduced-motion: reduce)"); let calm = mq.matches || q.has("calm"); mq.addEventListener?.("change", (e) => { calm = e.matches; });
  const story = $("#story"), stage = $(".stage"), canvas = $("#gl"), says = $$(".say"), bar = $(".bar"), hint = $("#hint"), legend = $("#legend"), tip = $("#tip"), LAST = says.length - 1;
  const fmt = (n) => n.toLocaleString("ja-JP");

  /* 表 */
  $("#t1").innerHTML = D.years.map((y, i) => `<tr><td>${y}</td><td>${D.cases[i]}件</td><td>${D.access[i]}件（${(D.access[i] / D.cases[i] * 100).toFixed(1)}%）</td><td>${D.companies[i]}社</td><td>${fmt(D.people[i])}人</td></tr>`).join("")
    + `<tr><td>2012〜2025年</td><td>${fmt(D.totalCases)}件</td><td></td><td></td><td>2億1,313万人</td></tr>`;
  $("#t2").innerHTML = D.causes2025.map((c) => `<tr><td>${c.label}</td><td>${c.n}件</td><td>${(c.n / 180 * 100).toFixed(1)}%</td></tr>`).join("");
  const SW = { 0: "#b98a45", 1: "#9fe0d8", 2: "#f0452b", 3: "#cdd3da", 4: "#fff0cf" };
  $("#legend").innerHTML = D.causes2025.filter((c) => c.key !== "other").map((c) => `<li><button type="button" data-key="${c.key}"><i style="background:${SW[c.mat]}"></i>${c.label}<b>${c.n}</b></button></li>`).join("");

  /* 場面の位置：止まっている区間と、粒が動く区間をくり返す */
  const HOLD = .60;
  /* 場面ごとの漆の色（朱漆 → 溜塗 → 黒漆） */
  const BASE = [[.150, .032, .022], [.105, .028, .018], [.050, .014, .012], [.075, .018, .014], [.030, .012, .011], [.120, .026, .019]];
  function sceneAt() {
    const r = story.getBoundingClientRect(), max = r.height - innerHeight, p = clamp(-r.top / max) * (LAST + HOLD), k = Math.min(LAST, Math.floor(p)), f = p - k;
    return k >= LAST ? LAST : k + clamp((f - HOLD) / (1 - HOLD));
  }

  const E = window.Grain.make(canvas, { keep: SHOT });
  if (!E) fallback(); else start().catch((e) => { console.error(e); fallback(); });

  function text(s) {
    says.forEach((el, k) => { const o = clamp(1 - Math.abs(s - k) * 3.4); el.style.opacity = o; el.style.visibility = o > .01 ? "visible" : "hidden"; });
    const lo = clamp(1 - Math.abs(s - 4) * 3.4); legend.style.opacity = lo; legend.style.visibility = lo > .01 ? "visible" : "hidden";
    hint.style.opacity = s > .02 ? 0 : 1;
  }
  function fallback() {                                   // WebGL が使えないとき：静止画
    canvas.remove(); const im = new Image(); im.id = "still"; im.alt = ""; stage.prepend(im); let cur = -1;
    const go = () => { const s = sceneAt(), k = Math.round(s); text(s); if (k !== cur) { cur = k; im.src = `stills/${k}.webp`; } bars(); };
    addEventListener("scroll", go, { passive: true }); addEventListener("resize", go); go();
  }
  function bars() { bar.classList.toggle("off", story.getBoundingClientRect().bottom < 60); }

  async function start() {
    const font = '800 1px "Mincho"'; await Promise.race([document.fonts.load(font, "漏").then(() => document.fonts.ready), new Promise((r) => setTimeout(r, 3500))]);
    let box, model, cams, narrow, tags = [], size = 1;
    const coarse = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 700;
    const unit = q.has("unit") ? +q.get("unit") : coarse ? 4000 : 1000;
    $("#unit").textContent = unit === 1000 ? "この金粉の一粒が、千人分です。" : `この金粉の一粒が、${unit / 1000 === 4 ? "四千" : fmt(unit)}人分です。`;

    function layout() {
      const w = canvas.clientWidth, h = canvas.clientHeight, asp = w / h; narrow = w <= 820 || asp <= 1;
      box = narrow ? { w: Math.min(1.7, asp * 2 * .86), h: .98, short: canvas.clientWidth < 620 } : { w: Math.min(2.25, asp * 2 * .60), h: 1.42 };
      model = window.buildShapes(unit, box, '"Mincho", serif'.replace(/^/, "")); E.setShapes(model.targets, model.seeds);
      const X = narrow ? 0 : -(.30 + (asp > 2 ? .06 : 0)), Y = narrow ? .36 : .03, base = { zoom: 1, center: [0, 0, 0], rot: [0, 0], off: [X, Y] };
      cams = [
        { ...base, rot: [.10, .035], zoom: narrow ? 1 : 1.04 },
        { ...base, rot: [.16, .09], zoom: .97 },
        { ...base, rot: [-.20, .06], zoom: narrow ? 1.2 : 1.28, center: [box.focus2[0] - (narrow ? .06 : .10), box.focus2[1], 0] },
        { ...base, rot: [.08, .05], zoom: 1 },
        { ...base, rot: [-.06, .03], zoom: 1, center: [0, 0, 0] },
        { ...base, rot: [.05, .02], zoom: narrow ? .98 : 1.02 },
      ];
      size = (unit === 1000 ? .0030 : .0050) * (narrow ? .85 : 1);
      const host = $("#labels"); host.replaceChildren(); tags = [];
      model.labels[5].push({ p: [0, 0, 0], cls: "center", html: `1日に<b>${box.perDay}</b>件` });
      model.labels.forEach((L, k) => L.forEach((l) => { const el = document.createElement("span"); el.className = l.cls; el.innerHTML = l.html; host.append(el); tags.push({ el, k, ...l }); }));
    }
    let scale = Math.min(devicePixelRatio || 1, coarse ? 1.6 : 1.75); if (SHOT) scale = +(q.get("dpr") || 1);
    E.resize(scale); layout();
    let lw = innerWidth, lh = innerHeight, rt;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { E.resize(scale); if (Math.abs(innerWidth - lw) > 30 || Math.abs(innerHeight - lh) > 160) { lw = innerWidth; lh = innerHeight; layout(); } wake(); }, 160); });

    const ptr = { x: 0, y: 0, nx: 0, ny: 0, v: 0 }, wave = [0, 0, 9, 0]; let last = null, lift = null;
    const world = (e) => { const r = canvas.getBoundingClientRect(), a = r.width / r.height, c = cam; const nx = (e.clientX - r.left) / r.width * 2 - 1, ny = 1 - (e.clientY - r.top) / r.height * 2; return [nx, ny, (nx - c.off[0]) * a / c.zoom + c.center[0], (ny - c.off[1]) / c.zoom + c.center[1]]; };
    let cam = cams[0], s = SHOT ? +q.get("s") : sceneAt(), t0 = performance.now(), prev = t0, time = SHOT ? 7.3 : 0, intro = SHOT || calm || s > .02 ? 1 : 0, raf = 0, slow = 0, seen = true;
    stage.addEventListener("pointermove", (e) => {
      const [nx, ny, x, y] = world(e); if (last) ptr.v = clamp(ptr.v + Math.hypot(x - last[0], y - last[1]) * 5, 0, 1); last = [x, y]; ptr.x = x; ptr.y = y; ptr.nx = nx; ptr.ny = ny; hover(e, x, y); wake();
    }, { passive: true });
    stage.addEventListener("pointerdown", (e) => { if (e.target.closest("a,button") || calm) return; const [, , x, y] = world(e); wave[0] = x; wave[1] = y; wave[2] = 0; wave[3] = 1; });
    stage.addEventListener("pointerleave", () => { last = null; tip.hidden = true; });

    function hover(e, x, y) {                              // 場面4：紋に触れると原因が出る
      tip.hidden = true; if (Math.abs(s - 4) > .12) return; const u = box.units; let hit = null;
      for (const c of u.cells) if (Math.hypot(c.x - x, c.y - y) < u.r) { hit = c.q; break; }
      if (hit) show(hit, e.clientX, e.clientY);
    }
    function show(c, x, y) { tip.innerHTML = `<b>${c.label}</b>${c.n}件（${(c.n / 180 * 100).toFixed(1)}%）`; tip.hidden = false; const r = stage.getBoundingClientRect(); tip.style.transform = `translate(${clamp(x - r.left + 16, 8, r.width - tip.offsetWidth - 8)}px,${clamp(y - r.top - tip.offsetHeight - 14, 8, r.height)}px)`; }
    /* 凡例を選ぶと、その原因の紋だけを明るくする */
    const base4 = () => model.targets[4];
    $$("#legend button").forEach((b) => b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true"; $$("#legend button").forEach((o) => o.setAttribute("aria-pressed", o === b && on));
      lift = on ? D.causes2025.find((c) => c.key === b.dataset.key).mat : null;
      const src = base4(), out = new Float32Array(src); if (lift !== null) for (let i = 3; i < out.length; i += 4) { const m = Math.floor(out[i]); out[i] = m + (m === lift ? .72 : .10); }
      const all = model.targets.slice(); all[4] = out; E.setShapes(all, model.seeds); wake();
    }));

    const mixCam = (a, b, t) => ({ zoom: lerp(a.zoom, b.zoom, t), center: a.center.map((v, i) => lerp(v, b.center[i], t)), rot: a.rot.map((v, i) => lerp(v, b.rot[i], t)), off: a.off.map((v, i) => lerp(v, b.off[i], t)) });
    const ripples = new Float32Array(16);

    function frame(now) {
      raf = 0; const dt = Math.min(.05, (now - prev) / 1000); prev = now; if (!SHOT) time += dt;
      const goal = SHOT ? +q.get("s") : sceneAt(); s = SHOT ? goal : calm ? Math.round(goal) : Math.abs(goal - s) > 1.5 ? goal : lerp(s, goal, 1 - Math.exp(-dt * 6));
      if (intro < 1) intro = Math.min(1, intro + dt / 2.8);
      const a = Math.min(LAST, Math.floor(s + 1e-4)), b = Math.min(LAST, a + 1), m = clamp(s - a), e = smooth(m);
      cam = mixCam(cams[a], cams[b], e);
      const sway = calm ? 0 : 1; cam.rot = [cam.rot[0] + (ptr.nx * .10 + Math.sin(time * .21) * .03) * sway, cam.rot[1] + (-ptr.ny * .035) * sway];
      ptr.v *= Math.exp(-dt * 2.6); wave[2] += dt * 1.5; wave[3] *= Math.exp(-dt * 1.6);
      const w0 = a === 0 ? 1 - m : 0;
      for (let i = 0; i < 4; i++) {                         // しずくの波紋
        const d = box.drips?.[i * 2 % (box.drips.length || 1)]; if (!d || calm) { ripples[i * 4 + 3] = 0; continue; }
        const f = (time * .24 + i * .27) % 1, asp = canvas.clientWidth / canvas.clientHeight;
        ripples[i * 4] = (d[0] - cam.center[0]) * cam.zoom + cam.off[0] * asp; ripples[i * 4 + 1] = (model.floor - cam.center[1]) * cam.zoom + cam.off[1] - .03; ripples[i * 4 + 2] = f * .5; ripples[i * 4 + 3] = w0 * (1 - f) * (1 - f) * intro;
      }
      const fl = [1, 1, 1, 1, 0, 0], refl = lerp(fl[a], fl[b], e), base = BASE[a].map((v, i) => lerp(v, BASE[b][i], e));
      const st = { a: intro < 1 ? 5 : a, b: intro < 1 ? 0 : b, mix: intro < 1 ? .30 + .70 * smooth(intro) : m, time, zoom: cam.zoom, center: cam.center, rot: cam.rot, off: cam.off, floor: model.floor - (1 - refl) * .9, size, drip: intro < 1 ? 0 : w0, calm: calm ? 1 : 0,
        ptr: [ptr.x, ptr.y, calm ? 0 : ptr.v, 0], wave, light: [cam.off[0] * .9 + ptr.nx * .12, .30 + ptr.ny * .1], rip: ripples, base, glow: .95, reflect: refl > .02 };
      E.draw(st);
      text(intro < 1 ? 0 : s); if (intro < 1) says[0].style.opacity = smooth(clamp(intro * 2.4 - 1.2));
      for (const t of tags) {
        const o = clamp(1 - Math.abs(s - t.k) * 6); if (o <= 0) { if (t.on) { t.el.style.opacity = 0; t.on = false; } continue; }
        const [x, y] = E.project(t.p, st), W = t.w || (t.w = t.el.offsetWidth), H = t.h || (t.h = t.el.offsetHeight);
        const dx = t.cls === "left" ? -W - 18 : t.cls === "right" ? 18 : -W / 2, dy = t.cls === "under" ? 10 : t.cls === "over" ? -H - 14 : -H / 2;
        t.el.style.transform = `translate(${(x + dx).toFixed(1)}px,${(y + dy).toFixed(1)}px)`; t.el.style.opacity = o; t.on = true;
      }
      bars();
      if (!SHOT) {                                          // 重い環境では解像度だけを下げる（粒の数は変えない）
        slow = lerp(slow, dt, .05); if (slow > .036 && scale > .8 && time > 4) { scale = Math.max(.8, scale * .82); slow = .016; E.resize(scale); }
      }
      if (SHOT) document.body.dataset.ready = "1"; else wake();
    }
    function wake() { if (!raf && seen && !document.hidden) { raf = requestAnimationFrame(frame); } }
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; prev = performance.now(); if (!seen) bars(); wake(); }).observe(stage);
    document.addEventListener("visibilitychange", () => { prev = performance.now(); wake(); }); addEventListener("scroll", () => { bars(); wake(); }, { passive: true });
    if (SHOT) window.__draw = (v, t) => { q.set("s", v); if (t != null) time = t; frame(performance.now()); };
    wake();
  }
}
