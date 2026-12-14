'use strict'
// 用小游戏真实入口与绘制函数检验语言切换、老存档、字幕、任务引导和技能卡。
const assert = require('node:assert/strict')
const path = require('node:path')
const root = path.resolve(process.argv[2] || path.join(__dirname, '../Mengzi-WeChat'))
const { languages, matchLanguage, localeOf, translator } = require(root + '/i18n')
const { lines } = require(root + '/script-data')
const { stages, skills } = require(root + '/sim')
const { lookOptions } = require(root + '/sprites')
const site = require('../docs/locales')
const codes = languages.map(([code]) => code)
assert.deepEqual(codes.slice().sort(), Object.keys(site).sort())
assert.equal(matchLanguage('ZH_hant_TW'), 'zh')
assert.equal(localeOf(['it-IT', 'pt-BR']), 'pt')
assert.equal(localeOf('th'), 'en')
assert.equal(localeOf([]), 'zh')
const keys = new Set()
const slots = text => (text.match(/\{\d+\}/g) || []).sort()
for (const group of ['home','story','data','menu','field']) {
  for (const [key,row] of Object.entries(require(root+'/lang-'+group))) {
    assert(!keys.has(key), '重复词条 '+key)
    keys.add(key)
    assert.equal(row.length, codes.length-1, key)
    row.forEach((text,i) => {
      assert(text.trim(), key)
      assert.deepEqual(slots(text), slots(key), key+' / '+codes[i+1])
      if(codes[i+1]!=='ja')assert.doesNotMatch(text,/\p{Script=Han}/u,key+' / '+text)
    })
  }
}
const covered = text => assert(keys.has(text),'词库缺少 '+text)
lines.flat().forEach(covered)
for(const opt of lookOptions){covered(opt.name);opt.items.forEach(item=>covered(item.name))}
for(const skill of skills){covered(skill.name);covered(skill.desc)}
for(const stage of stages){
  ;[stage.name,stage.bossName,stage.ultimate,stage.evade].forEach(covered)
  for(const npc of stage.targets)[npc.name,npc.skill.name,npc.skill.desc,npc.bonus].forEach(covered)
}
let app, frame, input, language, save, time=1000, text=[]
const events={}
const noop=()=>{}
const storageKey='mengzi.school.v1'
const legacy={
  mute:true, name:'萌子', look:{gender:1,hair:1,eyes:1,skin:1,outfit:2,face:1,dye:2},
  run:{current:1,slots:[null],cleared:[true,true,true,true,true,true,true,true]},
  endlessBest:{wave:6,kills:99,seconds:166}
}
global.requestAnimationFrame=callback=>{frame=callback}
Date.now=()=>time
global.wx={
  getAppBaseInfo:()=>({language}),
  getWindowInfo:()=>({windowWidth:844,windowHeight:390,pixelRatio:2,safeArea:{left:47,right:797,top:0,bottom:369}}),
  getMenuButtonBoundingClientRect:()=>({left:700}),
  getStorageSync(key){assert.equal(key,storageKey);return save},
  setStorageSync(key,v){assert.equal(key,storageKey);save=v},
  createCanvas(){
    const ctx=new Proxy({
      globalAlpha:1,
      fillText(s){text.push(String(s))},
      createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)})
    },{get:(target,key)=>key in target?target[key]:noop})
    return {getContext:()=>ctx}
  },
  createImage(){return {set src(_){this.onload()}}},
  createInnerAudioContext(){return {play:noop,pause:noop,stop:noop,destroy:noop,onEnded:noop,onError:noop}}
}
for(const name of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show']){
  wx['on'+name]=cb=>{events[name]=cb}
}
const entry=require(root+'/app')
const create=entry.createApp
entry.createApp=host=>create({...host,rendered:a=>{app=a},bind:i=>{input=i;host.bind(i)}})
function check(){
  const message=app.lang+'/'+app.page+': '+text.join(' | ')
  const visible=text.join('')
  assert.doesNotMatch(visible,/undefined|\{\d+\}|NaN/,message)
  if(!['zh','ja'].includes(app.lang)&&app.page!=='language')assert.doesNotMatch(visible,/\p{Script=Han}/u,message)
}
function start(){
  text=[]
  delete require.cache[require.resolve(root+'/game.js')]
  require(root+'/game.js')
  check()
  assert.equal(app.page,'start')
}
function step(n=1){
  for(let i=0;i<n;i++){time+=88;text=[];frame();check()}
}
function tap(id){
  const b=app.buttons.find(b=>b.id===id)
  assert(b,app.lang+' / '+app.page+' / '+id)
  const contact={identifier:2,clientX:844*(b.x+b.w/2)/app.W,clientY:390*(b.y+b.h/2)/app.H}
  events.TouchStart({changedTouches:[contact]})
  events.TouchEnd({changedTouches:[contact]})
  step()
}
function key(code){input.key(code,true,false);input.key(code,false,false);step()}
for(const [i,code] of codes.entries()){
  save=JSON.stringify(legacy)
  language=code+'_XX'
  start()
  assert.equal(app.lang,code)
  const tr=translator(code)
  assert(text.includes(tr('开始游戏')))
  assert.equal(code==='zh'?'萌子物语之一来丧尸了':tr('来丧尸了'),site[code].title)
  tap('language')
  assert(languages.every(([_,name])=>text.includes(name)))
  tap('lang-'+code)
  language=code==='de'?'es-MX':'de-DE'
  start()
  assert.equal(app.lang,code)
  for(const field of ['look','run','endlessBest','name','mute'])assert.deepEqual(app.store[field],legacy[field])
  tap('look');tap('gender0');tap('close')
  tap('help')
  for(let n=1;n<=10;n++)tap('tab'+n)
  tap('close');tap('record');tap('close')
  tap('play')
  assert(text.includes(tr(lines[0][0])))
  tap('skip')
  assert(text.includes(tr('开始行动')))
  tap('deploy')
  // 触发救援、提示、技能选择和结算，再走无尽模式的退出确认。
  app.sim.player.x=app.sim.target.x
  app.sim.player.y=app.sim.target.y
  step(2)
  assert.equal(app.sim.saved,1)
  tap('special')
  app.sim.xp=app.sim.need
  step(2)
  assert.equal(app.page,'choice')
  tap('skill0');tap('pause');tap('quit');tap('resume')
  app.sim.player.hp=0
  step(2)
  assert.equal(app.page,'result')
  tap('home');tap('endless');tap('deploy');tap('pause');tap('quit');tap('home')
  key('KeyG');key('ArrowRight');key('Enter')
  assert.equal(app.lang,codes[(i+1)%codes.length])
  tap('language');tap('lang-auto')
  assert.equal(app.lang,matchLanguage(language))
  assert(!('language' in JSON.parse(save)))
}
// 部分旧客户端的新版接口可能缺失或抛错。
save=JSON.stringify({...legacy,language:'invalid'})
wx.getAppBaseInfo=()=>{throw new Error('unsupported')}
wx.getSystemInfoSync=()=>({language:'pt_BR'})
start()
assert.equal(app.lang,'pt')
delete wx.getSystemInfoSync
start()
assert.equal(app.lang,'zh')
console.log('通过 '+codes.length+' 种语言、'+keys.size+' 个词条，含微信语言识别、手动切换、存档、闯关和无尽模式。')
