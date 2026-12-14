<h1 align="center">Mengzi Story · 休み時間にゾンビが来た！</h1>

<p align="center">
  <a href="https://github.com/zuomian726/mengzi-story/releases/tag/v1.18.0"><img src="../docs/media/build.svg" alt="v1.18" width="100"></a> <a href="https://zuomian726.github.io/mengzi-story/play/"><img src="../docs/media/browser.svg" alt="今すぐ遊ぶ" width="110"></a> <a href="https://zuomian726.github.io/mengzi-story/?lang=ja#wechat"><img src="../docs/media/mini.svg" alt="WeChat で遊ぶ" width="98"></a> <a href="https://github.com/zuomian726/mengzi-story/releases/download/v1.18.0/Mengzi-Story-1.18.html"><img src="../docs/media/offline.svg" alt="オフライン版" width="108"></a>
</p>
<p align="center">
  <a href="../README.md">English</a> | <a href="../i18n/README.de.md">Deutsch</a> | <a href="../i18n/README.es.md">Español</a> | <a href="../i18n/README.fr.md">Français</a> | <b>日本語</b> | <a href="../i18n/README.ko.md">한국어</a> | <a href="../i18n/README.pt.md">Português</a> | <a href="../i18n/README.ru.md">Русский</a> | <a href="../i18n/README.zh.md">中文</a>
</p>

<p align="center">
  <b><a href="https://zuomian726.github.io/mengzi-story/play/">▶ 今すぐ遊ぶ</a>　·　<a href="https://zuomian726.github.io/mengzi-story/?lang=ja#wechat">WeChat で遊ぶ</a>　·　<a href="https://zuomian726.github.io/mengzi-story/?lang=ja">ゲーム紹介</a>　·　<a href="https://zuomian726.github.io/mengzi-story/?lang=ja#movie">プレイ動画 · 0:36</a>　·　<a href="https://github.com/zuomian726/mengzi-story/releases/download/v1.18.0/Mengzi-Story-1.18.html">オフライン版</a></b>
</p>

<p align="center">
  <a href="https://zuomian726.github.io/mengzi-story/play/"><img src="../docs/media/cover.png" alt="Mengzi Story · 休み時間にゾンビが来た！" width="900"></a>
</p>

> 「静かに教科書を読んでてね。すぐ戻るから」。もう三回も読んだのに、先生が帰ってこない。星芽小学校の校庭に走っていくと、先生がゾンビに囲まれていた。出番だよ、萌子！

## WeChat で遊ぶ

<a href="../docs/media/wechat.jpg"><img align="right" alt="WeChat で遊ぶ" src="../docs/media/wechat.jpg" width="172"></a>

WeChat でコードをスキャンするか、WeChat 内で画像を長押しすると、WeChat で配信中のバージョンが開きます。

**音声・表示は中国語 ／ キーボード・タッチ対応**

スマホを横向きにして「开始游戏」、物語が終わったら「开始行动」をタップ。左側をドラッグして移動し、右の「出招」を3回連打すると地面を叩きつけるよ。

<br clear="both">

## 先生を助けよう

**8 ステージ　·　24 仲間　·　12 スキル**

まずは右の黄色い円へ。助けた国語の先生は、30秒間、本のページを飛ばして戦ってくれる。教室の小満はお弁当で回復、廊下の算数の先生はゾンビを足止めしてくれるよ。

3人を救い、3分間生き延び、ボスを倒そう。最後の20秒に備えて必殺技を一発残すのがコツ。第8ステージでゾンビ校長を倒すと、30秒ごとに敵が押し寄せるエンドレスモードが解放される。

<p align="center">
  <a href="https://zuomian726.github.io/mengzi-story/?lang=ja#shot-4"><img src="../docs/media/shots/04.png" alt="初めての救出" width="48%"></a>
  <a href="https://zuomian726.github.io/mengzi-story/?lang=ja#shot-8"><img src="../docs/media/shots/08.png" alt="スキルと仲間" width="48%"></a>
  <a href="https://zuomian726.github.io/mengzi-story/?lang=ja#shot-11"><img src="../docs/media/shots/11.png" alt="ラスト20秒" width="48%"></a>
  <a href="https://zuomian726.github.io/mengzi-story/?lang=ja#shot-44"><img src="../docs/media/shots/44.png" alt="エンドレス" width="48%"></a>
</p>

<p align="center">
  <a href="https://zuomian726.github.io/mengzi-story/?lang=ja#shot-1">学校アルバム × 48</a>　·　<a href="https://zuomian726.github.io/mengzi-story/media/gameplay.mp4">プレイ動画 (MP4)</a>
</p>

## 遊び方

| 遊び方 | ⌨ | 遊び方 | ⌨ |
| --- | --- | --- | --- |
| 開始・スキップ・出発 | `Enter` | 必殺技 | `L / E` |
| 移動 | `WASD / ↑ ← ↓ →` | スキル選択 | `1 / 2 / 3` |
| 3連コンボ | `J × 3` | 一時停止 | `P / Esc` |
| ダッシュ | `K / Space` | サウンド | `M` |

[オフライン版](https://github.com/zuomian726/mengzi-story/releases/download/v1.18.0/Mengzi-Story-1.18.html) · HTMLファイルをダウンロードすれば、パソコンのブラウザでオフラインでも遊べます。進行状況はブラウザに保存されます。ウェブ版、ファイル版、WeChat版のセーブは別々です。登録不要です。

## ビルドとテスト

Node.js を使い、リポジトリのルートで下記のコマンドを実行します。`docs/play/index.html` を開くと遊べます。実機テストでは自分のゲーム用 AppID を設定し、[Mengzi-WeChat](../Mengzi-WeChat) を WeChat DevTools に読み込みます。

```sh
node tools/build-web.cjs
node tools/build-readme.cjs
node tests/run.cjs
```

---

<p align="center">
  🎮 <a href="https://github.com/zuomian726">watson</a> · <a href="https://github.com/zuomian726/mengzi-story/releases/tag/v1.18.0">v1.18</a> · <a href="https://zuomian726.github.io/mengzi-story/?lang=ja">ゲーム紹介</a>
</p>
