'use strict'
const {create,stages}=require('./sim')
const {lookOptions,createSprites}=require('./sprites')
const {createSound}=require('./sound')
const {makeIcons}=require('./icons')
const {drawKit,clamp,INK,SUN}=require('./draw')
const {menus}=require('./menu')
const {makeField}=require('./field')
const {makeStory}=require('./story')
const {languages,matchLanguage,localeOf,translator}=require('./i18n')
const storeKey='mengzi.school.v1'
const wasd=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowRight','ArrowLeft']
function createApp(host){
  const canvas=host.canvas,c=canvas.getContext('2d')
  let store={}
  try{store=JSON.parse(host.read(storeKey)||'{}')||{}}catch(e){}
  if(typeof store!=='object'||Array.isArray(store))store={}
  const normalLook=look=>{
    const result={gender:look&&look.gender===1?1:0}
    for(const op of lookOptions)result[op.id]=clamp((look&&look[op.id])|0,0,op.items.length-1)
    return result
  }
  store.look=normalLook(store.look)
  // 旧版可自取昵称。读档后统一使用主角名，保留原造型、闯关和无尽纪录。
  store.name='萌子'
  // 每个已解锁关卡保留一份独立的入场快照。战斗不会直接改动它。
  const run=store.run=store.run&&Array.isArray(store.run.slots)&&Array.isArray(store.run.cleared)
    ?store.run:{current:1,slots:[null],cleared:[]}
  run.slots[0]=null
  run.current=clamp(run.current|0,1,Math.min(stages.length,run.slots.length))
  const best=store.endlessBest||{}
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
  store.endlessBest={seconds:count(best.seconds),wave:count(best.wave),kills:count(best.kills)}
  const a={ctx:c,store,t:0,age:0,buttons:[],page:'loading',touch:host.touch,makeCanvas:host.makeCanvas,
    icon:makeIcons(host.makeCanvas),sprites:createSprites(host.makeCanvas),canExpand:!!host.fullscreen,sim:null,attackHeld:false,
    joy:null,pressed:null,tab:0,keysUsed:false,tryRun:false,ultimateFx:0,noteTime:0,thanksTime:0,punch:0,
    saveError:''}
  const deviceLanguage=localeOf(host.languages)
  function setLanguage(lang){
    a.lang=lang
    a.tr=translator(lang)
    if(host.languageChanged)host.languageChanged(lang,a.tr)
  }
  // 明确指定的试玩链接只影响本次打开，手动选择时才写入存档。
  setLanguage(matchLanguage(host.preferredLanguage)||matchLanguage(store.language)||deviceLanguage)
  a.sprites.setLook(store.look)
  const sound=createSound(host.wx)
  sound.enable(!store.mute)
  const d=drawKit(a),menu=menus(a,d),field=makeField(a,d)
  const story=makeStory(a,d,host)
  let keys={},sx=1,sy=1,pixelX=1,pixelY=1,rotate=false,paused=false
  let dash=false,ult=false,last=0,ready=0,hitStop=0,rev=0,attackFinger=null
  let warning='',warningUntil=0
  function warn(text){warning=text;warningUntil=a.t+2.8}
  function persist(){
    // 写入失败时保留本次游戏的进度，下一次存档仍会写入完整记录。
    let ok=false
    try{ok=host.write(storeKey,JSON.stringify(store))!==false}catch(e){}
    if(warning===a.saveError)warning=''
    a.saveError=ok?'':'本机存档失败，退出游戏后可能丢失本次更改。'
    if(!ok)warn(a.saveError)
  }
  function clearActions(){
    attackFinger=null;a.attackHeld=false;dash=false;ult=false
    if(a.sim)a.sim.cancelAttacks()
  }
  function clean(){keys={};a.pressed=null;a.joy=null;clearActions()}
  function resize(){
    const dims=host.size(),w=dims.w,h=dims.h
    if(!w||!h)return
    rotate=w<h
    const ratio=rotate?h/w:w/h
    a.H=Math.min(570,Math.max(420,678/ratio))
    a.W=clamp(a.H*ratio,645,1100)
    const factor=Math.min(dims.ratio||1,2240/Math.max(w,h))
    canvas.width=Math.round(w*factor);canvas.height=Math.round(h*factor)
    pixelX=(rotate?canvas.height:canvas.width)/a.W
    pixelY=(rotate?canvas.width:canvas.height)/a.H
    sx=a.W/(rotate?h:w);sy=a.H/(rotate?w:h)
    a.L=clamp((rotate?dims.top:dims.left)*sx||0,0,68)
    a.R=clamp((rotate?dims.bottom:dims.right)*sx||0,0,68)
    a.T=clamp((rotate?dims.right:dims.top)*sy||0,0,27)
    a.B=clamp((rotate?dims.left:dims.bottom)*sy||0,0,24)
    a.capsule=rotate?0:Math.max(0,(dims.cap||0)*sx-a.R)
    c.imageSmoothingEnabled=false
    if(a.sim){a.sim.width=a.W;a.sim.height=a.H}
    clean()
  }
  // 低血量音乐优先于首领战。救援、拾取、技能选卡都可能回血，按当前状态恢复对应曲目。
  function battleMusic(){
    const s=a.sim
    sound.music(true,s.lowHealth?'pulse':(s.boss||s.horde.active)?'showdown':'recess')
  }
  function show(page){
    if(warning!==a.saveError)warning=''
    a.page=page;a.age=0;a.buttons.length=0;a.hover=null;a.pressed=null
    if(page!=='battle'){if(page!=='choice')a.joy=null;clearActions()}
    if(page==='pause'||page==='quit'||page==='result'||page==='start')clean()
    if(page==='start'){a.sim=null;sound.music(false)}
    if(page==='battle'||page==='choice')battleMusic()
    sound.pause(paused||page==='pause'||page==='quit')
  }
  function begin(endless=false){
    if(endless&&run.cleared[stages.length-1]!==true)return
    a.newRecord=false
    const mode=endless?{endless:true}:{stage:run.current,carry:run.slots[run.current-1]}
    a.sim=create({...mode,width:a.W,height:a.H,tr:a.tr})
    a.sprites.setLook(store.look)
    a.keysUsed=false;a.thanksTime=0;a.noteTime=0;a.ultimateFx=0;a.punch=0
    a.introFx=0;hitStop=0;clean();show('briefing')
    sound.play('click')
  }
  function recordEndless(){
    const s=a.sim,previous=store.endlessBest
    const seconds=Math.floor(s.time+1e-8)
    a.newRecord=!previous.wave||seconds>previous.seconds||
      (seconds===previous.seconds&&s.kills>previous.kills)
    if(a.newRecord){
      store.endlessBest={seconds,wave:s.wave,kills:s.kills}
      persist()
    }
  }
  function finish(){
    const s=a.sim
    sound.music(false)
    if(s.endless){
      recordEndless()
      show('result')
      return
    }
    store.best=Math.max(store.best||0,s.kills);store.saved=Math.max(store.saved||0,s.saved)
    store.combo=Math.max(store.combo||0,s.maxCombo)
    if(s.state==='won'){
      store.wins=(store.wins||0)+1
      run.cleared[s.stage-1]=true
      if(s.stage<stages.length){
        run.slots[s.stage]=s.carry()
        run.current=s.stage+1
      }
    }
    persist();show('result')
  }
  function note(text){a.note=text;a.noteTime=1.2}
  function choose(i){
    if(a.page==='choice'&&a.sim.choose(i)){
      sound.play('choose')
      if(a.sim.state==='won'){sound.play('win');finish();return}
      show(a.sim.state==='choice'?'choice':'battle')
    }
  }
  function act(id){
    if(!id)return
    if(id==='language'&&a.page==='start'){
      sound.play('click')
      a.languageCursor=languages.findIndex(entry=>entry[0]===a.lang)
      show('language')
      return
    }
    if(a.page==='language'&&id.startsWith('lang-')){
      const selection=id.slice(5)
      if(selection==='auto')delete store.language
      else if(matchLanguage(selection))store.language=selection
      else return
      setLanguage(store.language||deviceLanguage)
      if(host.languageSelected)host.languageSelected(store.language)
      sound.play('click')
      persist()
      show('start')
      return
    }
    if(id==='deploy'&&a.page==='briefing'){
      sound.enable(!store.mute)
      clean();show('battle')
      sound.play('start')
      return
    }
    if(id==='skip'){story.stop();begin();return}
    if(id==='endless'&&(a.page==='start'||a.page==='record'||a.page==='result')){
      begin(true)
      return
    }
    if(id==='play'&&a.page==='result'){
      if(a.sim.endless)begin(true)
      else if(a.sim.state==='won'&&a.sim.stage===stages.length){a.sim=null;show('record')}
      else begin()
      return
    }
    if(id==='play'||id.startsWith('stage')){
      const n=id==='play'?run.current:Number(id.slice(5))
      if(!(n>0&&n<=run.slots.length&&n<=stages.length))return
      run.current=n;persist()
      clean();a.sprites.setLook(store.look)
      if(n===1){show('story');sound.play('click');story.start()}
      else begin()
      return
    }
    if(id==='upgrade'){
      if(a.page==='battle'&&!a.introFx&&!ult&&a.sim.claimSkills()){
        show('choice');sound.play('level')
      }
      return
    }
    if(id==='attack'||id==='dash'||id==='special'){
      if(a.page!=='battle'||a.introFx>0)return
      if(id==='attack'){a.sim.pressAttack();return}
      if(id==='dash'){dash=true;return}
    }
    if(id==='special'){
      if(a.sim.energy>=100&&!a.sim.superTime){ult=true;hitStop=0;a.noteTime=0}
      else note(a.sim.superTime?a.tr('必杀释放中，剩余 {0} 次',Math.floor(a.sim.energy/100)):a.tr('连击蓄能  {0}%',Math.floor(a.sim.energy%100)))
      return
    }
    if(id==='sound'){
      store.mute=!store.mute;persist();if(a.page==='story')story.sync(false);sound.enable(!store.mute);sound.play('click');return
    }
    if(id.indexOf('skill')===0){choose(+id.slice(-1));return}
    if(id!=='pause')sound.play('click')
    if(id==='full'){host.fullscreen();return}
    if(id==='look'){a.edit=normalLook(store.look);a.tryRun=false;show('look');return}
    if(id==='help'){a.tab=0;show('help');return}
    if(id==='record'){show('record');return}
    if(id.indexOf('tab')===0){a.tab=+id.slice(3);return}
    if(id==='save'){store.look=normalLook(a.edit);persist();show('start');return}
    if(id==='close'){
      if(a.page==='look')a.sprites.setLook(store.look)
      show(a.page==='pause'?'battle':a.page==='quit'?'pause':'start');return
    }
    if(id==='home'){
      if(a.page==='quit'&&a.sim.endless)recordEndless()
      show('start');return
    }
    if(id==='pause'||id==='quit'){show(id);return}
    if(id==='resume'){show('battle');return}
    if(id==='retry'){load();return}
    if(id==='reroll'){
      if(a.sim.reroll())a.age=0
      return
    }
    if(a.page==='look'){
      if(id==='random')for(const o of lookOptions)a.edit[o.id]=Math.floor(Math.random()*o.items.length)
      if(id==='reset')a.edit=normalLook({})
      if(id==='gender0'||id==='gender1'){
        const value=+id.slice(-1)
        if(value!==a.edit.gender){a.edit.gender=value;a.edit.hair=value;a.edit.eyes=0}
      }
      if(id==='tryrun'){a.tryRun=!a.tryRun;return}
      if(id.indexOf('sel')===0)a.edit[lookOptions[+id[3]].id]=+id[5]
      a.sprites.setLook(a.edit)
    }
  }
  function test(x,y){
    for(let i=a.buttons.length-1;i>=0;i--){
      const b=a.buttons[i]
      if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)return b.id
    }
    return ''
  }
  function pointer(kind,i,u,v){
    const x=rotate?v*sx:u*sx,y=rotate?a.H-u*sy:v*sy
    const id=test(x,y)
    if(kind==='down'){
      // 出招与摇杆各自认领一根手指，移过按钮不算再次按下。
      if(id==='attack'){
        if(attackFinger===null){
          attackFinger=i;a.attackHeld=true;act(id)
        }
        return
      }
      if(id==='dash'||id==='special'){act(id);return}
      if(id){a.pressed={id,i,page:a.page};return}
      if(a.page==='battle'&&!a.joy){
        a.joy={x,y,dx:0,dy:0,i}
      }
    }else if(kind==='move'){
      if(a.joy&&a.joy.i===i){
        const dx=x-a.joy.x,dy=y-a.joy.y
        const k=Math.max(26,Math.sqrt(dx*dx+dy*dy))
        a.joy.dx=dx/k;a.joy.dy=dy/k
        if(k>66){a.joy.x=x-48*dx/k;a.joy.y=y-48*dy/k}
      }else if(!a.touch){a.hover=id;if(host.cursor)host.cursor(!!id)}
    }else{
      if(attackFinger===i){
        attackFinger=null;a.attackHeld=!!keys.KeyJ
        if(kind==='cancel'&&a.sim)a.sim.cancelAttacks()
      }
      if(a.joy&&a.joy.i===i)a.joy=null
      if(a.pressed&&a.pressed.i===i){
        const trigger=kind==='up'&&id===a.pressed.id&&a.page===a.pressed.page
        a.pressed=null
        if(trigger)act(id)
      }
    }
  }
  function key(code,down,repeat){
    if(!down){
      delete keys[code]
      if(code==='KeyJ')a.attackHeld=attackFinger!==null
      return
    }
    if(repeat||keys[code])return
    keys[code]=true
    if(a.page==='loading')return
    if(a.page==='story'&&['Enter','Space','Escape'].includes(code)){act('skip');return}
    if(a.page==='start'&&code==='KeyG'){act('language');return}
    if(a.page==='language'){
      const count=languages.length,dir={ArrowUp:-3,ArrowDown:3,ArrowLeft:-1,ArrowRight:1}[code]
      if(dir){a.languageCursor=(a.languageCursor+dir+count)%count;a.hover=null}
      if(code==='Enter'||code==='Space')act('lang-'+languages[a.languageCursor][0])
      if(/^Digit[1-9]$/.test(code))act('lang-'+languages[Number(code.slice(-1))-1][0])
      if(code==='Digit0')act('lang-auto')
      if(code==='Escape'||code==='KeyG')act('close')
      return
    }
    if(code==='KeyM'){act('sound');return}
    if(code==='KeyE'&&(a.page==='start'||a.page==='record')){act('endless');return}
    if(a.page==='briefing'){
      if(code==='Enter'||code==='Space')act('deploy')
      if(code==='Escape')act('home')
    }else if(a.page==='battle'){
      if(wasd.indexOf(code)!==-1)a.keysUsed=true
      if(code==='KeyJ'){a.keysUsed=true;a.attackHeld=true;act('attack')}
      if(code==='Space'||code==='ShiftLeft'||code==='KeyK')act('dash')
      if(code==='KeyE'||code==='KeyL')act('special')
      if(code==='KeyP'||code==='Escape')act('pause')
      if(code==='KeyU')act('upgrade')
    }else if(a.page==='choice'){
      if(code==='KeyR')act('reroll')
      if(/^Digit[123]$/.test(code))choose(+code[5]-1)
    }else if(a.page==='start'||a.page==='result'){
      if(code==='Enter'||code==='Space')act('play')
      if(a.page==='start'&&code==='KeyC')act('look')
      if(a.page==='result'&&code==='Escape')act('home')
    }else if(code==='Escape')act('close')
    else if((code==='Enter'||code==='KeyP')&&a.page==='pause')act('resume')
    else if(code==='Enter'&&a.page==='look')act('save')
  }
  function visibility(hidden){
    paused=hidden;last=0;clean()
    if(a.page==='story')story.sync(hidden)
    if(paused&&a.page==='battle')show('pause')
    sound.pause(hidden||a.page==='pause'||a.page==='quit')
  }
  function load(){
    ready=0;show('loading')
    const v=++rev
    for(const id of ['cover','campus','class','library','lab','music','hall']){
      host.image('images/'+id+'.png',im=>{
        if(v!==rev||a.page!=='loading')return
        if(!im){show('error');return}
        a[id]=im;ready++
        if(ready===7)show('start')
      })
    }
  }
  function tick(dt){
    a.t+=dt;a.age+=dt
    if(a.page==='story'){if(story.tick(dt)){story.stop();begin()}return}
    if(a.page!=='battle')return
    a.ultimateFx=Math.max(0,a.ultimateFx-dt)
    a.noteTime=Math.max(0,a.noteTime-dt)
    a.thanksTime=Math.max(0,a.thanksTime-dt)
    a.punch=Math.max(0,a.punch-dt)
    if(a.introFx>0){a.introFx=Math.max(0,a.introFx-dt);return}
    if(hitStop>0){hitStop-=dt;return}
    const s=a.sim
    let dx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)
    let dy=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)
    if(a.joy){dx=a.joy.dx;dy=a.joy.dy}
    const saved=s.saved
    s.update(dt,dx,dy,dash,ult);dash=false;ult=false
    if(saved!==s.saved){a.thanks=s.rescued[s.saved-1];a.thanksTime=2.55}
    if(s.endless&&!a.newRecord&&store.endlessBest.wave&&s.state==='playing'&&
       Math.floor(s.time+1e-8)>store.endlessBest.seconds){
      a.newRecord=true
      note('突破个人纪录！继续坚持')
      sound.play('special')
    }
    for(const e of s.events){
      sound.play(e)
      if(e==='boss'&&s.boss)a.introFx=1.52
      if(e==='super'){a.ultimateFx=.58;hitStop=.052;a.punch=.19}
      if(e==='smash'){hitStop=.035;a.punch=.11}
      if(e==='kick')a.punch=.06
    }
    if(s.state==='choice')show('choice')
    else if(s.state==='won'||s.state==='lost')finish()
    else battleMusic()
  }
  function draw(){
    a.buttons.length=0
    c.save()
    if(rotate){c.translate(canvas.width,0);c.rotate(Math.PI/2)}
    c.scale(pixelX,pixelY);c.imageSmoothingEnabled=false
    if(a.page==='loading'||a.page==='error'){
      d.rect(0,0,a.W,a.H,INK)
      a.sprites.draw(c,'hero',a.W/2,a.H/2-10,77,1,a.t*12,0)
      d.txt(a.page==='loading'?'正在集合…':'校园加载失败',a.W/2,a.H/2+18,17,SUN)
      if(a.page==='error')d.btn('retry',a.W/2,a.H/2+62,120,35,'重新加载','sun')
    }else if(a.page==='story'){story.draw()}else{
      if(a.sim)field()
      menu()
    }
    if(warning&&a.t<warningUntil&&a.page!=='result'&&a.page!=='record'){
      d.frame(a.W/2-181,a.T+7,362,32,INK,3)
      d.txt(warning,a.W/2,a.T+23,15,SUN,0,'center',346)
    }
    c.restore()
    if(host.rendered)host.rendered(a)
  }
  function loop(){
    if(!paused){
      const now=Date.now(),dt=Math.min(.09,Math.max(0,(now-last)/1000))
      if(last&&dt>0)tick(dt)
      last=now
      draw()
    }
    host.frame(loop)
  }
  resize();host.bind({resize,pointer,key,visibility});load();loop()
}
module.exports={createApp}
