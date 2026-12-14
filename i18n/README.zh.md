<h1 align="center">萌子物语之一来丧尸了</h1>

<p align="center">
  <a href="https://github.com/zuomian726/mengzi-story/releases/tag/v1.18.0"><img src="../docs/media/build.svg" alt="v1.18" width="100"></a> <a href="https://zuomian726.github.io/mengzi-story/play/"><img src="../docs/media/browser.svg" alt="立即试玩" width="110"></a> <a href="https://zuomian726.github.io/mengzi-story/?lang=zh#wechat"><img src="../docs/media/mini.svg" alt="微信扫码试玩" width="98"></a> <a href="https://github.com/zuomian726/mengzi-story/releases/download/v1.18.0/Mengzi-Story-1.18.html"><img src="../docs/media/offline.svg" alt="下载离线版" width="108"></a>
</p>
<p align="center">
  <a href="../README.md">English</a> | <a href="../i18n/README.de.md">Deutsch</a> | <a href="../i18n/README.es.md">Español</a> | <a href="../i18n/README.fr.md">Français</a> | <a href="../i18n/README.ja.md">日本語</a> | <a href="../i18n/README.ko.md">한국어</a> | <a href="../i18n/README.pt.md">Português</a> | <a href="../i18n/README.ru.md">Русский</a> | <b>中文</b>
</p>

<p align="center">
  <b><a href="https://zuomian726.github.io/mengzi-story/play/">▶ 立即试玩</a>　·　<a href="https://zuomian726.github.io/mengzi-story/?lang=zh#wechat">微信扫码试玩</a>　·　<a href="https://zuomian726.github.io/mengzi-story/?lang=zh">游戏主页</a>　·　<a href="https://zuomian726.github.io/mengzi-story/?lang=zh#movie">观看实机演示 · 0:36</a>　·　<a href="https://github.com/zuomian726/mengzi-story/releases/download/v1.18.0/Mengzi-Story-1.18.html">下载离线版</a></b>
</p>

<p align="center">
  <a href="https://zuomian726.github.io/mengzi-story/play/"><img src="../docs/media/cover.png" alt="萌子物语之一来丧尸了" width="900"></a>
</p>

> “同学们，先自己读课文。老师去去就回。”课文都读了三遍，讲台还是空的。萌子冲到星芽小学的操场，终于找到了语文老师。糟了，围着她的那一圈，全是丧尸！

## 微信扫码试玩

<a href="../docs/media/wechat.jpg"><img align="right" alt="微信扫码试玩" src="../docs/media/wechat.jpg" width="172"></a>

用微信扫一扫，或在微信里长按识别小程序码。扫码进入微信端当前版本。

**中文配音与字幕 · 支持键盘和触屏**

手机横屏，点「开始游戏」，看完剧情再点「开始行动」。左手拖动走位，右手连点三下「出招」，冲拳、回旋踢、震地一气呵成。

<br clear="both">

## 第一站，去操场捞老师

**8 关卡　·　24 救援伙伴　·　12 技能**

开局往右冲进黄圈，语文老师就会跟着你，用「飞花书页」帮你挡住丧尸。再去教室找小满，吃口「暖心便当」回回血，拐进走廊请数学老师用「冰点方阵」拖住追兵。每个人只陪你打 30 秒，下一位先救谁？

每关救齐 3 人、撑满 3 分钟、击退首领。最后 20 秒尸潮涌进来时，你会庆幸自己还留了一格必杀。闯过第八关的丧尸校长，就能开无尽模式。每 30 秒一波，这回下课铃可救不了你了。

<p align="center">
  <a href="https://zuomian726.github.io/mengzi-story/?lang=zh#shot-4"><img src="../docs/media/shots/04.png" alt="操场救援" width="48%"></a>
  <a href="https://zuomian726.github.io/mengzi-story/?lang=zh#shot-8"><img src="../docs/media/shots/08.png" alt="技能与伙伴" width="48%"></a>
  <a href="https://zuomian726.github.io/mengzi-story/?lang=zh#shot-11"><img src="../docs/media/shots/11.png" alt="最后二十秒" width="48%"></a>
  <a href="https://zuomian726.github.io/mengzi-story/?lang=zh#shot-44"><img src="../docs/media/shots/44.png" alt="无尽挑战" width="48%"></a>
</p>

<p align="center">
  <a href="https://zuomian726.github.io/mengzi-story/?lang=zh#shot-1">校园相册 × 48</a>　·　<a href="https://zuomian726.github.io/mengzi-story/media/gameplay.mp4">观看实机演示 (MP4)</a>
</p>

## 怎么玩

| 怎么玩 | ⌨ | 怎么玩 | ⌨ |
| --- | --- | --- | --- |
| 开始、跳过剧情、出发 | `Enter` | 必杀 | `L / E` |
| 移动 | `WASD / ↑ ← ↓ →` | 选择技能 | `1 / 2 / 3` |
| 三连招 | `J × 3` | 暂停 | `P / Esc` |
| 冲刺 | `K / Space` | 声音 | `M` |

[下载离线版](https://github.com/zuomian726/mengzi-story/releases/download/v1.18.0/Mengzi-Story-1.18.html) · 下载 HTML 文件，用电脑浏览器打开，断网也能玩。进度保存在当前浏览器，网页版、离线文件和微信版各自存档。无需注册。

## 构建与测试

在仓库根目录用 Node.js 运行下方命令，再打开 `docs/play/index.html`。微信真机调试可将 [Mengzi-WeChat](../Mengzi-WeChat) 导入微信开发者工具，换成你自己的小游戏 AppID。

```sh
node tools/build-web.cjs
node tools/build-readme.cjs
node tests/run.cjs
```

---

<p align="center">
  🎮 <a href="https://github.com/zuomian726">watson</a> · <a href="https://github.com/zuomian726/mengzi-story/releases/tag/v1.18.0">v1.18</a> · <a href="https://zuomian726.github.io/mengzi-story/?lang=zh">游戏主页</a>
</p>
