"use strict";
(() => {
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const clamp = (v) => Math.max(0, Math.min(v, 1));
  const root = document.documentElement;
  const press = (el, active) => el.setAttribute("aria-pressed", String(active));
  const dialog = $("dialog");
  $(".menu").setAttribute("aria-haspopup", "dialog");
  $(".menu").addEventListener("click", (e) => {
    if (!dialog.showModal) return;
    e.preventDefault();
    dialog.showModal();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog || e.target.closest("a")) dialog.close();
  });
  function choices(buttons, panels, callback, initial) {
    const list = all(buttons),
      content = all(panels);
    function select(index) {
      list.forEach((el, i) => press(el, i === index));
      content.forEach((el, i) => (el.hidden = i !== index));
      callback(index, content[index]);
    }
    list.forEach((el, i) => (el.onclick = () => select(i)));
    select(initial);
  }
  if ($(".mail")) {
    choices(
      ".answers button",
      ".feedback>div",
      (n, panel) => {
        all("mark").forEach((mark, i) => mark.classList.toggle("lit", i === n));
        if (panel && panel.getBoundingClientRect().bottom > innerHeight)
          panel.scrollIntoView({ block: "nearest" });
      },
      -1,
    );
  }
  if ($(".desk")) {
    const boxes = all(".desk>div:first-child input"),
      promo = $("#promo");
    function renderForm() {
      const count = boxes.filter((b) => b.checked).length,
        ok = boxes[1].checked;
      const extra = boxes.filter((b, i) => i !== 1 && b.checked).map((b) => b.nextElementSibling.textContent);
      promo.disabled = !ok;
      if (!ok) promo.checked = false;
      $(".receipt").classList.toggle("off", !ok);
      $(".receipt").classList.toggle("on", promo.checked);
      $("#count").textContent = count + " 項目 ／ " + (ok ? (promo.checked ? 2 : 1) + " 目的" : "送信不可");
      const result = !ok
        ? "送信できません。メールアドレスを戻してください。"
        : count === 1
          ? "最小の１項目で届きます。"
          : "送信できます。あと" + (count - 1) + "項目減らせます。";
      $(".summary").textContent =
        count +
        "項目　" +
        (!ok
          ? "メールがなく送信不可"
          : count === 1
            ? "送信可・最小限です"
            : "送信可・あと" + (count - 1) + "項目減らせます");
      $("#diagnosis").innerHTML =
        "<b>" +
        result +
        "</b><p>" +
        (extra.length ? extra.join("・") + "は今回の送信には使いません。" : "") +
        (!ok
          ? ""
          : promo.checked
            ? "次回の案内にも同じ宛先を使う設定です。入力欄は増えません。"
            : "メールは今回の視聴リンクの送付用です。") +
        "</p>";
    }
    $(".desk").onchange = renderForm;
    $("#reset").onclick = () => {
      boxes.forEach((b) => (b.checked = true));
      promo.checked = false;
      renderForm();
    };
    renderForm();
  }
  if ($("#time")) {
    const range = $("#time"),
      ticks = all(".ticks button");
    const renderLog = () => {
      const i = Number(range.value);
      ticks.forEach((button, k) => press(button, k === i));
      $("#now").textContent = ticks[i].textContent;
      range.setAttribute("aria-valuetext", ticks[i].textContent);
      all(".events article").forEach((el, k) => (el.hidden = i !== k));
    };
    ticks.forEach(
      (button, i) =>
        (button.onclick = () => {
          range.value = i;
          renderLog();
        }),
    );
    range.oninput = renderLog;
    function fitLog() {
      const top = range.getBoundingClientRect().top;
      const bottom = $(".events").getBoundingClientRect().bottom;
      if (bottom > innerHeight && top > 96 && innerWidth <= 760)
        window.scrollBy(0, Math.min(top - 96, bottom - innerHeight + 16));
    }
    range.addEventListener("change", fitLog);
    $(".ticks").addEventListener("click", fitLog);
    renderLog();
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if ($(".switch")) {
    choices(
      ".switch button",
      ".graph",
      (i, graph) => {
        if (!reduced.matches && graph.animate)
          graph.querySelectorAll(".track i").forEach((bar) =>
            bar.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], {
              duration: 260,
              easing: "ease-out",
            }),
          );
      },
      0,
    );
  }
  root.classList.add("js");

  // Derive every frame from current geometry so reverse scrolling and history restores agree.
  const opening = $(".opening"),
    lead = $(".lead"),
    layers = all(".layer"),
    rows = all(".rows a");
  const paper = $(".paperchart"),
    notes = all(".notes>div"),
    pairs = all(".pair");
  const folds = all(".blinds i"),
    detail = $(".detail"),
    header = $("header");
  let frame = 0;
  function paint() {
    frame = 0;
    const h = innerHeight;
    const mobile = matchMedia("(max-width:760px)").matches;
    const animate = root.classList.contains("motion");
    header.classList.toggle("past", scrollY > 48);
    header.style.setProperty("--done", clamp(scrollY / (root.scrollHeight - h || 1)));
    if (lead) {
      lead.style.setProperty("--p", animate ? clamp(scrollY / h) : 0);
      rows.forEach((row, i) => {
        if (!i) return;
        const b = row.getBoundingClientRect();
        const pos = (h * (mobile ? 0.61 : 0.48) - b.top) / Math.min(b.height * 0.45, h * 0.24);
        layers[i].style.clipPath =
          "inset(0 " + 100 * (1 - (animate ? clamp(pos) : Number(pos > 0.5))) + "% 0 0)";
      });
    }
    if (opening) {
      const box = opening.getBoundingClientRect();
      const p = animate ? clamp(-box.top / Math.max(1, box.height - $(".stage").offsetHeight)) : 0;
      opening.style.setProperty("--p", p);
      opening.classList.toggle("exited", p >= 0.405);
      opening.style.setProperty("--rise", clamp(p * 2.35));
      opening.style.setProperty("--in", clamp((p - 0.29) * 2.3));
      folds.forEach((fold, i) => fold.style.setProperty("--fold", clamp(2 * p - i * 0.18)));
      const rect = detail.getBoundingClientRect();
      detail.style.setProperty("--pan", animate ? 2 * clamp((h - rect.top) / (h + rect.height)) - 1 : 0);
    }
    if (opening) {
      const height = $(".intro").offsetHeight;
      opening.style.setProperty("--floor", height + "px");
    }

    if (paper) {
      const edge = paper.getBoundingClientRect().bottom;
      pairs.forEach((pair, i) => {
        const rect = notes[i].getBoundingClientRect();
        const threshold = i === 0 ? 0.02 : 0.2;
        const fraction = animate
          ? clamp(((h - rect.top) / Math.max(1, mobile ? h - edge : h) - threshold) * 4)
          : 1;
        pair.style.setProperty("--bar", fraction);
        pair.style.visibility = fraction === 0 ? "hidden" : "visible";
      });
    }
  }
  function queue() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function setup() {
    root.classList.toggle("motion", !reduced.matches && innerHeight >= (innerWidth <= 760 ? 580 : 660));
    queue();
  }
  addEventListener("scroll", queue, { passive: true });
  addEventListener("pageshow", queue);
  addEventListener("resize", setup);
  reduced.addEventListener("change", setup);
  document.fonts.ready.then(queue);
  setup();
})();
