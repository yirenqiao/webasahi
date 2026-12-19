// A separable discrete Fourier transform of a 128 x 128 synthetic brightness map.
window.feature = ({ $, num, pick, setVal, say, drag }) => {
  const N = 128,
    M = N * N,
    S = Math.sin,
    C = Math.cos;
  const lut = (fn) =>
    Float64Array.from({ length: M }, (_, i) => fn((2 * Math.PI * Math.floor(i / N) * (i % N)) / N));
  const sin = lut(S),
    cos = lut(C);
  function dft(a, b, sign) {
    for (let pass = 0; pass < 2; pass++) {
      const re = new Float64Array(M),
        im = new Float64Array(M);
      for (let row = 0; row < N; row++)
        for (let k = 0; k < N; k++) {
          let x = 0,
            y = 0;
          for (let i = 0; i < N; i++) {
            const u = a[row * N + i],
              v = b[row * N + i],
              c = cos[k * N + i],
              s = sin[k * N + i] * sign;
            x += u * c - v * s;
            y += v * c + u * s;
          }
          re[k * N + row] = x / N;
          im[k * N + row] = y / N;
        }
      a = re;
      b = im;
    }
    return [a, b];
  }
  const source = Float64Array.from({ length: M }, (_, i) => {
    let x = (i % N) - 64,
      y = Math.floor(i / N) - 64,
      a = Math.atan2(y, x),
      r = Math.hypot(x, y);
    return (
      Math.exp(-(((r - 33 + 1.35 * C(a * 4)) / (3.5 + 1.1 * S(a))) ** 2)) *
      (0.63 + 0.3 * S(a) + 0.07 * S(11 * a))
    );
  });
  const [re, im] = dft(source, new Float64Array(M), -1);
  const off = document.createElement("canvas");
  off.width = off.height = N;
  const back = off.getContext("2d"),
    image = back.createImageData(N, N);
  const original = document.createElement("canvas");
  original.width = original.height = N;
  const o = original.getContext("2d");
  function tone(pixels, scale) {
    for (let i = 0; i < M; i++) {
      let q = Math.max(0, pixels[i] * scale),
        j = i * 4;
      image.data[j] = Math.pow(q, 0.54) * 415;
      image.data[j + 1] = q * 265;
      image.data[j + 2] = q * q * 160;
      image.data[j + 3] = 255;
    }
  }
  tone(source, 1);
  o.putImageData(image, 0, 0);
  drag((x, y, d, f, w, h) => {
    if (!pick()) $("#wipe").value = 50 + ((x - 0.5) * 100 * w) / Math.min(h * 0.94, w);
  });
  let key;
  return {
    draw(c, w, h) {
      const k = num("band"),
        mode = pick();
      if (key !== k + "-" + mode) {
        key = k + "-" + mode;
        let a = re.slice(),
          b = im.slice(),
          spec = new Float64Array(M);
        for (let i = 0; i < M; i++) {
          let x = ((i % N) + 64) % N,
            y = (Math.floor(i / N) + 64) % N;
          if (Math.hypot(x - 64, y - 64) > k) {
            a[i] = b[i] = 0;
          }
          spec[y * N + x] = Math.log1p(Math.hypot(a[i], b[i]) * 50000) / 8.3;
        }
        const pixels = mode == 2 ? spec : mode == 1 ? source : dft(a, b, 1)[0];
        tone(pixels, mode === 0 ? M : 1);
        back.putImageData(image, 0, 0);
      }
      const s = Math.min(h * 0.94, w);
      c.fillStyle = "black";
      c.fillRect(0, 0, w, h);
      c.imageSmoothingEnabled = mode !== 2;
      c.drawImage(off, (w - s) * 0.5, (h - s) * 0.42, s, s);
      const amount = num("wipe");
      $("#split").hidden = mode !== 0;
      setVal("wipe", amount + "％");
      $("#viz").style.cursor = mode ? "auto" : "ew-resize";
      if (mode === 0) {
        const x = (w - s) * 0.5 + (s * amount) / 100;
        c.save();
        c.beginPath();
        c.rect(0, 0, x, h);
        c.clip();
        c.drawImage(original, (w - s) * 0.5, (h - s) * 0.42, s, s);
        c.restore();
        c.fillStyle = "#ffe1b4";
        c.fillRect(x - 1, (h - s) * 0.42, 2, s);
        c.beginPath();
        c.arc(x, h * 0.48, 7, 0, 7);
        c.fill();
      }
      setVal("band", k + " 周期 / 画像幅");
      say(
        [
          amount === 0 ? "再構成像" : amount === 100 ? "元の像（全面）" : "左　元の像　／　右　再構成",
          "元の像",
          "残した周波数の強さ",
        ][mode] + "　128 × 128",
        mode === 2
          ? "中央がゆっくりした変化、外側ほど細かい変化に対応する。明るさは強度を対数で表示。"
          : mode === 1
            ? "比較用の合成画像。上限を動かしてもこの像は変わらない。「再構成像」に戻って比較しよう。"
            : k < 10
              ? "低い周波数しか残らず、輪がぼやけている。上限を上げるとどうなる？"
              : "細部が戻ってきた。周波数を途中で切ることで生じる縞にも注目しよう。",
      );
    },
  };
};
