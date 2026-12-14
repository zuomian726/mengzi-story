'use strict'
// 在工程包根目录运行 node tests/objective-test.cjs Mengzi-WeChat，加 --routes 只测进门和逆序救援。
// 八关沿用实际过关存档。额外路线单独开局，既不改写战斗属性，也不跳过等待时间。
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
// 开发目录使用引擎旁的操作模型，解压包使用测试目录内的操作模型。
const packaged=!fs.existsSync(path.join(__dirname,'../sim.js'))
const game=path.resolve(process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:path.join(__dirname,packaged?'../Mengzi-WeChat':'..'))
const {create,stages,objective}=require(path.join(game,'sim.js'))
const rooms=require(path.join(game,'rooms.js'))
const {play,pick,tapAttack,claimPending,checkTimeline}=require(packaged?'./skill-run.cjs':'../skill-run.cjs')
assert.equal(typeof objective,'function','工程需要导出 objective(s)')
assert.equal(stages.length,8)
const map=rooms.createRooms()
const fps=30
const checks={frames:0,rooms:new Set(),turns:0,people:new Set(),left:new Set(),overtimeBoss:0,overtimeRescue:0,holds:0}
const descriptions={rescue:'救援',survive:'生存',boss:'首领',hold:'守到结束',clear:'过关'}

// 引导只可读战斗对象。递归代理同时保留人物、出口、首领的引用身份以检查指向。
function readOnly(source) {
  const cache=new WeakMap()
  function reject(){throw new Error('引导函数写入了战斗状态')}
  function view(value){
    if(!value||typeof value!=='object')return value
    if(!cache.has(value))cache.set(value,new Proxy(value,{
      get(target,key){return view(target[key])},
      set:reject,deleteProperty:reject,defineProperty:reject,setPrototypeOf:reject,preventExtensions:reject
    }))
    return cache.get(value)
  }
  return view(source)
}
const samePoint=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y
function expected(s) {
  const local=s.allTeachers.find(p=>!p.saved&&p.scene===s.scene)
  const person=local||s.allTeachers.find(p=>!p.saved)
  if(person)return ['rescue',person,0]
  if(s.boss)return ['boss',null,0]
  if(!s.bossDefeated)return ['survive',null,stages[s.stage-1].bossAt-s.time]
  const until=Math.max(s.duration,s.bossDownAt+10)-s.time
  if(until>1e-8)return ['hold',null,until]
  return ['clear',null,0]
}
function inspect(s){
  checkTimeline(s)
  checks.frames++
  checks.rooms.add(s.scene)
  const g=objective(s),[kind,person,until]=expected(s)
  const loc='第 '+s.stage+' 关 '+rooms.names[s.scene]+' '+s.time.toFixed(3)+' 秒'
  const local=s.allTeachers.filter(p=>p.scene===s.scene&&!p.saved)
  assert.equal(s.teachers.length,local.length,loc+' 师生未在进门这一帧正确显示')
  for(const t of local)assert.ok(s.teachers.includes(t),loc+' 缺少'+t.name)
  assert.equal(s.rescued.length,s.saved,loc)
  assert.equal(new Set(s.rescued).size,s.saved,loc+' 重复救援')
  const active=s.rescued.filter(t=>s.time+1e-8<t.savedAt+30)
  assert.equal(s.allies.length,active.length,loc+' 助战队伍应只包含获救未满 30 秒的师生')
  for(const t of s.rescued){
    const ally=s.allies.find(a=>a.id===t.id)
    if(!active.includes(t)){
      assert.equal(ally,undefined,loc+' '+t.name+' 满 30 秒后应撤离')
      assert.ok(t.saved&&!s.teachers.includes(t)&&t!==s.target,loc+' 撤离后不应重新出现或计入任务')
      checks.left.add(t.name)
      continue
    }
    assert.ok(ally&&ally.name===t.name&&ally.scene===s.scene,loc+' '+t.name+' 应随队进入当前房间')
    assert.equal(ally.skill.name,t.skill.name,loc+' '+t.name+' 的助战技能错误')
  }
  for(const p of s.allTeachers)assert.equal(p.saved,s.rescued.includes(p),loc+' 救援记录不一致')
  assert.equal(s.target,person,loc+' 应先救本房间的人，再按名单顺序救援')
  assert.equal(g.kind,kind,loc)
  assert.equal(g.person,person,loc)
  assert.equal(typeof g.title,'string')
  assert.equal(typeof g.detail,'string')
  const copy=[g.title,g.detail].join(' ')
  assert.ok(g.title.trim()&&g.detail.trim()&&!/undefined|null|NaN|秒后求救|等求救|集合点/.test(copy),loc)
  assert.equal(g.seconds,kind==='hold'?Math.ceil(until-1e-8):Math.ceil(until),loc+' 倒计时')
  if(g.seconds){
    const clock=[Math.floor(g.seconds/60),g.seconds%60].map(v=>String(v).padStart(2,'0')).join(':')
    assert.ok(copy.includes(kind==='survive'?clock:g.seconds+' 秒'),loc+' 缺少剩余时间')
  }
  if(kind==='survive'||kind==='boss')assert.ok(copy.includes(s.bossName),loc+' 缺少首领姓名')
  if(s.overtime&&['boss','rescue'].includes(kind))assert.ok(copy.includes('加时'),loc+' 缺少加时说明')
  let target=null
  if(person){
    assert.ok(!person.saved && copy.includes(person.name),loc+' 缺少待救姓名')
    if(person.scene===s.scene){
      target=person
      assert.equal(s.route,null,loc)
      assert.ok(s.teachers.includes(person))
    }else{
      const via=rooms.route(map,s.scene,s.player,person).exit
      target=s.exits.find(d=>d.to===via.to&&d.dir===via.dir)
      assert.ok(target,loc+' 缺少正确出口')
      assert.equal(s.route,target,loc)
    }
  }else if(kind==='boss'){
    target=s.boss
    assert.ok(s.saved===3&&s.time>=stages[s.stage-1].bossAt,loc)
    if(s.boss.cast>0){
      const cfg=stages[s.stage-1]
      assert.ok(s.boss.casts>0&&s.boss.ultimate===cfg.ultimate,loc+' 错误的首领大招')
      assert.ok(copy.includes(cfg.ultimate)&&copy.includes(cfg.evade),loc+' 缺少大招预警或闪避方向')
    }
  }
  assert.equal(g.dest,target,loc+' 目标指向错误')
  if(target){
    // 同房间的移动首领是攻击目标，不能把课桌拐点画成敌人。返程门锁定时先指向室内。
    const locked=s.entryLocked===target
    const point=locked?{x:0,y:(s.bounds.top+s.bounds.bottom)*.5}:target
    const next=person&&s.scene==='class'?rooms.waypoint(s.player,point):point
    assert.ok(samePoint(g.waypoint,next),loc+' 路点指向错误')
    if(locked)assert.ok(copy.includes('离开门口'),loc+' 门锁定时未提示先离开门口')
    if(!samePoint(point,next))checks.turns++
  }else assert.equal(g.waypoint,null,loc+' 无目标时仍保留路点')
  if(kind==='hold')checks.holds++
  if(s.overtime&&kind==='rescue')checks.overtimeRescue++
  if(s.overtime&&kind==='boss')checks.overtimeBoss++
  return g
}
// 玩家沿指定路线移动，允许越过身边的求救者。每个 1/60 秒逻辑帧都检查一次引导。
function walker(){
  const s=create({stage:1,seed:101,width:900,height:420}),view=readOnly(s)
  let pressed=false
  function walk(point,done){
    for(let i=0;i<60*10&&!done();i++){
      claimPending(s)
      while(s.state==='choice')assert.ok(s.choose(pick(s)))
      assert.equal(s.state,'playing')
      const p=s.player,t=point()
      const goal=s.scene==='class'?rooms.waypoint(p,t):t
      pressed=tapAttack(s,pressed,1/60)
      s.update(1/60,goal.x-p.x,goal.y-p.y,false,false,pressed)
      inspect(view)
    }
    assert.ok(done(),'行走超时，当前位置 '+s.scene+' '+s.time.toFixed(2)+' 秒')
  }
  function door(to){
    const d=s.exits.find(e=>e.to===to),old=s.transitions
    assert.ok(d)
    walk(()=>d===s.entryLocked?{x:0,y:0}:d,()=>s.scene===to)
    assert.equal(s.transitions,old+1)
    assert.equal(s.sceneTime,0,'必须在穿门当帧核验')
  }
  function rescue(index){
    const t=s.allTeachers[index],old=s.saved
    assert.equal(s.target,t)
    walk(()=>t,()=>t.saved)
    assert.equal(s.saved,old+1)
    assert.equal(s.rescued[old],t)
    assert.ok(s.events.includes('heal'))
  }
  return {s,view,walk,door,rescue}
}
function wrongDoor(){
  const {s,view,walk,door}=walker()
  walk(()=>({x:0,y:270}),()=>s.player.y>265)
  door('library')
  const guide=inspect(view)
  assert.equal(guide.dest,view.entryLocked)
  assert.equal(guide.person.name,'语文老师')
  assert.ok(guide.waypoint.y<view.player.y)
  walk(()=>inspect(view).waypoint,()=>s.scene==='yard')
  assert.equal(inspect(view).dest,view.allTeachers[0])
}
function reverseRoute(){
  const {s,view,door,rescue,walk}=walker()
  const [first,second,third]=s.allTeachers
  door('class')
  assert.ok(s.time<1)
  assert.equal(s.target,second)
  assert.equal(s.teachers[0],second)
  door('hall')
  assert.ok(s.time<4)
  assert.equal(s.target,third)
  assert.equal(s.teachers[0],third)
  assert.equal(s.saved,0)
  rescue(2)
  assert.equal(s.target,first)
  door('class')
  assert.equal(s.target,second)
  rescue(1)
  assert.equal(s.target,first)
  door('hall')
  assert.equal(s.teachers.length,0)
  walk(()=>third,()=>Math.hypot(s.player.x-third.x,s.player.y-third.y)<12)
  assert.equal(s.saved,2)
  assert.equal(s.allies.length,2)
  door('class')
  assert.equal(s.teachers.length,0)
  walk(()=>second,()=>Math.hypot(s.player.x-second.x,s.player.y-second.y)<12)
  assert.equal(s.saved,2)
  assert.equal(s.allies.length,2)
  door('yard')
  rescue(0)
  assert.deepEqual(s.rescued,[third,second,first])
  assert.equal(inspect(view).kind,'survive')
  assert.ok(s.time<22,'无需等候原来的第二人出现时刻')
  console.log('首关逆序救援与重返房间检查通过，'+s.time.toFixed(2)+' 秒救齐三人。')
}
// 不直接改生命值。等原地受伤到低血量，再沿爱心路点移动，检验救援任务仍可继续。
function followHeart(){
  const s=create({stage:1,seed:101,width:900,height:420}),view=readOnly(s)
  const first=s.target
  for(let i=0;i<fps*30&&!s.lowHealth;i++){
    while(s.state==='choice')assert.ok(s.choose(0))
    assert.equal(s.state,'playing')
    s.update(1/fps)
    inspect(view)
  }
  assert.ok(s.lowHealth&&s.healTarget)
  const heart=s.healTarget,hp=s.player.hp
  for(let i=0;i<fps*4&&s.drops.includes(heart);i++){
    const dest=s.healPoint
    assert.ok(dest)
    s.update(1/fps,dest.x-s.player.x,dest.y-s.player.y)
    inspect(view)
  }
  assert.ok(!s.drops.includes(heart)&&s.player.hp>hp,'按低血量指引移动后应能拾取爱心恢复生命')
  assert.equal(s.lowHealth,false)
  assert.equal(s.target,first)
  assert.equal(inspect(view).dest,view.allTeachers[0])
}
function run(stage,mode='usual',carry=null){
  const s=create({stage,seed:100+stage,width:900,height:420,carry})
  const view=readOnly(s)
  const start=inspect(view)
  assert.equal(start.kind,'rescue')
  assert.equal(start.dest,view.allTeachers[0])
  assert.equal(start.person.at,0)
  const phases=[],seen=new Set(),shown=new Set(),waves=[],timeCards=[]
  const finalTicks=new Set(),revengeTicks=new Set()
  let down=null
  let last,until=0,scene,pressed=false,hadBossWhileMissing=false,late=false,casts=0
  for(let i=0;i<fps*(s.duration+65);i++){
    let g=inspect(view)
    if(s.horde.final>0)finalTicks.add(Math.ceil(s.horde.final-1e-8))
    if(s.horde.revenge>0)revengeTicks.add(Math.ceil(s.horde.revenge-1e-8))
    if(down!==null)assert.equal(s.bossDownAt,down,'首领反扑时间被重置')
    else if(s.bossDefeated)down=s.bossDownAt
    if(claimPending(s)){
      const after=inspect(view)
      assert.equal(after.kind,g.kind)
      assert.equal(after.dest,g.dest)
    }
    while(s.state==='choice'){
      assert.equal(s.superTime,0)
      if(s.choiceSource==='time')timeCards.push(s.choiceAt)
      const when=s.time
      assert.ok(s.choose(pick(s)))
      assert.equal(s.time,when,'选卡不应消耗战斗时间')
      g=inspect(view)
    }
    if(waves.at(-1)!==s.wave){
      const at=(s.wave-1)*60
      assert.ok(s.time>=at&&s.time<=at+1/fps+1e-8,'波次应在整分钟切换')
      if(s.wave===3)assert.ok(s.boss&&Math.ceil(s.duration-s.time)===60,'末波开始应显示首领与 01:00 倒计时')
      waves.push(s.wave)
    }
    if(phases.at(-1)!==g.kind)phases.push(g.kind)
    seen.add(g.kind)
    if(g.kind==='rescue')shown.add(g.person.name)
    if(g.kind==='boss'&&s.boss.cast>0)casts=s.boss.casts
    if(s.saved<3 && s.boss)hadBossWhileMissing=true
    if(s.overtime&&s.saved<3&&s.bossDefeated)late=true
    if(s.state!=='playing')break
    // 只改变操作模型看到的指引，不修改游戏或返回的引导对象。
    let u
    if(!last||s.time>=until||scene!==s.scene){
      let input=s
      if(mode==='late'&&s.saved===2&&s.time<s.duration+2)input={...s,route:null,target:null}
      u=last=play(input,last)
      scene=s.scene
      until=s.time+4/fps-1e-7
    }else u={x:last.x,y:last.y}
    // 第三关同一种子和配装对照。最后 20 秒分别保持固定绕圈，或按威胁走位、捡爱心和用必杀。
    // 两者都在首领靠近和最后六秒停止普通攻击，以便把首领战拖入加时。
    const bossAt=stages[stage-1].bossAt
    const circling=(mode==='slow'||mode==='circle')&&s.time>=bossAt-16&&s.time<s.duration+1
    if(circling&&(mode==='circle'||!s.horde.final)){
      const angle=.5*(s.time-(bossAt-3))
      const goal=s.scene==='yard'?{x:560*Math.cos(angle),y:260+294*Math.sin(angle)}:
        s.exits.find(d=>d.to==='yard')||s.exits.find(d=>d.to==='class')
      u=last={x:goal.x-s.player.x,y:goal.y-s.player.y,dash:s.time>bossAt-1&&!s.player.cd}
    }
    const dodge=circling&&s.boss&&(s.time>=s.duration-6||Math.hypot(s.boss.x-s.player.x,s.boss.y-s.player.y)<=230)
    pressed=!dodge&&!u.dash&&!u.ultimate&&tapAttack(s,pressed)
    s.update(1/fps,u.x,u.y,u.dash,u.ultimate,pressed)
  }
  const label='第 '+stage+' 关 '+stages[stage-1].name
  if(mode==='circle'){
    assert.equal(s.state,'lost','保留三格必杀只绕圈，不能靠自动恢复硬扛最后尸潮')
    assert.ok(s.saved===3 && s.player.hp===0 && s.time>=s.duration-20 && s.time<s.duration && s.boss)
    assert.equal(s.energy,300)
    console.log(label+'，固定绕圈在 '+s.time.toFixed(1)+' 秒倒下，三格必杀均未使用。')
    return
  }
  assert.equal(s.state,'won',label+' '+mode+' '+s.time.toFixed(2)+' 秒实战未完成')
  assert.deepEqual(timeCards,[10,30,50,70,90,110,130,150,170],label+' 存活奖励应恰好发放九次')
  assert.deepEqual(waves,[1,2,3],label+' 应完整经历三波')
  assert.equal(s.pending,0)
  assert.ok(s.saved===3&&s.bossDefeated&&s.time>=s.duration)
  assert.ok(down!==null&&s.time+1e-8>=down+10&&!s.horde.active,label+' 反扑尚未结束')
  assert.deepEqual([...finalTicks],Array.from({length:20},(_,i)=>20-i),label+' 最后 20 秒未完整走完')
  assert.deepEqual([...revengeTicks],Array.from({length:10},(_,i)=>10-i),label+' 反扑 10 秒未完整走完')
  assert.equal(phases.at(-1),'clear')
  if(mode==='usual'){
    assert.equal(shown.size,3,label+' 救援对象数')
    assert.ok(seen.has('survive')&&seen.has('boss'))
    assert.ok(casts>0,label+' 未出现首领大招预警')
    for(const name of shown)checks.people.add(name)
    console.log(label+'，'+[...shown].join('、')+'。'+phases.map(p=>descriptions[p]).join(' → '))
  }else if(mode==='late'){
    assert.ok(hadBossWhileMissing&&late&&s.time>=s.duration+2,'加时仍需优先救援')
  }else if(mode==='slow'){
    assert.ok(s.overtime&&down>=s.duration&&s.time+1e-8>=s.duration+10,'加时击败首领后仍需存活 10 秒')
    console.log(label+'，主动求生在 '+down.toFixed(1)+' 秒击退首领，'+s.time.toFixed(1)+' 秒通关。')
  }
  return s.carry()
}
for(let stage=1;stage<=8;stage++){
  const s=create({stage,seed:stage})
  assert.deepEqual(s.allTeachers.map(t=>t.at),[0,0,0])
  assert.equal(inspect(readOnly(s)).kind,'rescue')
}
reverseRoute()
wrongDoor()
followHeart()
if(process.argv.includes('--routes'))process.exit(0)
let carry=null
for(let stage=1;stage<=8;stage++)carry=run(stage,'usual',carry)
run(1,'late')
run(3,'circle')
run(3,'slow')
assert.equal(checks.people.size,24)
assert.equal(checks.left.size,24,'八关的 24 位师生都应实际完成 30 秒助战并离队')
assert.equal(checks.rooms.size,6)
assert.ok(checks.turns>0,'未实际覆盖教室绕桌指引')
assert.ok(checks.overtimeBoss&&checks.overtimeRescue&&checks.holds)
console.log('八关 24 名师生、六个场景、进门立即出现、逆序救援、跨房间跟随、各自助战 30 秒后撤离并保留救援进度、低血指引与拾取爱心、教室绕桌、漏救加时、八种首领大招与闪避提示、首领加时和提前击败守到结束均通过。共核验 '+checks.frames+' 次引导。')
