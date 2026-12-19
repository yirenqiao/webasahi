window.feature = ({ $, num, drag, setVal, say }) => {
  let rot;
  drag((x, y, d, first) => {
    if (first) rot = num("orbit");
    $("#orbit").value = rot + d * 145;
  });
  return {
    draw(c, w, h) {
      const a = num("orbit"),
        r = num("radius"),
        n = num("amount");
      plates.shrine(c, w, h, (a * Math.PI) / 180, n / 100, r / 100);
      setVal("orbit", a + "°");
      setVal("radius", (r / 100).toFixed(2) + " 倍");
      setVal("amount", n + "％");
      say(
        "視点 " + a + "°　／　表示 " + n + "％",
        n < 32
          ? r >= 145
            ? "点が広がって隙間が埋まった。点そのものの数は変わらない。"
            : "柱の隙間から空が透ける。点の描画サイズを上げてみよう。"
          : r > 150
            ? "輪郭が太くなり、近くの点が重なる。"
            : "横に回り込むと、奥の柱が手前の柱とは違う速さで動いて見える。",
      );
    },
  };
};
