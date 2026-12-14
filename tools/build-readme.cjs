'use strict'
const fs = require('node:fs')
const path = require('node:path')
const locales = require('../docs/locales.js')
const base = 'https://zuomian726.github.io/mengzi-story/'
const releases = 'https://github.com/zuomian726/mengzi-story/releases'
const offline = releases + '/download/v1.18.0/Mengzi-Story-1.18.html'
const center = body => '<p align="center">\n  ' + body + '\n</p>\n'
const link = (text, href) => '<a href="' + href + '">' + text + '</a>'
const image = (alt, src, width) => '<img src="' + src + '" alt="' + alt + '" width="' + width + '">'
const keys = ['Enter', 'WASD / ↑ ← ↓ →', 'J × 3', 'K / Space', 'L / E', '1 / 2 / 3', 'P / Esc', 'M']
for (const [lang, t] of Object.entries(locales)) {
  const sub = lang === 'en' ? '' : '../'
  const file = code => code === 'en' ? 'README.md' : 'i18n/README.' + code + '.md'
  const page = base + '?lang=' + lang
  const media = sub + 'docs/media/'
  const languages = Object.entries(locales).map(([code, l]) =>
    code === lang ? '<b>' + l.language + '</b>' : link(l.language, sub + file(code)))
  const title = lang === 'zh' ? t.title : 'Mengzi Story · ' + t.title
  const badges = [
    link(image('v1.18',media+'build.svg',100),releases+'/tag/v1.18.0'),
    link(image(t.play,media+'browser.svg',110),base+'play/'),
    link(image(t.wechat,media+'mini.svg',98),page+'#wechat'),
    link(image(t.download,media+'offline.svg',108),offline)
  ]
  const doc = [
    '<h1 align="center">'+title+'</h1>\n',
    center(badges.join(' ')) + center(languages.join(' | ')),
    center('<b>'+[link('▶ '+t.play,base+'play/'),link(t.wechat,page+'#wechat'),link(t.site,page),link(t.movie+' · 0:36',page+'#movie'),link(t.download,offline)].join('　·　')+'</b>'),
    center(link(image(title,media+'cover.png',900),base+'play/')),
    '> '+t.story+'\n',
    '## '+t.wechat+'\n',
    '<a href="'+media+'wechat.jpg"><img align="right" alt="'+t.wechat+'" src="'+media+'wechat.jpg" width="172"></a>\n',
    t.scan+'\n', '**'+t.info+'**\n', t.touch+'\n', '<br clear="both">\n',
    '## '+t.mission+'\n',
    '**8 '+t.stats[0]+'　·　24 '+t.stats[1]+'　·　12 '+t.stats[2]+'**\n',
    t.route+'\n', t.goal+'\n',
    center(['04','08','11','44'].map((num,i)=>link(image(t.albums[i],media+'shots/'+num+'.png','48%'),page+'#shot-'+Number(num))).join('\n  ')),
    center(link(t.gallery+' × 48',page+'#shot-1')+'　·　'+link(t.movie+' (MP4)',base+'media/gameplay.mp4')),
    '## '+t.guide+'\n',
    '| '+t.guide+' | ⌨ | '+t.guide+' | ⌨ |',
    '| --- | --- | --- | --- |',
    ...t.keys.slice(0,4).map((name,i)=>'| '+name+' | `'+keys[i]+'` | '+t.keys[i+4]+' | `'+keys[i+4]+'` |'),
    '\n['+t.download+']('+offline+') · '+t.save+'\n',
    '## '+t.dev+'\n',
    t.build.replace('docs/play/index.html','`docs/play/index.html`').replace('Mengzi-WeChat','[Mengzi-WeChat]('+sub+'Mengzi-WeChat)')+'\n',
    '```sh\nnode tools/build-web.cjs\nnode tools/build-readme.cjs\nnode tests/run.cjs\n```\n',
    '---\n',
    center('🎮 [watson](https://github.com/zuomian726) · '+link('v1.18',releases+'/tag/v1.18.0')+' · '+link(t.site,page))
  ]
  fs.writeFileSync(path.resolve(__dirname,'..',file(lang)),doc.join('\n').replace('[watson](https://github.com/zuomian726)',link('watson','https://github.com/zuomian726')))
}
