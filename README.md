# QIAO YIREN ポートフォリオ

- `index.html`　作品集のトップページ
- `journey/`　「光のゆくえ」全体をつなぐ、一続きの物語（ここから始めるのがおすすめです）
- `leak/`　「漏れた、二億人分。」スクロールで読むデータストーリー
- `scope/`　「SCOPE 科学とAIの最前線」全6編
- `lumen/`　「LUMEN 光をめぐる、六つの物語」全6編
- `privacy/`　「個人情報のゆくえ」全5編

ビルドは不要です。HTML、CSS、JavaScript、WebGL2 だけで動きます（ライブラリなし）。`index.html` をダブルクリックしても開けます。

## 中身

- `assets/js/grain.js`　金粉を描くエンジン（粒の変形、光のにじみ、床の映り込み）
- `assets/js/alive.js`　静止画をその場で動かすエンジン（題材ごとのシェーダーと粒）
- `journey/journey.js`　場面の中に次の場面を入れて、切れ目なく拡大・縮小するカメラ
- `leak/data.js`　使っている数字
- `leak/shapes.js`　数字を粒の並びに変える計算
- `leak/story.js`　スクロール、カメラ、凡例、読みやすさの設定
- `leak/stills/`　WebGL が使えない環境で表示する静止画

制作には生成AIを使っています。担当範囲はトップページに書いています。

## データの出典

`leak/` は、東京商工リサーチ「上場企業の個人情報漏えい・紛失事故」調査、個人情報保護委員会「漏えい等報告の処理状況」。ほかの作品の出典は、各ページの終わりに載せています。

## 映像

`journey/media/` の太陽、地球、ブラックホール、夜の地球、星図は NASA の公開素材を編集したものです。詳しい出典は `journey/` の「出典と制作」に載せています。

## 書体

Bodoni Moda（`lumen/`、SIL Open Font License 1.1）。しっぽり明朝、Zen角ゴシックNew（SIL Open Font License 1.1。全文は `assets/fonts/` にあります）
