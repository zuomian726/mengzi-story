'use strict'
// 在解压后的工程根目录执行 node tests/endless-test.cjs Mengzi-WeChat。
// 微信宿主使用内存存档，真实调用 game.js 的触屏、生命周期和逐帧更新入口。
// 只预置闯关存档。战斗中不调整生命、时间、关卡、技能、敌人或掉落。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const game=path.resolve(process.argv[2]||path.join(__dirname,'../Mengzi-WeChat'))
const tools=fs.existsSync(path.join(__dirname,'skill-run.cjs'))?__dirname:path.resolve(__dirname,'../..')
const {play,pick}=require(path.join(tools,'skill-run.cjs'))
const {recommended}=require(path.join(game,'sim'))
const storage='mengzi.school.v1', clone=v=>JSON.parse(JSON.stringify(v))
const screens=[
  [852,393,{left:59,right:793,top:0,bottom:372},690],
  [375,812,{left:0,right:375,top:44,bottom:778},273],
  [667,375,null,565],
  [1024,768,null,922]
]
let app,frame,events,key,ms=8543,text=[],numbers=[],data,screen=screens[0],seed=0x19861222
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
Date.now=()=>ms
global.requestAnimationFrame=fn=>{frame=fn}
const skip=()=>{}
function canvas(){
  const c=new Proxy({
    globalAlpha:1,
    createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
    drawImage(im,...args){assert(im);assert(args.every(Number.isFinite))},
    fillText(value,x,y){assert(Number.isFinite(x)&&Number.isFinite(y));text.push(String(value))}
  },{get:(target,key)=>key in target?target[key]:skip})
  return {width:1,height:1,getContext:()=>c}
}
global.wx={
  createCanvas:canvas,
  getWindowInfo(){const [windowWidth,windowHeight,safeArea]=screen;return {windowWidth,windowHeight,safeArea,pixelRatio:2}},
  getMenuButtonBoundingClientRect(){const left=screen[3],top=(screen[2]?.top||0)+5;return {left,top,right:left+88,bottom:top+32}},
  createImage(){return {set src(file){assert(fs.existsSync(path.join(game,file)));this.onload()}}},
  getStorageSync(k){assert.equal(k,storage);return data},
  setStorageSync(k,v){assert.equal(k,storage);assert.equal(typeof v,'string');data=v}
}
for(const name of ['TouchStart','TouchMove','TouchEnd','TouchCancel','WindowResize','Hide','Show'])wx['on'+name]=f=>events[name]=f
function boot(){
  for(const id of Object.keys(require.cache))if(id.startsWith(game+path.sep))delete require.cache[id]
  events={};app=null;frame=null;text=[]
  const draw=require(path.join(game,'draw')),kit=draw.drawKit
  draw.drawKit=a=>{
    const d=kit(a)
    return {...d,numbers(value,...args){numbers.push(value);d.numbers(value,...args)}}
  }
  const entry=require(path.join(game,'app')),create=entry.createApp
  entry.createApp=h=>create({...h,bind(input){key=input.key;h.bind(input)},rendered:state=>{app=state}})
  require(path.join(game,'game.js'))
  assert.equal(app.page,'start')
  assert.equal(app.store.name,'萌子')
}
function step(delta=1000/30){
  ms+=delta;text=[];numbers=[];frame()
  assert(!/undefined|NaN|Infinity/.test(text.join('')),'界面出现无效数值')
}
function shortcut(){key('KeyE',true,false);key('KeyE',false,false);step(0)}
const display=()=>text.join('').replace(/\s/g,'')
function point(identifier,x,y){
  const [w,h]=screen
  return w<h?{identifier,clientX:w*(1-y/app.H),clientY:h*x/app.W}:{identifier,clientX:w*x/app.W,clientY:h*y/app.H}
}
const finger=(type,i,x,y)=>events['Touch'+type]({changedTouches:[point(i,x,y)]})
const get=id=>app.buttons.find(b=>b.id===id)
function button(id){
  const b=get(id)
  assert(b,app.page+' 页面缺少 '+id+' 按钮，只有 '+app.buttons.map(b=>b.id))
  return b
}
function tap(id){
  const b=button(id)
  for(const kind of ['Start','End'])finger(kind,5,b.x+b.w/2,b.y+b.h/2)
  step(0)
}
function layout(...ids){
  for(screen of screens){
    events.WindowResize();step(0)
    const cap=wx.getMenuButtonBoundingClientRect()
    for(const id of ids){
      const b=button(id),label=app.page+' '+screen[0]+'×'+screen[1]+' '+id
      assert(b.w>0&&b.h>0&&b.x>=app.L&&b.y>=app.T&&b.x+b.w<=app.W-app.R&&b.y+b.h<=app.H-app.B,label+' 超出安全区')
      const p=point(1,b.x,b.y),q=point(1,b.x+b.w,b.y+b.h)
      assert(Math.max(p.clientX,q.clientX)<=cap.left||Math.min(p.clientX,q.clientX)>=cap.right||
        Math.max(p.clientY,q.clientY)<=cap.top||Math.min(p.clientY,q.clientY)>=cap.bottom,label+' 被胶囊遮挡')
      for(const d of app.buttons)if(d!==b){
        assert(d.x+d.w<=b.x||b.x+b.w<=d.x||d.y+d.h<=b.y||b.y+b.h<=d.y,label+' 挡住 '+d.id)
      }
    }
  }
  screen=screens[0];events.WindowResize();step(0)
}
function fixture(cleared){
  const slots=[null]
  for(let i=2;i<=8;i++)slots.push({...recommended(i),xp:i+2})
  return JSON.stringify({name:cleared?'萌子':'无尽挑战',wins:cleared?8:7,best:1299,saved:3,combo:1560,
    run:{current:cleared?3:8,slots,cleared:Array(cleared?8:7).fill(true)}})
}
const saved=()=>JSON.parse(data)
function progress(store){
  const {name,wins,best,saved,combo,run}=store
  return clone({name,wins,best,saved,combo,run})
}
function isolate(before){
  assert.deepEqual(progress(app.store),before,'无尽挑战不应改写闯关存档或战绩')
  assert.deepEqual(progress(saved()),before,'微信存档意外覆盖了闯关进度')
}
function begin(id='endless'){
  tap(id)
  assert.equal(app.page,'briefing')
  for(const label of ['无尽','30秒','3波','60只'])assert(display().includes(label),'无尽开始页应说明 '+label)
  const s=app.sim
  assert(s.endless)
  assert.equal(s.level,36);assert.equal(s.time,0);assert.equal(s.kills,0);assert.equal(s.xp,0)
  assert.equal(s.scene,'yard');assert.equal(s.wave,1);assert.equal(s.waveLeft,30)
  assert.equal(s.saved,0);assert.equal(s.allTeachers.length,0)
  assert.equal(s.player.hp,s.player.maxHp);assert.equal(s.energy,0)
  assert.deepEqual(s.ranks,recommended(3).ranks)
  layout('home','deploy')
  tap('deploy')
  assert.equal(app.page,'battle')
  return s
}
function choose(){
  const s=app.sim,before=s.time,wave=s.wave,left=s.waveLeft
  if(s.endless){
    step(90);step(90)
    assert.equal(s.time,before,'选卡时战斗时钟不应前进')
    assert.equal(s.wave,wave);assert.equal(s.waveLeft,left)
  }
  const index=pick({...s,reroll:()=>{tap('reroll');return true}})
  tap('skill'+index)
  assert.equal(s.time,before)
}
// 只通过已注册触摸事件操纵角色，分别挑战主线第八关和无尽模式。
function playUntil(limit,active=true){
  const s=app.sim
  let previous,next=0,nextAttack=0,scene
  const names=new Set(),bosses=new Set(),retaliations=new Set()
  for(let i=0;i<30*(limit*2+12)&&app.page!=='result';i++){
    if(app.page==='choice'){choose();continue}
    assert.equal(app.page,'battle')
    if(app.introFx){step();continue}
    if(s.pending&&!s.superTime){tap('upgrade');continue}
    if(s.time>=limit)break
    if(active){
      if(!previous||s.time>=next||scene!==s.scene){
        const u=previous=play(s,previous)
        scene=s.scene;next=s.time+.125
        if(!app.joy)finger('Start',22,180,235)
        finger('Move',22,180+48*u.x,235+48*u.y)
        if(u.dash)tap('dash')
        if(u.ultimate)tap('special')
      }
      if(s.time>=nextAttack&&s.strikeCD<.08){tap('attack');nextAttack=s.time+.19}
    }
    step()
    if(s.endless&&s.state!=='lost'){
      assert.equal(s.wave,Math.floor((s.time+1e-8)/30)+1)
      names.add(s.waveName)
      if(s.boss)bosses.add(s.bossName)
      if(s.horde.revenge>0)retaliations.add(s.endlessBossKills)
      assert(s.enemies.filter(e=>e.type==='boss').length<=1,'首领不能同时出现')
      if(app.page==='battle'&&!app.introFx){
        const view=display()
        assert(view.includes('无尽')&&view.includes('第'+s.wave+'波')&&view.includes(s.waveName))
        const elapsed=Math.floor(s.time+1e-8)
        const left=Math.ceil(s.waveLeft-1e-8)
        const clock=[Math.floor(elapsed/60),elapsed%60].map(n=>String(n).padStart(2,'0')).join(':')
        assert(numbers.includes(clock),'计时应显示 '+clock)
        assert(numbers.includes(String(left).padStart(2,'0')),'每波剩余秒数不符')
        if(left<=5)assert(view.includes(s.nextWaveName),'最后五秒未显示下波主题')
        if(s.horde.revenge>0)assert(view.includes('反扑'))
      }
      assert.equal(s.state==='won'||s.overtime||!!s.horde.final,false)
      assert.equal(s.saved,0)
      assert.equal(s.allies.length,0)
      assert.equal(s.nextTimeUpgrade,s.timeUpgrades*20+10)
      assert.equal(s.level,36+s.timeUpgrades+Math.floor(s.kills/60))
      assert.equal(s.xp,s.kills%60)
    }
  }
  if(app.joy)finger('End',22,180,235)
  assert(s.time>=limit||app.page==='result','操作模拟超时')
  return {names,bosses,retaliations}
}
function quit(){
  tap('pause');tap('quit')
  assert.equal(app.page,'quit')
  tap('home')
  assert.equal(app.page,'start')
}
function score(s){
  const best=saved().endlessBest
  assert.equal(best.wave,s.wave);assert.equal(best.kills,s.kills)
  assert.equal(best.seconds,Math.floor(s.time+1e-8),'成绩应使用实际战斗时间')
  assert.deepEqual(best,app.store.endlessBest)
  return best
}
function locked(){
  assert(display().includes('无尽')&&display().includes('解锁'))
  assert(!get('endless'))
  shortcut();assert.equal(app.page,'start')
  tap('record');assert(!get('endless'));tap('close')
}
boot();locked()
data=fixture(false);boot();locked()
assert.equal(app.store.run.slots.length,8)
tap('play');tap('deploy')
assert.equal(saved().name,'萌子','正常保存时旧档姓名应被替换')
assert(!app.sim.endless)
for(let i=0;i<4;i++){
  if(i){tap('play');tap('deploy')}
  playUntil(235)
  if(app.sim.state==='won')break
}
assert.equal(app.sim.state,'won');assert.equal(saved().run.cleared[7],true)
assert.equal(app.page,'result')
layout('endless','home','play')
begin()
assert.equal(app.sim.endless,true)
assert.equal(app.store.run.cleared[7],true)
assert.equal(app.store.run.slots.length,8)
console.log('新档与仅解锁第八关的存档均锁定无尽模式。通过触控模拟击败校长后，通关页可直接进入无尽模式。')

data=fixture(true)
const before=progress(saved())
boot()
layout('endless','play','look','record','sound')
assert.equal(app.store.endlessBest.seconds,0)
shortcut();assert.equal(app.page,'briefing');assert(app.sim.endless);tap('home')
tap('record');layout('endless')
tap('endless');tap('home')
isolate(before)
assert.equal(app.store.endlessBest.seconds,0);assert.equal(app.store.endlessBest.wave,0)
let s=begin()
layout('attack','special','dash','pause')
for(let i=0;i<40;i++)step()
const time=s.time,waveLeft=s.waveLeft
tap('pause');layout('resume','quit')
tap('quit');layout('resume','home')
for(let i=0;i<20;i++)step(88)
tap('resume')
events.Hide();ms+=120000;events.Show();step()
assert.equal(app.page,'pause');assert.equal(s.time,time);assert.equal(s.waveLeft,waveLeft)
tap('resume')
playUntil(90,false)
assert.equal(app.page,'result');assert.equal(s.state,'lost')
assert.equal(s.player.hp,0);assert.equal(app.newRecord,true)
layout('home','play')
const first=score(s)
assert(first.seconds>1);assert(display().includes('刷新个人纪录'))
isolate(before)
s=begin('play')
for(let i=0;i<45;i++)step()
quit()
assert.deepEqual(saved().endlessBest,first,'较短的重试不应覆盖最长成绩')
isolate(before)
console.log('旧通关档可从首页和选关进入。无尽配装、暂停、后台冻结、自然失败、重试与短局保留旧纪录通过。')

boot()
assert.deepEqual(app.store.endlessBest,first)
s=begin()
const check=playUntil(193)
assert.equal(app.page,'battle','无尽模式应能超过三分钟')
assert.equal(s.wave,7)
assert.equal(check.names.size,7)
assert.equal(check.bosses.size,2)
assert.equal(s.endlessBossKills,2)
assert.deepEqual([...check.retaliations],[1,2])
assert(s.level>36&&s.kills>0)
assert.equal(s.timeUpgrades,10,'三分钟后依然应有存活奖励')
quit()
const best=score(s)
assert(best.seconds>first.seconds)
isolate(before)
boot();assert.deepEqual(app.store.endlessBest,best)
tap('play')
assert(!app.sim.endless)
assert.equal(app.sim.stage,before.run.current)
assert.deepEqual(app.sim.carry(),before.run.slots[before.run.current-1])
isolate(before)
console.log('两位首领登场与反扑通过，主动结束后刷新无尽纪录，波次 '+best.wave+'，存活 '+best.seconds+' 秒，击败 '+best.kills+'。重启后纪录保留，闯关配装、关卡进度与战绩独立。')

for(const kills of [0,9999]){
  const previous={seconds:7,wave:1,kills}
  data=JSON.stringify({...JSON.parse(fixture(true)),endlessBest:previous})
  boot();s=begin();playUntil(7.35);assert(s.kills>0&&s.kills<9999)
  quit()
  if(!kills)score(s)
  else assert.deepEqual(saved().endlessBest,previous)
  isolate(before)
}
const long={seconds:6001,wave:201,kills:10001}
data=JSON.stringify({...JSON.parse(fixture(true)),endlessBest:long})
boot()
assert(display().includes('1:40:01'),'百分钟存活时间显示不应回绕')
tap('endless');assert(numbers.some(n=>n.endsWith('1:40:01')))
tap('home');assert.deepEqual(saved().endlessBest,long)
console.log('同秒取击败数较高的成绩，百分钟纪录在重启后仍正确显示。')

// 存储接口抛错时，当前会话应还能查看成绩，后续手动写档时可以恢复。
data=fixture(true);const untouched=data
boot();s=begin()
playUntil(6)
const normalWrite=wx.setStorageSync
try{
  wx.setStorageSync=()=>{throw new Error('模拟微信本机存储写入失败')}
  quit()
  assert(display().includes('本机存档失败'),'存储失败时应明确提示')
  assert.equal(data,untouched)
  assert.equal(app.store.endlessBest.seconds,6)
}finally{wx.setStorageSync=normalWrite}
tap('sound');score(s)
boot();isolate(before)
assert.equal(app.store.endlessBest.seconds,6)
console.log('存储写入失败提示、临时成绩保留、重新写入与冷启动恢复通过。')
