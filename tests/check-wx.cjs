'use strict'
// 从打包后的小游戏入口启动。只模拟微信宿主、时间和手势，不修改成品模块或用户存档。
// 从项目根目录执行 node tests/check-wx.cjs，或附加工程路径参数检查源文件。
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs')
const game=path.resolve(process.argv[2]||path.join(__dirname,'../Mengzi-WeChat'))
const {checkHorde}=require('./skill-run.cjs')
const clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x))
const survivalTimes=[10,30,50,70,90,110,130,150,170]
const attacks=['plane','ball','bolt','speaker','star']
const defenses=['regen','leech','guard']
let app, key, frame, ms=8000, media, images, handlers, keyboardCalls=0, values={}, storageKey, seed=0x125566
const screenText=[],screenNumbers=[]
const clockText=seconds=>{
  const t=Math.max(0,Math.ceil(seconds))
  return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
}
const overlap=[]
Date.now=()=>ms
Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
global.requestAnimationFrame=f=>{frame=f}
const draw=()=>{}
function renderer(){
  return new Proxy({globalAlpha:1,createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
    drawImage(im,...args){assert(im);assert(args.every(Number.isFinite))},
    fillText(s,x,y,w){assert(Number.isFinite(x)&&Number.isFinite(y)&&(!w||Number.isFinite(w)));screenText.push(String(s))},
    save(){},restore(){},arc(x,y,r){assert(r>=0)}
  },{get(t,k){return k in t?t[k]:draw}})
}
function size(){return {windowWidth:852,windowHeight:393,pixelRatio:3,safeArea:{left:59,right:793,top:0,bottom:372}}}
function capsule(left,top=5){return {left,top,right:left+88,bottom:top+32,width:88,height:32}}
global.wx={createCanvas(){const ctx=renderer();return {width:1,height:1,getContext:()=>ctx}},
  getWindowInfo:size,getMenuButtonBoundingClientRect:()=>capsule(690),
  createImage(){return {set src(p){assert(fs.existsSync(path.join(game,p)),p);images.push(p);this.onload()}}},
  createInnerAudioContext(){
    const rec={playing:false,paused:true,currentTime:0,plays:0,onError(cb){this.error=cb},onEnded(cb){this.end=cb},
      play(){
        assert(!this.disposed);assert(fs.existsSync(path.join(game,this.src)),this.src)
        this.plays++
        // 音频适配器会捕获播放异常。在外层核对，防止同一帧内先播新曲再停旧曲时漏报。
        if(this.loop){
          const current=media.find(m=>m!==this&&m.loop&&m.playing)
          if(current)overlap.push(current.src+' 和 '+this.src)
        }
        this.playing=true;this.paused=false
      },
      pause(){this.playing=false;this.paused=true},stop(){this.pause();this.currentTime=0},
      destroy(){this.stop();this.disposed=true}}
    media.push(rec);return rec
  },
  setStorageSync(k,v){storageKey=k;values[k]=clone(v)},getStorageSync:k=>clone(values[k]),
  showKeyboard(){keyboardCalls++},
}
for(const id of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Show','Hide','WindowResize','AudioInterruptionBegin','AudioInterruptionEnd']){
  wx['on'+id]=fn=>handlers[id]=fn;wx['off'+id]=fn=>{if(handlers[id]===fn)delete handlers[id]}
}
function boot(){
  // 冷启动时只保留 wx 同步存储的序列化结果，丢弃上一局模块缓存、音频实例和帧回调。
  for(const key of Object.keys(require.cache))if(key.startsWith(game+path.sep))delete require.cache[key]
  app=frame=null;media=[];images=[];handlers={};screenText.length=0
  // 倒计时用像素矩形绘制，不经过 fillText。记录交给数字绘制器的值，仍由原函数绘图。
  const art=require(game+'/draw'),kit=art.drawKit
  art.drawKit=a=>{
    const d=kit(a),numbers=d.numbers
    return {...d,numbers(s,...args){screenNumbers.push(s);return numbers(s,...args)}}
  }
  const entry=require(game+'/app'), create=entry.createApp
  // 微信触控沿用 game.js 注册的真实事件。桌面键盘从同一个 createApp 的 bind 入口测试。
  entry.createApp=h=>create({...h,bind(input){key=input.key;h.bind(input)},rendered:a=>app=a})
  require(game+'/game.js')
  assert.equal(app.page,'start')
  assert.equal(app.store.name,'萌子','载入时应覆盖旧版角色名')
  const homeText=screenText.join('')
  for(const tip of ['健康游戏忠告','抵制不良游戏，拒绝盗版游戏。','注意自我保护，谨防受骗上当。',
    '适度游戏益脑，沉迷游戏伤身。','合理安排时间，享受健康生活。'])assert(homeText.includes(tip),'首页未绘制 '+tip)
  button('play')
  for(const id of ['cover','campus','class','library','lab','music','hall'])assert(images.includes('images/'+id+'.png'),id)
  const {stages,skills}=require(game+'/sim')
  for(const id of defenses)assert.equal(skills.find(a=>a.id===id)?.max,3,id+' 应有基础三级')
  assert.equal(stages.length,8)
  for(const st of stages){
    assert.equal(st.duration,180)
    assert.equal(st.waves,3)
    assert.deepEqual(st.targets.map(t=>t.at),[0,0,0])
    assert.equal(st.bossAt,120)
  }
}
function step(n=1,delta=32){
  for(let i=0;i<n;i++){
    ms+=delta
    for(const audio of media)if(audio.playing)audio.currentTime+=delta/1000
    screenText.length=screenNumbers.length=0;frame()
    if(app.sim)checkProgress(app.sim)
    checkMusic()
    if(app.page==='battle'&&screenText.length){
      const s=app.sim
      const text=compactText(screenText.join(''))
      const clock=clockText(180-s.time-(s.horde.final?1e-8:0))
      if(!s.overtime)assert(screenNumbers.includes(clock),'战斗倒计时应为 '+clock+'，实际 '+screenNumbers)
      else assert(text.includes(s.saved<3?'加时救援':s.horde.revenge?'加时反扑':'加时决战'),'倒计时结束后未提示加时任务，实际 '+text)
      if(s.horde.final>0){
        const seconds=Math.ceil(s.horde.final-1e-8)
        assert(text.includes('最后尸潮')&&screenNumbers.includes(clockText(seconds)),'最后尸潮时间未画在 HUD 上')
        records.get(s).final.add(seconds)
      }
      if(s.horde.revenge>0){
        const seconds=Math.ceil(s.horde.revenge-1e-8)
        assert(text.includes('反扑尸潮')&&screenNumbers.includes(String(seconds).padStart(2,'0')),'反扑尸潮时间未画在 HUD 上')
        records.get(s).revenge.add(seconds)
      }
      if(!app.introFx)checkObjective(s)
    }
  }
}
function checkMusic(){
  assert.equal(overlap.length,0,'战斗音乐出现重叠 '+overlap.join('、'))
  const tracks=media.filter(m=>m.loop&&m.playing)
  assert(tracks.length<=1,'同时播放多首背景音乐')
  if(app.store.mute||!['battle','choice'].includes(app.page)){
    assert.equal(tracks.length,0,app.page+' 页面仍在播放战斗音乐')
    return
  }
  const s=app.sim
  if(s.player.hp>0)assert.equal(s.lowHealth,s.player.hp*5<s.player.maxHp,'生命值恰好 20% 时不应切换紧张音乐')
  const song=s.lowHealth?'audio/pulse.mp3':s.boss||s.horde.active?'audio/showdown.mp3':'audio/recess.mp3'
  assert.equal(tracks[0]?.src,song,'第 '+s.stage+' 关 '+s.time.toFixed(2)+' 秒未正确切换背景音乐')
  if(s.boss&&app.introFx>0){
    assert(media.some(m=>m.src==='audio/boss.wav'&&m.plays),'首领登场音效未触发')
    records.get(s).introSong=true
  }
}
function until(test,label,n=2400,delta=88){
  for(let i=0;i<n&&!test();i++)step(1,delta)
  const s=app.sim
  assert(test(),label+' 超时，页面 '+app.page+(s?'，第 '+s.stage+' 关，状态 '+s.state+'，时间 '+s.time.toFixed(2)+'，救出 '+s.saved+' 人':''))
}
function contact(identifier,x,y){
  const {windowWidth:w,windowHeight:h}=wx.getWindowInfo()
  return w<h ? {identifier,clientX:w*(1-y/app.H),clientY:h*x/app.W} :
    {identifier,clientX:w*x/app.W,clientY:h*y/app.H}
}
function finger(id,type,x,y){
  handlers['Touch'+type]({changedTouches:[contact(id,x,y)]})
}
function button(id){
  const b=app.buttons.find(b=>b.id===id)
  assert(b,'页面 '+app.page+' 缺少按钮 '+id+'，现有 '+app.buttons.map(b=>b.id).join(','))
  return b
}
function safeButtons(ids){
  const buttons=ids.map(button),cap=wx.getMenuButtonBoundingClientRect()
  for(let i=0;i<buttons.length;i++){
    const b=buttons[i]
    assert(b.w>0&&b.h>0&&b.x>=app.L&&b.x+b.w<=app.W-app.R&&b.y>=app.T&&b.y+b.h<=app.H-app.B,
      app.page+' 的 '+b.id+' 超出安全区')
    const start=contact(1,b.x,b.y),end=contact(1,b.x+b.w,b.y+b.h)
    assert(Math.max(start.clientX,end.clientX)<=cap.left||Math.min(start.clientX,end.clientX)>=cap.right||
      Math.max(start.clientY,end.clientY)<=cap.top||Math.min(start.clientY,end.clientY)>=cap.bottom,
      app.page+' 的 '+b.id+' 被微信胶囊遮挡')
    for(const a of buttons.slice(0,i)){
      assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,a.id+' 与 '+b.id+' 触控区重叠')
    }
  }
  return buttons
}
function press(id,i=0){
  const b=button(id), x=b.x+b.w/2, y=b.y+b.h/2
  finger(i,'Start',x,y)
  return (kind='End')=>finger(i,kind,x,y)
}
function tap(id){
  press(id)()
  // 仅刷新页面，核对进场状态时尚未推进任何战斗帧。
  step(1,0)
}
function stroke(code){key(code,true,false);key(code,false,false)}
function saved(){
  const v=values[storageKey]
  assert(v,'微信存储尚未写入')
  return typeof v==='string'?JSON.parse(v):clone(v)
}
function runSaved(){
  const run=saved().run
  assert.deepEqual(run,clone(app.store.run),'内存关卡记录与微信存储不一致')
  return run
}
function loadout(s){
  // 从实际战斗状态核对入口，避免用 carry() 的结果反向验证同一个序列化函数。
  return clone({level:s.level,ranks:s.ranks,mastery:s.mastery,xp:s.xp,itemReward:s.itemReward||null})
}
const records=new WeakMap()
const itemIds=['heart','magnet','speed']
let protectedCard=false,claimed=0,hordeClaims=0
function checkProgress(s){
  checkHorde(s)
  // 分别按关内时钟和累计击败数验算，二者可在同一帧升级，也可在必杀结束后连续领取。
  let r=records.get(s)
  if(!r){
    const carry=app.store.run.slots[s.stage-1]
    r={xp:carry&&carry.progressType==='kills'?carry.xp:0,level:carry?carry.level:1,skills:0,items:0,last:null,times:[],killCards:0,
      visible:new Set(),kinds:new Set(),bossSeen:false,rescues:new Set(),waves:new Set(),
      final:new Set(),revenge:new Set(),down:null}
    records.set(s,r)
  }
  assert.equal(s.need,60)
  if(r.down!==null)assert.equal(s.bossDownAt,r.down,'首领击败时刻在后续战斗中被重置')
  else if(s.bossDefeated)r.down=s.bossDownAt
  assert(s.energy>=0&&s.energy<=300,'能量应保持在三格范围内')
  assert(Number.isSafeInteger(s.pending)&&s.pending>=0,'待领取技能数不合法')
  if(s.state==='lost')return
  const times=Math.min(survivalTimes.length,Math.floor((s.time+10+1e-8)/20))
  const total=r.xp+s.kills,kills=Math.floor(total/60)
  assert.equal(s.timeUpgrades,times,'存活奖励次数与关内时间不符')
  assert.equal(s.nextTimeUpgrade,survivalTimes[times]||0,'下一次存活奖励时刻错误')
  assert.equal(s.wave,Math.min(3,Math.floor(s.time/60)+1),'每波必须持续 60 秒')
  r.waves.add(s.wave)
  assert.equal(!!s.boss||s.bossDefeated,s.time>=120,'首领应在第 120 秒出现')
  assert.equal(s.rescued.length,s.saved)
  assert(s.saved>=r.rescues.size,'救援进度回退')
  while(r.rescues.size<s.saved){
    const person=s.rescued[r.rescues.size]
    assert(person.saved&&!r.rescues.has(person.name),'重复救援 '+person.name)
    r.rescues.add(person.name)
  }
  // 逐帧对照救援时刻。过门、暂停、选卡和离队都不能刷新另一人的剩余时间。
  const active=s.rescued.filter(t=>t.savedAt+30>s.time+1e-8)
  assert.equal(s.allies.length,active.length,'本关在队人数与 30 秒助战时限不符')
  for(const t of active){
    const a=s.allies.find(a=>a.id===t.id)
    assert(a&&a.scene===s.scene&&Math.abs(a.remaining-(t.savedAt+30-s.time))<1e-6,t.name+' 的房间或倒计时有误')
  }
  const extra=active.some(t=>t.id==='teacher2')?50:0
  assert.equal(s.player.maxHp,120+s.ranks.heart*25+s.mastery.heart*12+extra,'临时生命上限未随伙伴生效或撤销')
  assert(s.player.hp<=s.player.maxHp)
  let next=null,local=null
  for(const person of s.allTeachers){
    assert.equal(person.saved,r.rescues.has(person.name))
    if(person.saved)continue
    if(!next)next=person
    if(person.scene===s.scene)local=person
  }
  assert.equal(s.target,local||next,'应优先救本房间师生，其余按名单指引')
  assert.equal(s.teachers.length,local?1:0,'进入房间后应立即能救援，完成后不再重复出现')
  if(local)assert.equal(s.teachers[0],local)
  if(s.superTime>0){
    assert.equal(s.state,'playing','必杀演出结束前不应弹卡或结算')
  }
  if(s.state==='choice'){
    assert.equal(app.page,'choice')
    assert.equal(s.choices.length,3)
    assert.equal(new Set(s.choices.map(c=>c.id)).size,3)
    const text=compactText(screenText.join(''))
    const reason=s.choiceSource==='time'?'存活'+s.choiceAt+'秒奖励':
      s.choiceSource==='kill'?'击败60只丧尸奖励':'道具升级'
    assert(text.includes(reason),'选卡页面未显示「'+reason+'」')
    for(const c of s.choices)assert(screenText.includes(c.name),'选卡页面缺少 '+c.name)
    const kind=s.choiceKind
    if(kind==='skill'){
      assert(['time','kill'].includes(s.choiceSource),'技能奖励来源错误')
      if(s.stage===1)assert(s.choices.every(c=>attacks.includes(c.id)||defenses.includes(c.id)),'首关技能池混入其他道具')
      for(const c of s.choices)if(defenses.includes(c.id)){
        assert(c.name&&c.desc,'生存技能缺少名称或说明')
        if(c.advanced){
          assert.equal(s.ranks[c.id],3,'未满三级就出现生存技能进阶')
          assert.equal(c.tier,s.mastery[c.id]+1)
          assert(c.tier<=5,'生存技能已满进阶后仍出现在候选中')
        }else{
          assert.equal(c.max,3)
          assert.equal(c.level,s.ranks[c.id]+1)
        }
      }
      // 连续领取多张待选卡时等级保持不变。每弹一张卡，未弹出的待领数减少一张。
      const number=s.level-s.pending
      if(r.last!==number){
        if(s.stage===1&&!r.skills){
          assert(s.choices.some(c=>attacks.includes(c.id)),'首张卡缺少攻击技能')
          for(const id of ['regen','leech'])assert(s.choices.some(c=>c.id===id),'首张卡缺少 '+id)
        }
        r.skills++
        r.last=number
        r.source=s.choiceSource
        if(r.source==='time'){
          assert.equal(s.choiceAt,survivalTimes[r.times.length],'存活奖励遗漏或重复')
          r.times.push(s.choiceAt)
        }else r.killCards++
      }
      assert.equal(s.choiceSource,r.source,'重抽或停留期间技能来源改变')
      if(r.source==='time')assert.equal(s.choiceAt,r.times[r.times.length-1],'重抽或停留期间存活奖励时刻改变')
      else assert.equal(s.choiceAt,0)
    }else{
      assert.equal(kind,'item')
      assert.equal(s.choiceSource,'item')
      assert.equal(s.choiceAt,0)
      assert.equal(s.pending,0,'技能卡应当在首关额外道具之前领完')
      assert.equal(s.stage,1,'只有第一关结算可以触发道具卡')
      assert(s.bossDefeated&&s.saved===3&&s.time>=s.duration,'本关未完成就触发道具卡')
      assert.deepEqual(s.choices.map(c=>c.id).sort(),itemIds)
      if(r.last!=='item')r.items++
      r.last='item'
      assert.equal(r.items,1,'道具卡重复出现')
    }
  }else r.last=null
  assert(r.times.length<=times&&r.killCards<=kills,'发放了尚未达到条件的技能')
  assert.equal(s.level,r.level+times+kills,'等级应叠加本关存活奖励与击败奖励')
  assert.equal(s.level,r.level+r.skills+s.pending,'等级变化、技能选择次数和待领取数不符')
  assert.equal(s.xp,total%60,'存活奖励不应改变击败进度')
  // 单次群攻可能跨过两档，所有整档都应立即计入等级和待选数。
  assert(s.xp>=0&&s.xp<60,'击败 60 只后进度未及时折算')
  if(s.state==='won'){
    assert.deepEqual(r.times,survivalTimes,'过关未领取所有存活奖励')
    assert.equal(r.killCards,kills,'击败奖励漏发或重复')
    assert.equal(r.items,s.stage===1?1:0,'首关道具奖励次数不符')
    assert.equal(s.pending,0,'通关时仍有待领取的技能')
  }
}
const compactText=value=>String(value).replace(/\s+/g,'')
function checkObjective(s){
  // 只认实际交给画布的任务文案，不能只检查状态中是否存在引导对象。
  const task=require(game+'/sim').objective(s)
  const text=compactText(screenText.join('')),r=records.get(s)
  if(s.nextTimeUpgrade)assert(text.includes('再存活'+Math.ceil(s.nextTimeUpgrade-s.time)+'秒升级'),'缺少存活升级倒计时')
  else assert(!text.includes('秒升级'),'最后一张存活卡后仍在倒计时')
  assert(text.includes('击败'+s.xp+'/60升级'),'战斗画面击败升级进度错误')
  const timers=screenText.filter(v=>/^\d+秒$/.test(v))
  assert.deepEqual(timers,s.allies.map(a=>Math.max(1,Math.ceil(a.remaining-1e-8))+'秒'),'战斗画面各伙伴剩余时间或排列次序错误')
  assert(screenText.includes(Math.floor(s.energy/100)+'/3'),'战斗画面必杀次数错误')
  assert(screenText.includes(s.energy===300?'已满':s.energy%100+'%'),'必杀下一格进度错误')
  assert.notEqual(task.kind,'prepare','救援不应再等倒计时')
  assert.equal(task.person,s.target)
  if(s.target)assert.equal(task.kind,'rescue')
  if(task.kind==='survive')assert(task.title.includes(clockText(120-s.time)),'首领倒计时错误')
  if(s.lowHealth)assert(screenText.includes('生命告急'),'进入低血量时未显示生命告急')
  for(const part of [task.title,task.detail]){
    if(!part||!text.includes(compactText(part))){
      assert.fail('第 '+s.stage+' 关 '+s.time.toFixed(2)+' 秒未绘制任务提示「'+part+'」，本帧文本 '+text.slice(-270))
    }
  }
  r.kinds.add(task.kind)
  if(task.person&&text.includes(task.person.name))r.visible.add(task.person.name)
  if(s.boss&&text.includes(s.bossName))r.bossSeen=true
}
function briefing(stage){
  assert.equal(app.page,'briefing','开战前应先显示任务卡')
  const s=app.sim,sim=require(game+'/sim'),spec=sim.stages[stage-1],text=compactText(screenText.join(''))
  assert.equal(s.stage,stage)
  safeButtons(['home','deploy'])
  assert(!app.buttons.some(b=>['attack','special','dash','pause'].includes(b.id)),'任务卡背后仍可触发战斗操作')
  const moments=['先救这位','已在现场','剩01:00']
  assert.equal(text.split('已在现场').length-1,2,'另外两位师生应可以直接救援')
  const goals=['救出'+spec.targets.length+'位师生','存活3分钟','击退'+spec.bossName,'每人助战30秒','撤离后加成结束','最后20秒','反扑10秒']
  for(const value of [spec.name,...spec.targets.map(t=>t.name),...moments,...goals,sim.objective(s).detail,'开始行动']){
    assert(text.includes(compactText(value)),'第 '+stage+' 关任务卡缺少「'+value+'」，实际文案 '+text)
  }
  assert.equal(s.time,0);assert.equal(s.strikes,0);assert.equal(s.kills,0);assert.equal(s.saved,0)
}
function deploy(stage,shortcut){
  briefing(stage)
  const s=app.sim,entry=loadout(s),hp=s.player.hp
  stroke('KeyJ');stroke('KeyK');stroke('KeyL')
  step(12,80)
  briefing(stage)
  assert.equal(s.player.hp,hp);assert.deepEqual(loadout(s),entry)
  if(shortcut){stroke(shortcut);step(1,0)}
  else tap('deploy')
  assert.equal(app.page,'battle')
  assert.equal(app.sim,s,'开始行动时重新创建了关卡')
  assert.equal(s.time,0);assert.equal(s.player.cd,0)
  assert(!app.joy&&!app.attackHeld)
}
function checkPause(){
  assert.equal(app.page,'pause')
  safeButtons(['resume','sound','quit'])
  const s=app.sim,task=require(game+'/sim').objective(s),text=compactText(screenText.join(''))
  const remaining=Math.max(0,Math.ceil(s.duration-s.time))
  const countdown=remaining?'剩余'+clockText(remaining):'已存活3分钟'
  const bossStatus=s.bossDefeated?'已击退':s.boss?'迎战中':'剩01:00'
  const survival=s.nextTimeUpgrade?'再存活'+Math.ceil(s.nextTimeUpgrade-s.time)+'秒升级':'存活奖励已领齐'
  const charged=s.energy===300?'蓄能已满':'下一格'+s.energy%100+'%'
  for(const [seconds,kind] of [[s.horde.final,'最后尸潮'],[s.horde.revenge,'反扑尸潮']]){
    if(seconds>0)assert(text.includes(kind+Math.ceil(seconds-1e-8)+'秒'),'暂停页未说明 '+kind+' 剩余时间')
  }
  assert.equal(text.split('待救援').length-1,3-s.saved)
  assert.equal(text.split('助战剩').length-1,s.allies.length)
  // 暂停时背景战场还有“某某已撤离”的浮字，卡片状态按单个文本核对。
  assert.equal(screenText.filter(t=>t==='已撤离').length,s.saved-s.allies.length)
  assert.equal(screenText.filter(t=>t==='已获救').length,s.saved-s.allies.length)
  for(const t of s.rescued){
    const a=s.allies.find(a=>a.id===t.id)
    const status=a?'助战剩'+Math.ceil(a.remaining-1e-8)+'秒':'已撤离'
    assert(text.includes(status+t.name+(a?a.skill.name:'已获救')),t.name+' 暂停卡状态、倒计时或助战技能不符')
  }
  for(const part of [task.title,task.detail,...s.allTeachers.map(t=>t.name),s.bossName,bossStatus,countdown,'救出'+s.saved+'/3',
    '存活奖励'+s.timeUpgrades+'/9',survival,'再击败'+(60-s.xp)+'只升级','必杀'+Math.floor(s.energy/100)+'/3',charged]){
    assert(text.includes(compactText(part)),'暂停任务进度缺少「'+part+'」')
  }
}
function entryCheck(stage,expected){
  deploy(stage)
  const s=app.sim, sim=require(game+'/sim')
  assert.equal(s.stage,stage)
  assert.equal(s.scene,sim.stages[stage-1].start)
  assert.equal(s.state,'playing')
  assert.deepEqual(loadout(s),loadout(expected),'第 '+stage+' 关入口配装或击败余数不一致')
  if(stage>1){
    assert.equal(expected.progressType,'kills')
    assert(itemIds.includes(s.itemReward),'未继承首关道具奖励')
  }
  assert.equal(s.player.hp,s.player.maxHp)
  assert.equal(s.player.maxHp,sim.create({stage,carry:expected,seed:9}).player.maxHp,'临时生命加成未清除')
  assert.equal(s.time,0);assert.equal(s.kills,0);assert.equal(s.combo,0);assert.equal(s.energy,0)
  assert.equal(s.pending,0)
  assert.equal(s.timeUpgrades,0);assert.equal(s.nextTimeUpgrade,10)
  assert.equal(s.saved,0);assert.equal(s.rerolls,1);assert.equal(s.boss,null)
  assert.deepEqual(s.allies,[]);assert.deepEqual(s.rescued,[])
  assert(s.allTeachers.every(t=>!t.saved))
  assert.equal(app.store.run.current,stage)
  assert.equal(s.strikes,0);assert.equal(s.nextStrike,1);assert(!app.attackHeld)
  for(const id of ['attack','special','dash'])button(id)
  assert(!app.buttons.some(b=>b.id==='auto'))
}
function stageButtons(unlocked=8){
  assert.equal(app.page,'record')
  for(let i=1;i<=8;i++){
    if(i<=unlocked)button('stage'+i)
    else assert(!app.buttons.some(b=>b.id==='stage'+i),'未解锁的第 '+i+' 关不能点击')
  }
}
function resumeFromStorage(stage,run,expected){
  boot()
  assert.deepEqual(clone(app.store.run),run,'冷启动未恢复本地记录')
  assert.equal(app.store.name,'萌子')
  assert.equal(app.store.look.gender,1)
  tap('play')
  if(stage===1){assert.equal(app.page,'story');tap('skip')}
  entryCheck(stage,expected)
}
function failAndRetry(stage,expected){
  const before=runSaved(),old=app.sim
  playTouch(true)
  assert.equal(app.page,'choice','等待本关升级')
  if(stage!==7||!old.choices.some(c=>c.advanced)){
    tap('reroll');assert.equal(old.rerolls,0)
  }
  let i=old.choices.findIndex(c=>c.advanced)
  for(let k=0;stage===7&&i<0&&k<3;k++){
    selectCard()
    playTouch(true)
    assert.equal(app.page,'choice','等待进阶选项')
    i=old.choices.findIndex(c=>c.advanced)
  }
  if(i<0)selectCard()
  else tap('skill'+i)
  const upgraded=loadout(old)
  assert(upgraded.level>expected.level)
  assert.notDeepEqual([upgraded.ranks,upgraded.mastery],[expected.ranks,expected.mastery])
  if(stage===7)assert.notDeepEqual(upgraded.mastery,expected.mastery,'第七关应实际选中精通升级')
  assert.deepEqual(runSaved(),before,'本关升级提前覆盖了入口存档')
  // 仅注入死亡条件，不直接设 state、调用结算、选择下一关或改写存档。
  old.player.hp=0
  until(()=>app.page==='result','等待失败结算',20)
  assert.equal(old.state,'lost')
  assert.deepEqual(runSaved(),before,'失败覆盖了关卡入口或通关记录')
  assert(!before.cleared[stage-1])
  tap('play')
  assert.notEqual(app.sim,old)
  entryCheck(stage,expected)
  assert.deepEqual(runSaved(),before,'重试重复结算了击败进度或首关道具')
  console.log('第 '+stage+' 关回滚通过。注入生命归零前等级 '+upgraded.level+'，重试恢复 '+expected.level+' 级、击败进度 '+expected.xp+'/60，技能、道具与进阶一致。')
}
function claimItem(s,preferred){
  const before=loadout(s),cards=clone(s.choices),time=s.time
  assert(!s.itemReward,'重复触发首关道具卡')
  assert(!app.buttons.some(b=>b.id==='reroll'),'道具卡中不应出现重抽按钮')
  assert.equal(app.store.run.current,1)
  stroke('KeyR');step(18)
  assert.equal(app.page,'choice')
  assert.equal(s.time,time)
  assert.deepEqual(clone(s.choices),cards,'道具卡不应重抽')
  const index=preferred?cards.findIndex(c=>c.id===preferred):require('./skill-run.cjs').pick(s)
  const id=cards[index].id
  tap('skill'+index)
  before.ranks[id]++
  before.itemReward=id
  assert.deepEqual(loadout(s),before,'道具卡应只强化所选道具，不能增加等级或重置击败进度')
  assert.equal(s.carry().itemReward,id)
  console.log('第一关结算选中'+cards[index].name+'，道具强化一次，等级仍为 '+s.level+'，击败进度 '+s.xp+'/60。')
}
function selectCard(item){
  const {pick}=require('./skill-run.cjs')
  const s=app.sim, old=s.rerolls
  if(s.choiceKind==='item')return claimItem(s,item)
  const index=pick({...s,reroll:()=>{tap('reroll');return true}})
  chooseSkill(old!==s.rerolls?pick(s):index)
}
function chooseSkill(index){
  const s=app.sim,c=s.choices[index],before=loadout(s),time=s.time
  assert.equal(s.choiceKind,'skill')
  before[c.advanced?'mastery':'ranks'][c.id]++
  tap('skill'+index)
  assert.equal(s.time,time,'选卡操作推进了战斗时间')
  assert.deepEqual(loadout(s),before,'选卡应只强化所选技能一次，且保留等级与击败余数')
}
const supers=new Set()
function checkPending(s){
  if(app.page!=='battle'||app.introFx||!s.pending)return
  const pending=s.pending,level=s.level
  if(s.superTime>0){
    if(protectedCard)return
    stroke('KeyU');step(1,0)
    assert.equal(app.page,'battle','必杀演出被快捷键打断')
    assert.equal(s.pending,pending)
    if(app.buttons.some(b=>b.id==='upgrade')){
      tap('upgrade')
      assert.equal(app.page,'battle','必杀演出被领取按钮打断')
      assert.equal(s.pending,pending)
    }
    protectedCard=true
    return
  }
  safeButtons(['attack','special','dash','pause','upgrade'])
  const at=s.time,left=clone(s.horde)
  tap('upgrade')
  assert.equal(app.page,'choice','未能主动领取待选卡')
  assert.equal(s.choiceKind,'skill')
  assert.equal(s.pending,pending-1)
  assert.equal(s.level,level,'领取已升级技能不应再次增加等级')
  if(left.active){
    assert.equal(s.time,at)
    assert.deepEqual(s.horde,left,'领取技能时尸潮时间发生变化')
    hordeClaims++
  }
  claimed++
}
// 用两根手指模拟左手走位、右手连点出招。技能选择和重抽一律点画面中的按钮。
function playTouch(stopAtChoice=false,item,mode){
  const {play}=require('./skill-run.cjs')
  let prev,untilTime=0,scene,attackAt=0
  for(let j=0;j<30*(app.sim.duration*1.4+30)&&app.page!=='result';j++){
    const s=app.sim
    if(typeof mode==='function'&&app.page==='battle'&&mode(s))break
    if(mode==='overtime'&&s.overtime&&app.page==='battle')break
    checkPending(s)
    if(app.page==='choice'){
      if(stopAtChoice)break
      selectCard(item)
    }
    if(mode==='energy'&&s.energy===300&&app.page==='battle'&&!app.introFx)break
    if(mode==='beforeBoss'&&s.time>=119.35&&app.page==='battle')break
    if(app.page==='battle' && !app.introFx && (s.time>=untilTime||s.scene!==scene)){
      // 加时测试只让走位脚本忽略救人路线，不更改游戏中的目标或战斗计时。
      const u=play(mode==='overtime'?{...s,target:null,route:null}:s,prev)
      prev=u;untilTime=s.time+0.125;scene=s.scene
      if(!app.joy)finger(22,'Start',180,235)
      finger(22,'Move',180+48*u.x,235+48*u.y)
      if(u.dash)press('dash')()
      if(u.ultimate&&mode!=='energy'){
        const id=['KeyL','KeyE'][supers.size]||'special'
        if(id==='special')press(id)()
        else stroke(id)
        if(!supers.has(id)){
          until(()=>s.superTime>0,'触发必杀 '+id,8,1000/30)
          assert.equal(app.page,'battle','必杀未完整开始就被选卡打断')
          supers.add(id)
        }
      }
    }
    if(app.page==='battle'&&!app.introFx&&s.time>=attackAt&&s.strikeCD<.08){
      press('attack')()
      attackAt=s.time+.19
    }
    const fighting=app.page==='battle'
    step(1,1000/30)
    if(fighting&&s.horde.active)assert.notEqual(app.page,'choice','尸潮中的升级不应自动弹窗')
  }
  finger(22,'End',180,235)
  assert(!app.joy&&!app.attackHeld)
}
function complete(stage){
  const sim=require(game+'/sim'), spec=sim.stages[stage-1], before=clone(app.store.run)
  playTouch()
  for(let retry=1;app.sim.state==='lost'&&retry<=6;retry++){
    assert.equal(app.sim.player.hp,0)
    assert.deepEqual(runSaved(),before,'战斗失败改写了入口存档')
    tap('play')
    entryCheck(stage,before.slots[stage-1]||sim.recommended(stage))
    console.log('第 '+stage+' 关触控挑战重试第 '+retry+' 次。')
    playTouch()
  }
  const s=app.sim
  assert.equal(s.state,'won','第 '+stage+' 关挑战未通关')
  assert.equal(s.saved,spec.targets.length)
  assert.equal(s.bossDefeated,true);assert(s.time>=spec.duration)
  assert.equal(s.bossName,spec.bossName)
  assert.equal(s.stage,stage)
  const hud=records.get(s)
  assert.deepEqual([...hud.final],Array.from({length:20},(_,i)=>20-i),'最后 20 秒应在战斗画面完整显示')
  assert.deepEqual([...hud.revenge],Array.from({length:10},(_,i)=>10-i),'击退首领后应在战斗画面显示反扑剩余 10 秒')
  assert.deepEqual([...hud.waves],[1,2,3])
  assert.equal(hud.rescues.size,3)
  for(const person of spec.targets)assert(hud.visible.has(person.name),'第 '+stage+' 关战斗未提示 '+person.name)
  assert(hud.bossSeen,'第 '+stage+' 关未显示首领姓名')
  assert(hud.introSong,'第 '+stage+' 关出场时未切换首领音乐')
  assert(hud.kinds.size>=3,'第 '+stage+' 关任务未随战斗进度更新')
  const run=runSaved()
  assert.equal(run.cleared[stage-1],true)
  assert.equal(run.current,Math.min(8,stage+1))
  for(let i=0;i<stage;i++){
    assert.equal(run.cleared[i],true)
    assert.deepEqual(run.slots[i],before.slots[i],'通关后旧入口存档被覆盖')
  }
  const carry=clone(s.carry())
  assert.equal(carry.progressType,'kills')
  assert.deepEqual(loadout(carry),loadout(s),'过关保存应完整继承技能、道具和击败余数')
  if(stage<8)assert.deepEqual(run.slots[stage],carry,'下一关入口不是本关结算配装')
  else {assert.equal(run.slots.length,8);assert.equal(run.cleared.filter(Boolean).length,8)}
  assert(s.strikes>0)
  console.log('第 '+stage+' 关「'+spec.name+'」完成，救出 '+s.saved+' 人，击败 '+s.kills+' 只，存活升级 '+hud.times.length+' 次，击败升级 '+hud.killCards+' 次，等级 '+s.level+'，余 '+s.xp+'/60。')
  return carry
}

function manualInput(){
  const s=app.sim
  stroke('KeyF');step(19)
  assert.equal(s.strikes,0);assert.equal(s.kills,0)
  assert(!s.shots.some(q=>q.type!=='orb'),'未出招却触发了主动技能')
  finger(12,'Start',159,318);finger(12,'Move',201,318);step(6)
  assert(s.player.x>0&&s.strikes===0&&!s.kills,'移动时不应自动出招')
  const up=press('attack',13)
  step(12)
  assert.equal(s.strikes,1,'长按只能出一招')
  assert(app.attackHeld&&app.joy.i===12&&s.nextStrike===2)
  up()
  assert(!app.attackHeld&&app.joy.i===12)
  // 两个短触点在下一战斗帧之前完成。动作冷却结束后每个输入应只消费一次。
  press('attack')();press('attack')()
  until(()=>s.strikes===2,'触控回旋踢',12,32)
  assert.equal(s.player.stage,2);assert.equal(s.nextStrike,3)
  until(()=>s.strikes===3,'触控震地',12,32)
  assert.equal(s.player.stage,3);assert.equal(s.nextStrike,1)
  until(()=>s.saved===1,'首名老师救援',70,32)
  assert(app.thanksTime>0)
  assert(screenText.includes('萌子，老师太感动了！'),'救援台词应称呼萌子')
  tap('dash');step(4);assert(s.player.cd>3)
  assert.equal(app.joy.i,12)
  finger(12,'Move',139,272)
  assert(app.joy.dx<0&&app.joy.dy<0)
  finger(12,'End',139,272)
  assert(!app.joy)
  const cancelled=press('attack',14)
  cancelled('Cancel')
  step(20)
  assert(!app.attackHeld&&s.strikes===3,'已取消触点仍然出招')
  const stale=press('attack',14)
  handlers.Hide();step(2);handlers.Show();step()
  checkPause()
  const pausedAt=s.time
  step(18,80);assert.equal(s.time,pausedAt,'暂停中仍推进战斗')
  assert(!app.buttons.some(b=>b.id==='auto'))
  tap('resume');stale();step(10)
  assert(s.time>pausedAt,'继续游戏后未恢复战斗时间')
  assert(!app.attackHeld&&s.strikes===3,'恢复游戏后误触发了切后台前的出招')
  key('KeyJ',true,false)
  step(12);key('KeyJ',true,true);step(12)
  assert(s.strikes===4&&app.attackHeld,'J 键重复事件不应连发')
  key('KeyJ',false,false)
  assert(!app.attackHeld)
  stroke('KeyJ');step(2)
  assert.equal(s.strikes,5)
  stroke('KeyJ');stroke('KeyP');step()
  assert.equal(app.page,'pause')
  stroke('KeyP');step(20)
  assert.equal(s.strikes,5,'暂停前缓存的出招被带到了恢复后的战斗')
  console.log('触控与键盘通过。走位不出招，长按不连发，三连点、双指走位和冲刺、取消触点、后台恢复与暂停清理正常。')
}

function idleUntilDefeat(limit){
  for(let i=0;i<limit&&app.page!=='result';i++){
    if(app.page==='choice'){
      assert.equal(app.sim.choiceSource,'time')
      chooseSkill(app.sim.choices.findIndex(c=>attacks.includes(c.id)))
    }else step(1,60)
  }
  assert.equal(app.page,'result','站立不动应被追兵击败')
  assert.equal(app.sim.state,'lost')
  assert.equal(app.sim.strikes,0)
}

// 故意逆着初始指引先去教室、再去走廊，最后才回操场救语文老师。
// 全程只拖动摇杆和点击界面，不传送角色，不更改战斗时钟或伤害。
function earlyRescue(){
  values={};boot();tap('play');tap('skip');deploy(1)
  const s=app.sim,before=runSaved(),[first,second,third]=s.allTeachers
  function walk(dest,arrived){
    finger(41,'Start',155,229)
    for(let i=0;i<180&&!arrived();i++){
      assert.equal(app.page,'battle')
      const dx=dest.x-s.player.x,dy=dest.y-s.player.y,d=Math.hypot(dx,dy)||1
      finger(41,'Move',155+dx*44/d,229+dy*44/d)
      step()
      while(app.page==='choice')selectCard()
    }
    finger(41,'End',155,229)
    assert(arrived(),'未能走到 '+(dest.name||dest.to))
  }
  const enter=scene=>walk(s.exits.find(d=>d.to===scene),()=>s.scene===scene)
  function rescue(person){
    assert.equal(s.target,person,'没有优先引导救援当前房间的师生')
    walk(person,()=>person.saved)
    assert.equal(s.rescued[s.rescued.length-1],person)
    assert(app.thanksTime>0)
    return s.time
  }
  function inspectPause(){
    const elapsed=s.time,count=s.saved
    tap('pause');checkPause();step(18,85);checkPause()
    assert.equal(s.time,elapsed);assert.equal(s.saved,count)
    tap('resume')
  }
  enter(second.scene)
  const studentAt=rescue(second)
  assert(studentAt<22&&!first.saved)
  inspectPause()
  enter(third.scene)
  const teacherAt=rescue(third)
  assert(teacherAt<44&&!first.saved)
  enter(second.scene)
  walk(second,()=>Math.hypot(second.x-s.player.x,second.y-s.player.y)<6)
  assert.equal(s.saved,2)
  assert.equal(s.target,first)
  assert.equal(s.teachers.length,0,'重返教室后已救同学重复出现')
  enter(first.scene)
  const allAt=rescue(first)
  assert.equal(s.saved,3)
  assert.equal(require(game+'/sim').objective(s).kind,'survive')
  inspectPause()
  assert.deepEqual(runSaved(),before)
  idleUntilDefeat(600)
  assert.equal(s.state,'lost')
  assert.deepEqual(runSaved(),before)
  tap('play');entryCheck(1,require(game+'/sim').recommended(1))
  assert.equal(app.sim.target,app.sim.allTeachers[0])
  console.log('首关乱序救援通过。第 '+studentAt.toFixed(1)+' 秒救出'+second.name+'，第 '+teacherAt.toFixed(1)+' 秒救出'+third.name+'，重返教室没有重复救援。第 '+allAt.toFixed(1)+' 秒救齐，失败重试后恢复初始名单和 03:00。')
}

function overtimePause(){
  values={};boot();tap('play');tap('skip');deploy(1)
  const s=app.sim,before=runSaved()
  tap('pause');checkPause()
  assert(compactText(screenText.join('')).includes('剩余03:00'))
  tap('resume')
  playTouch(false,undefined,'overtime')
  assert.equal(app.page,'battle','应在倒计时结束且救援未完成时进入加时')
  assert(s.saved<3&&s.overtime&&s.time>=180&&s.time<180.1)
  const elapsed=s.time
  tap('pause');checkPause();step(18,85);checkPause()
  assert.equal(s.time,elapsed)
  assert.deepEqual(runSaved(),before)
  tap('resume');step(2)
  assert(s.time>elapsed&&s.overtime)
  console.log('三分钟倒计时结束后，救援未完成时进入加时，暂停显示已存活 3 分钟，继续后时间恢复。')
}

// 只用摇杆、按键与选卡先救齐三人，再依次停在三人、两人、一人、无人助战的时刻。
function timedAssist(){
  values={};boot();tap('play');tap('skip');deploy(1)
  const s=app.sim,before=runSaved()
  for(let count=3;count>=0;count--){
    playTouch(false,undefined,x=>x.saved===3&&x.allies.length===count)
    assert.equal(app.page,'battle')
    assert.equal(s.saved,3)
    assert.equal(s.allies.length,count)
    assert.equal(s.target,null)
    assert.deepEqual(s.allies.map(a=>a.id),s.rescued.slice(3-count).map(t=>t.id))
    const remaining=s.allies.map(a=>a.remaining),elapsed=s.time
    tap('pause');checkPause();step(22,85);checkPause()
    assert.equal(s.time,elapsed)
    assert.deepEqual(s.allies.map(a=>a.remaining),remaining,'暂停消耗了助战时间')
    assert.deepEqual(runSaved(),before,'伙伴撤离改写了关卡入口存档')
    tap('resume')
  }
  console.log('三名伙伴依次助战满 30 秒后离队，暂停冻结各自倒计时，撤离后仍保留 3/3 救援进度。')
}

// 走完整个第一关，分别在两段尸潮时打开暂停，不改血量、首领或计时器。
function hordePause(){
  values={};boot();tap('play');tap('skip');deploy(1)
  const s=app.sim, before=runSaved(), paused=new Set(), prior=hordeClaims
  const snapshot=()=>[s.time,s.bossDownAt,clone(s.horde),s.player.hp,s.kills,s.enemies.length]
  while(paused.size<2){
    playTouch(false,undefined,x=>['final','revenge'].some(k=>x.horde[k]>0&&!paused.has(k)))
    assert.equal(app.page,'battle','未在战斗中实际遇到两种尸潮')
    assert(s.horde.active)
    for(const k of ['final','revenge'])if(s.horde[k]>0)paused.add(k)
    const at=snapshot()
    tap('pause');checkPause();step(24,91);checkPause()
    assert.deepEqual(snapshot(),at,'暂停期间尸潮倒计时或丧尸数量变化')
    assert.deepEqual(runSaved(),before,'尸潮期间尚未过关，不应写入下一关存档')
    tap('resume')
    assert.deepEqual(snapshot(),at)
  }
  complete(1)
  assert(hordeClaims>prior,'没有实际验证尸潮中手动领取技能')
  for(const src of ['audio/swarm.wav','audio/countdown.wav']){
    assert(media.some(clip=>clip.src===src&&clip.plays>0),'未播放 '+src)
  }
  console.log('两轮尸潮的逐秒倒计时、暂停冻结、音乐、来袭与倒数提示音、延迟奖励均通过。')
}

// 只靠手动出招与拾取积气，直到满三格，再连续使用三次。演出结束前不能重复扣费。
function energyBank(){
  values={};boot();tap('play');tap('skip');deploy(1)
  const s=app.sim
  playTouch(false,undefined,'energy')
  assert.equal(app.page,'battle')
  assert.equal(s.energy,300,'暂缓施放必杀后未能蓄满三格能量')
  tap('pause');checkPause();step(20);tap('resume')
  assert.equal(s.energy,300)
  const charges=[]
  for(let i=0;i<3;i++){
    const before=s.energy
    assert.equal(Math.floor(before/100),3-i)
    press('special')();step(1,16)
    assert(s.superTime>0,'点按必杀后未立即释放')
    assert.equal(s.energy,before-100,'单次必杀应恰好消耗一格')
    charges.push(s.energy)
    press('special')();step(1,16)
    assert(s.energy>=before-100,'必杀演出期间重复扣除了能量')
    until(()=>s.superTime===0,'必杀演出结束',80,20)
    checkPending(s)
    while(app.page==='choice')selectCard()
  }
  assert(s.energy<100)
  const remaining=s.energy
  press('special')();step(1,16)
  assert.equal(s.superTime,0,'不足一格仍可施放必杀')
  assert(s.energy>=remaining)
  console.log('自然蓄满三格后连续点按释放三次，每次消耗 100，剩余能量依次为 '+charges.join('、')+'，第四次未能释放。')
}

function secondStageFixture(adjust){
  values={};boot();tap('play')
  const slot=clone(require(game+'/sim').recommended(2))
  adjust(slot)
  const store=saved()
  store.run={current:2,slots:[null,slot],cleared:[true]}
  values[storageKey]=JSON.stringify(store)
  boot();tap('play');deploy(2)
  assert.deepEqual(loadout(app.sim),loadout(slot))
  return slot
}

// 模拟带着 59/60 进度进入第二关。先停在救援圈外，再于第 10 秒跨进圈内，
// 利用救援冲击波后接普攻让击败与存活奖励同帧触发。不修改战斗状态或时钟。
function simultaneousChoices(){
  const slot=secondStageFixture(carry=>{carry.xp=59})
  const s=app.sim,p=s.player,target=s.target,level=s.level
  function approach(){
    const angle=Math.atan2(target.y-p.y,target.x-p.x)
    finger(56,'Start',140,234)
    finger(56,'Move',140+52*Math.cos(angle),234+52*Math.sin(angle))
  }
  approach()
  until(()=>Math.hypot(target.x-p.x,target.y-p.y)<target.r+2,'停在救援圈边缘',210,10)
  finger(56,'End',140,234)
  until(()=>s.time>=9.94,'等待第 10 秒前最后一帧',210,50)
  step(1,9999-s.time*1000)
  assert(s.time<10&&s.time>9.998&&s.xp===59&&s.saved===0&&s.level===level)
  approach();press('attack')();step(1,16);finger(56,'End',140,234)
  assert.equal(s.saved,1)
  assert.equal(s.level,level+2)
  assert.equal(s.pending,1)
  assert.equal(s.xp,s.kills-1)
  const elapsed=s.time,xp=s.xp,source=[]
  for(let i=0;i<2;i++){
    assert.equal(app.page,'choice')
    source.push(s.choiceSource)
    step(20)
    chooseSkill(0)
    assert.equal(s.time,elapsed)
    assert.equal(s.xp,xp)
    assert.equal(s.level,level+2)
  }
  assert.deepEqual(source.sort(),['kill','time'])
  assert.equal(s.pending,0);assert.equal(s.nextTimeUpgrade,30)
  assert.equal(app.page,'battle')
  assert.deepEqual(runSaved().slots[1],slot)
  console.log('第 10 秒救援接普攻同时获得击败与存活奖励，两张技能卡依次领取，等级增加 2，击败余数保留。')
}

// 使用同一随机序列载入不同配装的第二关入口，比较同一只敌人的首次伤害。
// 再让受伤角色站到第 6 秒并连点出招，同时核对实际生命与画面上的治疗数字。
function defenseMechanics(){
  const startSeed=0x125566
  function firstDamage(rank,tier){
    seed=startSeed
    secondStageFixture(slot=>{
      for(const id of defenses){
        slot.level+=rank+tier-slot.ranks[id]-slot.mastery[id]
        slot.ranks[id]=rank;slot.mastery[id]=tier
      }
    })
    const p=app.sim.player
    until(()=>p.hp<p.maxHp,'等待第一次受击',220,16)
    return p.maxHp-p.hp
  }
  const unguarded=firstDamage(0,0)
  for(const [rank,tier,reduction,regen,leech] of [[1,0,8,3,3],[2,0,14,5,5],[3,0,20,8,7],[3,5,30,13,12]]){
    assert.equal(firstDamage(rank,tier),Math.round(unguarded*(100-reduction)/100),'护身符减伤比例错误')
    const s=app.sim,p=s.player
    until(()=>s.time>=5.97,'等待自动回血',410,16)
    const hp=p.hp
    step(1,32)
    assert.equal(p.hp,hp+regen,'第 6 秒自动回血数值错误')
    assert(screenText.includes('回血 +'+regen),'自动回血未显示治疗数字')
    until(()=>p.maxHp-p.hp>=leech,'等待生命缺口达到完整吸血量',105,16)
    let drained=false,heal=''
    for(let i=0;i<220&&!drained;i++){
      if(!s.strikeCD)press('attack')()
      const previous=p.hp
      step(1,16)
      heal=screenText.find(t=>t.startsWith('吸血 +'))||heal
      if(screenText.includes('吸血 +'+leech)){
        assert.equal(p.hp,previous+leech,'吸血未实际增加对应的生命值')
        drained=true
      }
    }
    assert(drained,'手动连击未触发预期吸血，技能 '+rank+'+'+tier+'，生命 '+p.hp+'/'+p.maxHp+'，连击 '+s.combo+'，提示 '+heal)
  }
  console.log('自动回血、吸血、护身符通过。已对照基础一到三级和进阶五级的治疗与减伤效果。')
}

// 只给角色设置需要验证的生命边界与短暂无敌，不替换事件、队友、时钟或音频逻辑。
function lowMusic(){
  seed=0x125566
  secondStageFixture(()=>{})
  const active=()=>media.find(m=>m.loop&&m.playing)
  const s=app.sim,p=s.player,normal=active()
  assert.equal(normal.src,'audio/recess.mp3')
  assert.equal(s.ranks.regen,1)
  until(()=>s.time>=5.77,'等待第一次自动回血前',400,16)
  p.inv=1;p.hp=p.maxHp/5
  step(1,16)
  assert(!s.lowHealth&&active()===normal)
  p.hp--
  step(1,16)
  const pulse=active(),progress=normal.currentTime
  assert.equal(pulse.src,'audio/pulse.mp3')
  assert(!normal.playing&&s.lowHealth)
  step(3,16)
  assert.equal(pulse.plays,1,'低血量期间每帧重复播放心跳')
  tap('pause');checkPause();tap('sound');tap('resume');step(1,16)
  assert(app.store.mute&&!active(),'静音后仍播放心跳')
  stroke('KeyM');step(1,0)
  assert(active()===pulse)
  handlers.Hide();step(4);assert(!active())
  handlers.Show();step();checkPause();assert(!active())
  tap('resume');assert(active()===pulse)
  until(()=>s.time>=6,'等待自动回血跨越 20%',20,16)
  assert.equal(p.hp,p.maxHp/5+2)
  assert(!s.lowHealth&&active()===normal,'自动回血后没有恢复普通战斗音乐')
  assert.equal(normal.currentTime,progress,'心跳结束未从原曲暂停位置继续')
  assert.equal(normal.plays,2)
  // 选卡前后保持低血量，入场、重抽、切后台、恢复及选卡不能发生混音或重启。
  p.hp=p.maxHp
  until(()=>s.time>=9.9,'等待第 10 秒奖励前',340,16)
  p.inv=1;p.hp=1
  until(()=>app.page==='choice','低血量时升级',12,16)
  assert(s.lowHealth&&active()===pulse)
  const count=pulse.plays
  step(18);tap('reroll')
  assert.equal(pulse.plays,count)
  handlers.AudioInterruptionBegin();assert(!active())
  handlers.AudioInterruptionEnd();step(1,0);assert(active()===pulse)
  chooseSkill(s.choices.findIndex(c=>c.id!=='heart'))
  assert.equal(pulse.plays,count+1)
  assert(s.lowHealth&&active()===pulse)
  p.hp=0
  until(()=>app.page==='result','低血量后战败',15,16)
  assert(!active()&&pulse.disposed&&normal.disposed)
  tap('play');deploy(2)
  assert(!app.sim.lowHealth&&active().src==='audio/recess.mp3')
  // 真实游玩到第 120 秒。首领的登场音效不能被更高优先级的心跳循环吞掉。
  playTouch(false,undefined,'beforeBoss')
  const b=app.sim
  assert.equal(app.page,'battle')
  assert(!b.boss&&b.time<120)
  b.player.inv=2;b.player.hp=1
  step(1,16)
  const heart=active()
  assert.equal(heart.src,'audio/pulse.mp3')
  const plays=heart.plays
  until(()=>!!b.boss,'低血量等待首领登场',80,16)
  assert(app.introFx>0&&active()===heart&&heart.plays===plays)
  assert(media.some(m=>m.src==='audio/boss.wav'&&m.plays===1))
  until(()=>!app.introFx,'首领登场演出',80,40)
  b.player.hp=Math.ceil(b.player.maxHp/5);step(1,16)
  const showdown=active()
  assert.equal(showdown.src,'audio/showdown.mp3')
  b.player.hp=1;step(1,16)
  assert(active()===heart)
  b.player.hp=b.player.maxHp;step(1,16)
  assert(active()===showdown)
  tap('pause');tap('quit');tap('home')
  assert(media.filter(m=>m.loop).every(m=>!m.playing&&m.disposed))
  console.log('低于 20% 才切换心跳，自动回血后原曲续播。选卡、静音、暂停、后台、重试、首领登场音效及回血切回首领音乐均通过。')
}

// 点击旧版改名栏原位置，确认只显示静态姓名，且不会打开输入框或改变外观。
function checkNamePlate(){
  assert.equal(app.page,'look')
  assert.equal(app.store.name,'萌子')
  assert(screenText.includes('萌子捏脸屋')&&screenText.includes('还原造型'),'应展示角色名和还原造型入口')
  assert(screenText.some(t=>compactText(t)==='萌子'||/^姓名[：:]?萌子$/.test(compactText(t))),'捏脸页应绘制固定姓名')
  assert(!app.buttons.some(b=>b.id==='rename'),'旧改名按钮仍在')
  const x=app.W/2-169,y=app.H/2-363/2+71,before=clone(app.edit)
  assert(!app.buttons.some(b=>b.x<=x&&b.x+b.w>=x&&b.y<=y&&b.y+b.h>=y),'姓名牌仍可点击')
  finger(39,'Start',x,y);finger(39,'End',x,y);step(1,0)
  assert.equal(keyboardCalls,0)
  assert.equal(app.page,'look')
  assert.deepEqual(app.edit,before)
}
function checkStoryName(){
  assert.equal(app.page,'story')
  assert(screenText.includes('萌子')&&screenText.includes('我叫萌子。'),'剧情姓名标签和自我介绍应保持一致')
}
function fixedName(){
  const initialSeed=seed
  values={};boot()
  tap('look');checkNamePlate()
  const original=clone(app.edit)
  for(const id of ['random','gender1','gender0','reset']){
    tap(id);checkNamePlate()
  }
  assert.deepEqual(app.edit,original)
  tap('gender1');tap('tryrun');assert(app.tryRun);tap('save')
  const previous=saved()
  previous.name='旧名字'
  previous.endlessBest={wave:9,seconds:252,kills:1500}
  previous.run={current:4,slots:[null],cleared:Array(8).fill(true)}
  for(let i=2;i<=8;i++)previous.run.slots.push(require(game+'/sim').recommended(i))
  values[storageKey]=JSON.stringify(previous)
  boot()
  assert(!screenText.join('').includes(previous.name))
  assert.deepEqual(app.store,{...previous,name:'萌子'},'旧档迁移只能变更姓名')
  tap('look');checkNamePlate();assert.deepEqual(app.edit,previous.look)
  tap('save')
  assert.deepEqual(saved(),{...previous,name:'萌子'},'保存时应保留外观、闯关进度和无尽纪录')
  boot();assert.deepEqual(app.store,saved())
  tap('record');tap('stage1');checkStoryName()
  assert(media.some(m=>m.playing&&m.src==='audio/intro-boy.mp3'))
  tap('skip');deploy(1)
  assert(screenText.includes('萌子'),'战斗头像旁应显示萌子')
  key('ArrowRight',true,false)
  until(()=>app.sim.saved===1,'沿操场救出语文老师',70,32)
  key('ArrowRight',false,false)
  assert(screenText.includes('萌子，老师太感动了！'),'旧档姓名不应出现在救援台词中')
  tap('pause');tap('quit');tap('home')
  tap('look');tap('reset');tap('save')
  tap('play');checkStoryName()
  assert(media.some(m=>m.playing&&m.src==='audio/intro-girl.mp3'))
  assert.equal(keyboardCalls,0)
  seed=initialSeed
  console.log('固定姓名通过。捏脸、男女配音选择与字幕、战斗头像、救援台词、旧档迁移、外观和无尽纪录均已检查。')
}
if(process.argv.includes('--name')){fixedName();return}
// 可单独复测跨场景救援、加时暂停、三格必杀、同帧双升级、生存技能或危险音乐。
if(process.argv.includes('--rescue')){earlyRescue();return}
if(process.argv.includes('--assist')){timedAssist();return}
if(process.argv.includes('--horde')){hordePause();return}
if(process.argv.includes('--overtime')){overtimePause();return}
if(process.argv.includes('--energy')){energyBank();return}
if(process.argv.includes('--mixed')){simultaneousChoices();return}
if(process.argv.includes('--defense')){defenseMechanics();return}
if(process.argv.includes('--music')){lowMusic();return}

boot()
const initial=clone(app.store.run)
assert.deepEqual(initial,{current:1,slots:[null],cleared:[]})
tap('help');assert(screenText.includes('v1.19'))
for(const part of ['存活3分钟','每人助战30秒','存活10秒','每20秒','9次存活奖励','每击败60只','必杀最多攒3次','最后20秒','反扑10秒']){
  assert(compactText(screenText.join('')).includes(part),'帮助页未说明「'+part+'」')
}
tap('tab2')
for(const name of ['自动回血','吸血','护身符'])assert(screenText.includes(name),'图鉴缺少 '+name)
assert.equal(screenText.filter(t=>compactText(t).includes('基础3级·进阶5级')).length,3)
for(let page=3;page<=10;page++){
  tap('tab'+page)
  assert.equal(app.tab,page)
  assert(compactText(screenText.join('')).includes('30秒'),'伙伴图鉴应明确助战时长')
  for(const t of require(game+'/sim').stages[page-3].targets){
    assert(screenText.includes(t.name)&&screenText.includes(t.skill.name),'伙伴图鉴缺少 '+t.name+' 或其技能')
    assert(screenText.includes(t.skill.desc),'伙伴图鉴未显示 '+t.name+' 的技能说明')
  }
}
console.log('伙伴图鉴 8 页均可点选，24 位师生和技能说明正确。')
tap('close')
tap('look');checkNamePlate();tap('gender1');checkNamePlate()
tap('save')
assert.equal(saved().name,'萌子')
assert.equal(saved().look.gender,1)
tap('record');stageButtons(1);tap('stage1')
assert.equal(app.page,'story')
assert(media.some(m=>m.playing&&m.src==='audio/intro-boy.mp3'))
checkStoryName()
step(65)
handlers.Hide();step(10);assert(!media.some(x=>x.playing))
handlers.Show();step(3);tap('skip')
briefing(1)
const pendingDeploy=press('deploy',19)
handlers.Hide();step(2);handlers.Show();step();pendingDeploy();step()
briefing(1)
entryCheck(1,require(game+'/sim').recommended(1))
assert(media.some(m=>m.playing&&m.src==='audio/recess.mp3'))
assert(media.some(m=>m.disposed&&m.src==='audio/intro-boy.mp3'))
manualInput()
playTouch(true)
assert.equal(app.page,'choice')
assert.equal(app.sim.choiceSource,'time')
assert.equal(app.sim.choiceAt,10)
assert(!app.buttons.some(b=>b.id==='auto'))
const cardTime=app.sim.time,cardStrikes=app.sim.strikes
stroke('KeyJ');stroke('KeyF');stroke('Enter');step(72)
assert.equal(app.page,'choice','升级应等待手动确认选卡')
assert.equal(app.sim.time,cardTime)
tap('reroll');assert.equal(app.sim.rerolls,0)
const choice=app.sim.choices[1],release=press('skill1',7)
step(60);assert.equal(app.page,'choice')
release();step(20)
assert.equal(app.sim.ranks[choice.id],choice.level)
assert.equal(app.sim.strikes,cardStrikes,'选卡期间的按键不应触发出招')
tap('pause');tap('quit');tap('home')
for(const action of ['KeyK','Space']){
  tap('play');tap('skip');deploy(1,action==='KeyK'?'Enter':'Space')
  step(1);assert.equal(app.sim.player.cd,0,'关前空格键不应在开场触发冲刺')
  stroke(action);step()
  assert(app.sim.player.cd>3&&app.sim.strikes===0,action+' 未正确冲刺')
  tap('pause');tap('quit');tap('home')
}
tap('play');tap('skip');deploy(1)
console.log('固定姓名、形象、语音、跳过、重抽、手动选择与键盘冲刺通过。')

let next
for(let stage=1;stage<=8;stage++){
  if(stage>1){
    tap('play')
    entryCheck(stage,next)
    if(stage===2||stage===7)failAndRetry(stage,next)
    if(stage===3){
      const snapshot=runSaved()
      tap('pause');tap('quit');tap('home')
      assert.equal(app.page,'start')
      tap('record');stageButtons(stage);tap('close')
      resumeFromStorage(stage,snapshot,next)
    }
  }
  next=complete(stage)
}
const finalRun=runSaved()
assert.equal(supers.size,3,'应通过 E、L 和按钮分别施放必杀')
assert(protectedCard&&claimed>0,'八关尚未覆盖必杀期间延迟选卡和主动领取')
console.log('必杀与尸潮中的升级未打断战斗，主动领取 '+claimed+' 次技能卡，其中尸潮中领取 '+hordeClaims+' 次。')
tap('play');stageButtons()
boot();assert.deepEqual(clone(app.store.run),finalRun)
tap('record');stageButtons();tap('stage8')
entryCheck(8,finalRun.slots[7])
tap('pause');tap('quit');tap('home')
// 再选早期关卡，不能沿用最终关的精通或等级，也不能清除其他已解锁入口。
tap('record');tap('stage4')
entryCheck(4,finalRun.slots[3])
assert.deepEqual(runSaved(),{...finalRun,current:4})
resumeFromStorage(4,{...finalRun,current:4},finalRun.slots[3])
tap('pause');tap('quit');tap('home')
tap('look');tap('reset');tap('save')
assert.equal(saved().name,'萌子')
tap('record');tap('stage1')
assert.equal(app.page,'story')
assert(media.some(m=>m.playing&&m.src==='audio/intro-girl.mp3'))
checkStoryName()
until(()=>app.page==='briefing','萌子开场完整播放',1200)
entryCheck(1,require(game+'/sim').recommended(1))
assert.deepEqual(runSaved(),{...finalRun,current:1})
console.log('微信宿主模拟通过：八关连续继承、两次失败回滚、退出重进、最终结算、冷启动和选关重玩。')
console.log('八关 03:00 倒计时、三波各 60 秒、剩 01:00 出现首领均通过。已核对 24 位师生姓名、任务卡与实时指引。')
console.log('八关首领登场音效均触发，普通、首领战与低血音乐均按状态单独播放，暂停和结算停止播放。')

function withHost(changes,check){
  const original={}
  for(const key of Object.keys(changes)){original[key]=wx[key];wx[key]=changes[key]}
  try{check()}finally{Object.assign(wx,original)}
}
function unavailable(){throw Error('模拟微信接口异常')}
fixedName()
values={};boot();tap('look');tap('save')

function verifyWarning(){
  assert(screenText.some(t=>t.includes('本机存档失败')),'画面未提醒存档失败')
  assert(!screenText.some(t=>t.includes('技能已保存')),'存档失败仍显示技能已保存')
}
tap('look');tap('gender1')
withHost({setStorageSync:unavailable},()=>tap('save'))
verifyWarning();assert.equal(saved().look.gender,0);assert.equal(app.store.look.gender,1)
tap('sound');assert.equal(saved().look.gender,1);assert(!app.saveError)
assert(!screenText.some(t=>t.includes('本机存档失败')))
tap('play');tap('skip');deploy(1)
const lastGood=saved()
withHost({setStorageSync:unavailable},()=>{
  playTouch(false,'heart')
  assert.equal(app.sim.state,'won');verifyWarning()
  assert.equal(app.store.run.current,2);assert.deepEqual(saved(),lastGood)
  tap('play');deploy(2);assert.equal(app.sim.stage,2)
  assert.equal(app.sim.itemReward,'heart')
  assert.equal(app.sim.ranks.heart,1)
  app.sim.player.hp=0
  until(()=>app.page==='result','存档失败时的第二关重试',20)
  assert.equal(app.sim.state,'lost');verifyWarning()
  tap('home');tap('record');verifyWarning();stageButtons(2);tap('close')
})
withHost({setStorageSync:()=>false},()=>tap('sound'))
verifyWarning();assert.deepEqual(saved(),lastGood)
tap('sound');assert(!app.saveError)
const recovered=runSaved();assert.equal(recovered.current,2)
boot();assert.deepEqual(app.store.run,recovered)
tap('play');entryCheck(2,recovered.slots[1]);assert.equal(app.sim.itemReward,'heart')
console.log('本机存档异常测试通过：写入失败提示、保留旧档、临时继续、重试、恢复写入及冷启动。')

// 闪切屏幕方向和更换显示尺寸时，按钮区域不能重叠，旧触点和待执行动作也不能残留。
values={};boot();tap('play');tap('skip')
function screens(check){
  const devices=[size(),
    {windowWidth:375,windowHeight:812,pixelRatio:3,safeArea:{left:0,right:375,top:44,bottom:778}},
    {windowWidth:667,windowHeight:375,pixelRatio:2},
    {windowWidth:1024,windowHeight:768,pixelRatio:2}]
  for(const dims of devices){
    const left=dims===devices[0]?690:dims.windowWidth-102
    withHost({getWindowInfo:()=>dims,getMenuButtonBoundingClientRect:()=>capsule(left,(dims.safeArea?.top||0)+5)},()=>{
      handlers.WindowResize();step(1,0)
      check()
    })
  }
  handlers.WindowResize();step(1,0)
}
screens(()=>{
  briefing(1)
  const lift=press('deploy',17)
  handlers.WindowResize();step();lift();step()
  briefing(1)
})
deploy(1)
screens(()=>{
  const buttons=safeButtons(['attack','dash','special','pause'])
  const b=buttons[0], hit=contact(18,b.x+b.w/2,b.y+b.h/2)
  handlers.TouchStart({changedTouches:[hit,contact(25,148,261)]})
  assert(app.attackHeld&&app.joy.i===25)
  handlers.TouchMove({changedTouches:[contact(25,196,261)]})
  assert(app.joy.dx>0)
  handlers.WindowResize();step()
  assert(!app.attackHeld&&!app.joy&&app.sim.strikes===0)
  handlers.TouchEnd({changedTouches:[hit,contact(25,196,261)]})
  step()
  assert(!app.sim.strikes&&!app.sim.player.moving)
  tap('pause');checkPause();tap('resume')
})
const resting=app.sim
idleUntilDefeat(500)
assert.equal(resting.state,'lost')
assert.equal(resting.strikes,0)
assert.equal(resting.kills,0)
assert.equal(resting.timeUpgrades,1,'原地等待应在第 10 秒获得一次存活奖励')
assert.equal(resting.level,2);assert.equal(resting.xp,0)
tap('play');entryCheck(1,require(game+'/sim').recommended(1))
console.log('四种显示尺寸的关前按钮与战斗按键均在安全区内。多指同帧触控通过，原地未出招在 '+resting.time.toFixed(1)+' 秒被击败，本关重试正常。')
playTouch(false,'speed')
assert.equal(app.sim.state,'won')
tap('play')
entryCheck(2,runSaved().slots[1])
assert.equal(app.sim.itemReward,'speed')
assert.equal(app.sim.ranks.speed,1)
console.log('各关第 10 秒首次升级、之后每 20 秒升级与每击败 60 只升级叠加，首关三种道具、跨关继承和失败回滚通过。')

// 模拟旧版保留的正常第二关存档。过往晶石经验不能折成击败次数，也不能自动领首关道具。
const legacy=clone(require(game+'/sim').recommended(2))
delete legacy.progressType;delete legacy.itemReward;legacy.xp=104
for(const id of defenses){
  legacy.level-=legacy.ranks[id]+legacy.mastery[id]
  delete legacy.ranks[id];delete legacy.mastery[id]
}
const imported=saved()
imported.run={current:2,slots:[null,legacy],cleared:[true]}
values[storageKey]=JSON.stringify(imported)
boot();tap('play')
briefing(2)
tap('home');assert.equal(app.page,'start');assert.equal(app.sim,null)
assert.deepEqual(runSaved(),imported.run,'从任务卡返回首页后改写了旧版存档')
tap('play');deploy(2)
assert.equal(app.sim.stage,2)
const restoredLegacy={...loadout(legacy),xp:0}
for(const id of defenses)restoredLegacy.ranks[id]=restoredLegacy.mastery[id]=0
assert.deepEqual(loadout(app.sim),restoredLegacy)
step(10)
assert.equal(app.page,'battle')
assert.equal(app.sim.kills,0);assert.equal(app.sim.xp,0)
console.log('旧版存档保留原技能和等级，旧晶石经验不会自动触发升级或额外道具。')

// 不出招、不冲刺、不救人，沿开局地面上的晶石走一圈，单独核验必杀积气。
values={};boot();tap('play');tap('skip');deploy(1)
const collecting=app.sim
finger(11,'Start',155,229)
for(const [x,y] of [[-56,51],[-126,19],[46,6],[63,-51],[89,10],[118,15]]){
  const p=collecting.player
  until(()=>{
    const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)
    if(d<5)return true
    finger(11,'Move',155+dx*44/d,229+dy*44/d)
    return false
  },'走到蓝晶旁边',80,32)
}
finger(11,'End',155,229);step(4)
assert.equal(collecting.strikes+collecting.kills+collecting.saved,0)
assert.equal(collecting.level,1);assert.equal(collecting.xp,0)
assert(collecting.energy>0&&collecting.energy<100)
console.log('独立拾取蓝晶后积气 '+collecting.energy+'%，击败进度仍为 0/60。')
earlyRescue()
overtimePause()
energyBank()
simultaneousChoices()
defenseMechanics()
lowMusic()
timedAssist()
hordePause()
