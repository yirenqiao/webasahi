window.feature = ({ $, pick, num, setVal, say, render, reduce }) => {
  let audio,
    voice = [],
    start = -1,
    hits = [],
    raf = 0;
  const play = $("#play");
  let session = 0;
  function stop() {
    session++;
    voice.forEach((v) => {
      try {
        v.stop();
      } catch {}
    });
    delete play.dataset.wait;
    voice = [];
    cancelAnimationFrame(raf);
    start = -1;
    play.textContent = "▶　再生する";
  }
  play.onclick = async () => {
    if (start >= 0 || play.dataset.wait) {
      stop();
      render();
      return;
    }
    const token = ++session;
    play.dataset.wait = "true";
    play.textContent = "音声を準備中…";
    try {
      audio ||= new AudioContext();
      await Promise.race([
        audio.resume(),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Audio unavailable")), 2500)),
      ]);
      if (token !== session) return;
      delete play.dataset.wait;
      start = audio.currentTime + 0.075;
      for (const t of hits) {
        const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.045), audio.sampleRate),
          ch = buffer.getChannelData(0);
        for (let i = 0; i < ch.length; i++) {
          let x = i / audio.sampleRate;
          ch[i] =
            Math.exp(-x * 210) *
            (0.23 * Math.sin(4500 * x) + 0.22 * Math.sin(11000 * x) + 0.19 * (Math.random() - 0.5));
        }
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.connect(audio.destination);
        source.start(start + t);
        voice.push(source);
      }
      play.textContent = "■　停止する";
      function tick() {
        if (audio.currentTime - start > hits.at(-1) + 0.22) stop();
        else raf = requestAnimationFrame(tick);
        render();
      }
      tick();
    } catch {
      if (token !== session) return;
      stop();
      play.textContent = "音声を再生できません";
    }
  };
  window.addEventListener("pagehide", stop);
  const tap = $("#tap");
  let taps = [];
  tap.onclick = () => {
    if (taps.length === 5) taps = [];
    taps.push(performance.now());
    change();
    render();
  };
  function change() {
    stop();
    const duration = num("tempo") / 100;
    tap.hidden = pick() !== 2;
    if (tap.hidden) taps = [];
    play.disabled = pick() === 2 && taps.length < 5;
    tap.textContent = taps.length === 5 ? "新しいリズムを打つ" : "ここを５回タップ　" + taps.length + " / 5";
    setVal("tempo", duration.toFixed(2) + " 秒");
    if (play.disabled) {
      hits = [];
      say(
        taps.length + " / 5 回",
        "あと" + (5 - taps.length) + "回。音声は録音しません。タップの間隔だけを使います。",
      );
      return;
    }
    const pattern =
      pick() === 2
        ? taps.map((v) => (v - taps[0]) / Math.max(1, taps[4] - taps[0]))
        : pick()
          ? [0, 0.2, 0.4, 0.6, 1]
          : [0, 0.25, 0.5, 0.75, 1];
    hits = pattern.map((v) => v * duration);
    if ($("#extra").checked) hits.push(duration + 0.18);
    setVal("tempo", duration.toFixed(2) + " 秒");
    say(
      hits.length + " 音　／　全長 " + hits.at(-1).toFixed(2) + " 秒",
      "最初の５音の間隔は " +
        hits
          .slice(1, 5)
          .map((n, i) => Math.round((n - hits[i]) * 1000))
          .join("、") +
        " ミリ秒。" +
        (hits.length === 6 ? "さらに180ミリ秒後に１音を追加した。" : "この間隔の比がリズムをつくる。"),
    );
  }
  return {
    change,
    draw(c, w, h) {
      c.clearRect(0, 0, w, h);
      const p = (x) => w * (0.072 + x * 0.427),
        y = h * 0.43;
      c.font = "12px monospace";
      c.fillStyle = "#aceffa";
      c.textAlign = "center";
      for (let i = 0; i <= 10; i++) {
        let x = p(i * 0.2);
        c.fillRect(x, 0.14 * h, 0.5, 0.52 * h);
        if (!(i % 2)) c.fillText((i * 0.2).toFixed(1), x, h * 0.73);
      }
      c.textAlign = "right";
      c.fillText("秒", w - 10, h * 0.11);
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.strokeStyle = "#78ffff8c";
      c.stroke();
      let now = start < 0 ? -1 : audio.currentTime - start;
      hits.forEach((t, j) => {
        const x = p(t),
          on = now >= t && start >= 0;
        c.strokeStyle = c.fillStyle = on ? "#fff" : j === 5 ? "#ffbc79" : "#63e9f5";
        c.shadowColor = c.fillStyle;
        c.shadowBlur = on ? 14 : 6;
        c.beginPath();
        for (let i = -25; i < 60; i++) {
          let a = i / 60;
          c.lineTo(x + a * w * 0.045, y + h * 0.275 * Math.sin(i * 1.45) * Math.exp(-Math.abs(a) * 5));
        }
        c.stroke();
        c.shadowBlur = 0;
        c.textAlign = "center";
        if (j === 0 || p(t) - p(hits[j - 1]) > 12) c.fillText(String(j + 1), x, h * 0.107);
      });
      if (now >= 0 && !reduce.matches) {
        c.fillStyle = "#fff";
        c.fillRect(p(now), h * 0.13, 2, h * 0.53);
      }
    },
  };
};
