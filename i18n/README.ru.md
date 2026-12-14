<h1 align="center">Mengzi Story · Зомби на перемене!</h1>

<p align="center">
  <a href="https://github.com/zuomian726/mengzi-story/releases/tag/v1.18.0"><img src="../docs/media/build.svg" alt="v1.18" width="100"></a> <a href="https://zuomian726.github.io/mengzi-story/play/"><img src="../docs/media/browser.svg" alt="Играть" width="110"></a> <a href="https://zuomian726.github.io/mengzi-story/?lang=ru#wechat"><img src="../docs/media/mini.svg" alt="Играть в WeChat" width="98"></a> <a href="https://github.com/zuomian726/mengzi-story/releases/download/v1.18.0/Mengzi-Story-1.18.html"><img src="../docs/media/offline.svg" alt="Играть офлайн" width="108"></a>
</p>
<p align="center">
  <a href="../README.md">English</a> | <a href="../i18n/README.de.md">Deutsch</a> | <a href="../i18n/README.es.md">Español</a> | <a href="../i18n/README.fr.md">Français</a> | <a href="../i18n/README.ja.md">日本語</a> | <a href="../i18n/README.ko.md">한국어</a> | <a href="../i18n/README.pt.md">Português</a> | <b>Русский</b> | <a href="../i18n/README.zh.md">中文</a>
</p>

<p align="center">
  <b><a href="https://zuomian726.github.io/mengzi-story/play/">▶ Играть</a>　·　<a href="https://zuomian726.github.io/mengzi-story/?lang=ru#wechat">Играть в WeChat</a>　·　<a href="https://zuomian726.github.io/mengzi-story/?lang=ru">Страница игры</a>　·　<a href="https://zuomian726.github.io/mengzi-story/?lang=ru#movie">Геймплей · 0:36</a>　·　<a href="https://github.com/zuomian726/mengzi-story/releases/download/v1.18.0/Mengzi-Story-1.18.html">Играть офлайн</a></b>
</p>

<p align="center">
  <a href="https://zuomian726.github.io/mengzi-story/play/"><img src="../docs/media/cover.png" alt="Mengzi Story · Зомби на перемене!" width="900"></a>
</p>

> «Почитайте про себя. Я скоро вернусь». Ты уже трижды прочитал текст, а учительницы всё нет. Вот она, на беговой дорожке школы Синъя, в кольце зомби. Мэнцзы, пора на помощь!

## Играть в WeChat

<a href="../docs/media/wechat.jpg"><img align="right" alt="Играть в WeChat" src="../docs/media/wechat.jpg" width="172"></a>

Отсканируй код через WeChat или нажми и удерживай его в WeChat. Откроется версия, доступная в WeChat.

**Меню и озвучка на китайском · Клавиатура или сенсорный экран**

Поверни телефон горизонтально. Нажми 开始游戏, а после заставки — 开始行动. Веди пальцем слева, чтобы двигаться. Три раза нажми 出招 справа для удара по земле.

<br clear="both">

## Первое спасение

**8 Уровни　·　24 Союзники　·　12 Навыки**

Беги вправо в жёлтый круг. Спасённая учительница 30 секунд отбивается от зомби страницами учебника. В классе Сяомань восстановит тебе здоровье обедом, а в коридоре учитель математики замедлит погоню.

Спаси троих, продержись три минуты и одолей босса. Прибереги спецприём на последние 20 секунд. Победи директора-зомби на восьмом уровне, чтобы открыть бесконечный режим с новой волной каждые 30 секунд.

<p align="center">
  <a href="https://zuomian726.github.io/mengzi-story/?lang=ru#shot-4"><img src="../docs/media/shots/04.png" alt="Первое спасение" width="48%"></a>
  <a href="https://zuomian726.github.io/mengzi-story/?lang=ru#shot-8"><img src="../docs/media/shots/08.png" alt="Навыки и союзники" width="48%"></a>
  <a href="https://zuomian726.github.io/mengzi-story/?lang=ru#shot-11"><img src="../docs/media/shots/11.png" alt="Последние 20 секунд" width="48%"></a>
  <a href="https://zuomian726.github.io/mengzi-story/?lang=ru#shot-44"><img src="../docs/media/shots/44.png" alt="Бесконечный режим" width="48%"></a>
</p>

<p align="center">
  <a href="https://zuomian726.github.io/mengzi-story/?lang=ru#shot-1">Школьный альбом × 48</a>　·　<a href="https://zuomian726.github.io/mengzi-story/media/gameplay.mp4">Геймплей (MP4)</a>
</p>

## Как играть

| Как играть | ⌨ | Как играть | ⌨ |
| --- | --- | --- | --- |
| Старт / пропуск / выход на поле | `Enter` | Спецприём | `L / E` |
| Движение | `WASD / ↑ ← ↓ →` | Выбор навыка | `1 / 2 / 3` |
| Три удара | `J × 3` | Пауза | `P / Esc` |
| Рывок | `K / Space` | Звук | `M` |

[Играть офлайн](https://github.com/zuomian726/mengzi-story/releases/download/v1.18.0/Mengzi-Story-1.18.html) · Скачай HTML-файл и открой его в браузере на компьютере даже без интернета. Прогресс хранится в браузере. У сайта, локального файла и WeChat отдельные сохранения. Регистрация не нужна.

## Сборка и тесты

Запусти эти команды с Node.js в корне репозитория. Для игры открой `docs/play/index.html`. Для теста на устройстве импортируй [Mengzi-WeChat](../Mengzi-WeChat) в WeChat DevTools со своим игровым AppID.

```sh
node tools/build-web.cjs
node tools/build-readme.cjs
node tests/run.cjs
```

---

<p align="center">
  🎮 <a href="https://github.com/zuomian726">watson</a> · <a href="https://github.com/zuomian726/mengzi-story/releases/tag/v1.18.0">v1.18</a> · <a href="https://zuomian726.github.io/mengzi-story/?lang=ru">Страница игры</a>
</p>
