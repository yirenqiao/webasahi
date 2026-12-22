# QIAO YIREN ポートフォリオ

- `index.html`　作品集のトップページ
- `journey/`　「光のゆくえ」全体をつなぐ、一続きの物語（ここから始めるのがおすすめです）
- `leak/`　「漏れた、二億人分。」スクロールで読むデータストーリー
- `scope/`　「SCOPE 科学とAIの最前線」全6編
- `lumen/`　「LUMEN 光をめぐる、六つの物語」全6編
- `privacy/`　「個人情報のゆくえ」全5編

ビルドは不要です。HTML、CSS、JavaScript、WebGL2 だけで動きます（ライブラリなし）。`index.html` をダブルクリックしても開けますが、データを読みこむ場面は文章だけの表示になります。全体を見るときは、簡単なサーバー（例：`python3 -m http.server`）で開いてください。

## 中身

- `assets/js/guide.js`、`assets/guide.css`　いまの場所を示す見出し帯と、全体図（光の粒の流れ、見た作品の記録、開閉の動き）
- `assets/js/grain.js`　金粉を描くエンジン（粒の変形、光のにじみ、床の映り込み。`leak/` と `journey/` で使用）
- `assets/js/alive.js`　静止画をその場で動かすエンジン（題材ごとのシェーダーと粒）
- `journey/journey.js`　26の場面と、そのつなぎ方（惑星の影、まばたき、光の縞など）
- `assets/js/set.js`　スクロールで進む全画面の舞台。写真の中の形から場面を開く処理、読む人が動かす道具、光のにじみ、画質の自動調整
- `assets/scenes/`　トップページの表紙と、17編それぞれの描き方。物語のあと、同じ場面をそのまま動かせる
- `assets/data/`　公開データを小さくまとめたもの
- `assets/map/`　全体図の小さな写真
- `leak/data.js`　使っている数字
- `leak/shapes.js`　数字を粒の並びに変える計算
- `leak/story.js`　スクロール、カメラ、凡例、読みやすさの設定
- `leak/stills/`　WebGL が使えない環境で表示する静止画

制作には生成AIを使っています。担当範囲はトップページに書いています。

## データの出典

`leak/` は、東京商工リサーチ「上場企業の個人情報漏えい・紛失事故」調査、個人情報保護委員会「漏えい等報告の処理状況」。ほかの作品の出典は、各ページの終わりに載せています。`assets/data/` のもとになったデータは次のとおりです。

- 台風の経路：NOAA IBTrACS v04r01（気象庁の最良経路データ）
- 神経細胞の位置：FlyWire の公開注釈（Dorkenwald ほか 2024、Schlegel ほか 2024）
- クジラの声：Dominica Sperm Whale Project（Sharma ほか 2024 の公開データ）
- 系外惑星：NASA Exoplanet Archive（2026年12月22日取得）
- オーロラの予測：NOAA 宇宙天気予報センター OVATION（表示のたびに最新を読みこみ、できないときは保存した値を使う）
- 深い宇宙の画像：NASA, ESA, CSA, STScI
- 海岸線：Natural Earth（パブリックドメイン）

## 映像

`journey/media/` の太陽、地球、ブラックホール、夜の地球、星図は NASA の公開素材を編集したものです。詳しい出典は `journey/` の「出典と制作」に載せています。

## 書体

Bodoni Moda（`lumen/`、SIL Open Font License 1.1）。しっぽり明朝、Zen角ゴシックNew（SIL Open Font License 1.1。全文は `assets/fonts/` にあります）
