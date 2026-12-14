'use strict'
const assert = require('node:assert/strict')
const path = require('node:path')
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../Mengzi-WeChat'))
const game=require(path.join(dir,'sim.js')), rooms=require(path.join(dir,'rooms.js'))
const tick=(s,dx=0,dy=0)=>s.update(1/60,dx,dy)
const to=(s,target)=>{Object.assign(s.player,{x:target.x,y:target.y});tick(s)}
function init(stage){
  const s=game.create({stage,seed:1907+stage,carry:{ranks:{plane:1}}})
  s.player.inv=300
  assert.equal(s.allies.length,0)
  return s
}
function walkable(s,a) {
  const {left,right,top,bottom}=s.bounds
  assert(a.x>=left&&a.x<=right&&a.y>=top&&a.y<=bottom)
  if(s.scene==='class'){
    const copy={...a};rooms.resolveDesk(copy);assert.deepEqual(copy,a)
  }
}
const names=new Set(),skills=new Set()
for(let level=1;level<=8;level++){
  const s=init(level), p=s.player, template={...s.enemies[0]}
  for(let j=0;j<12&&s.saved<3;j++){
    if(s.route===s.entryLocked&&s.route){
      p.x=p.y=0
      for(let k=0;k<52;k++)tick(s)
    }
    to(s,s.route||s.target)
    assert.equal(s.allies.length,s.saved)
    for(let i=0;i<s.saved;i++){
      const a=s.allies[i]
      assert.equal(a.scene,s.scene)
      assert.equal(a.name,s.rescued[i].name)
      assert.equal(a.skill,s.rescued[i].skill)
      walkable(s,a)
    }
  }
  assert.equal(s.saved,3)
  assert.deepEqual(s.allies.map(a=>a.skill.type).sort(),['attack','heal','slow'])
  assert(!s.route&&!s.target)
  p.x=p.y=0;p.hp=p.maxHp-60
  s.combo=s.comboTime=s.energy=0
  s.shots.length=s.fx.length=s.drops.length=s.enemies.length=0
  // 后救者抵达前，同伴可能已经在前一间教室施过法。从可施法状态检验每一个技能。
  for (const a of s.allies) {a.cooldown=0;a.casts=0}
  const before=p.hp,seen=new Set()
  const dummies=Array.from({length:7},(_,i)=>({...template,id:-i-1,hp:10000,maxHp:10000,x:48+i*7,y:i*12-36,speed:0}))
  s.enemies.push(...dummies)
  for(let j=0;j<155;j++){
    tick(s)
    for(const f of s.fx)if(f.type==='ally')seen.add(f.kind)
  }
  for(const a of s.allies){
    names.add(a.name);skills.add(a.skill.name)
    assert(a.casts>0,a.name);assert(seen.has(a.skill.type),a.name)
  }
  assert(p.hp>before&&p.hp<=p.maxHp)
  assert(dummies.some(e=>e.hp<e.maxHp))
  assert(s.enemies.some(e=>e.slowFactor<1&&e.slowUntil>0))
  assert.equal(s.combo,0)
  assert.equal(s.energy,level===2?5:0)
  const track=s.allies.map(a=>({x:a.x,y:a.y,total:0}))
  for(let j=0;j<72;j++) {
    tick(s,1,0)
    s.allies.forEach((a,i)=>{
      walkable(s,a)
      const tr=track[i]
      tr.total+=Math.hypot(a.x-tr.x,a.y-tr.y)
      tr.x=a.x;tr.y=a.y
    })
  }
  s.allies.forEach((a,i)=>assert(track[i].total>48&&Math.hypot(p.x-a.x,p.y-a.y)<112,a.name+' 未跟随'))
  const passage=s.exits.find(e=>e!==s.entryLocked)
  to(s,passage)
  assert.equal(s.scene,passage.to)
  assert.equal(s.allies.length,3)
  for(const a of s.allies){
    assert.equal(a.scene,s.scene)
    assert(Math.hypot(a.x-p.x,a.y-p.y)<=90)
    walkable(s,a)
  }
}
assert.equal(names.size,24);assert.equal(skills.size,24)
function heart(x,y){return {type:'heart',x,y,value:18,age:0,magnet:false}}
{
  const s=init(1),p=s.player
  p.hp=p.maxHp/5;tick(s);assert(!s.lowHealth&&!s.healTarget)
  p.hp--;tick(s);assert(s.lowHealth&&s.healTarget.emergency&&s.healTarget.full)
  const t=s.healTarget
  for(let i=0;i<20;i++){tick(s);assert.equal(s.healTarget,t)}
  assert.equal(s.drops.filter(d=>d.emergency).length,1)
  to(s,t);assert.equal(p.hp,53);assert(!s.lowHealth&&!s.healTarget&&!s.healPoint)
  p.hp=19;tick(s)
  assert.equal(s.healTarget.value,6)
  to(s,s.healTarget);assert.equal(p.hp,25);assert(!s.lowHealth)
  s.time+=22;p.hp=10;tick(s);assert(s.healTarget.full)
  while(s.state==='choice')assert(s.choose(0))
  const prev=s.healTarget
  to(s,s.exits.find(e=>e.to==='class'))
  assert.equal(s.scene,'class');assert(!s.drops.includes(prev));assert(s.lowHealth)
  assert.equal(s.drops.filter(d=>d.emergency).length,1)
  p.hp=p.maxHp;tick(s)
  assert(!s.lowHealth&&!s.healTarget&&!s.drops.some(d=>d.emergency))
}
{
  const s=init(1),p=s.player
  const near=heart(-120,0),far=heart(350,35)
  p.hp=1;s.drops.push(far,near);tick(s)
  assert.equal(s.healTarget,near)
  near.age=38;tick(s);assert.equal(s.healTarget,far)
  assert(!s.drops.some(d=>d.emergency))
  p.hp=0;tick(s);assert.equal(s.state,'lost');assert(!s.lowHealth&&!s.healTarget)
}
{
  const s=init(1),p=s.player
  to(s,s.exits.find(e=>e.to==='class'))
  Object.assign(p,{x:-330,y:-118,hp:18})
  const h=heart(-150,-118)
  s.drops.push(h);tick(s)
  assert.equal(s.healTarget,h)
  assert.notEqual(s.healPoint,h)
  for(let i=0;i<170&&s.lowHealth;i++){
    const g=s.healPoint,theta=Math.atan2(g.y-p.y,g.x-p.x)
    tick(s,Math.cos(theta),Math.sin(theta));walkable(s,p)
  }
  assert.equal(p.hp,36);assert(!s.lowHealth)
}
{
  const s=init(1),p=s.player,template={...s.enemies[0]}
  to(s,s.target)
  const xp=s.xp,kills=s.kills
  s.enemies.length=s.fx.length=s.drops.length=s.shots.length=0
  s.combo=s.comboTime=s.energy=0
  s.enemies.push({...template,id:-9,x:p.x-100,y:p.y,hp:1,speed:0})
  for(let i=0;i<38;i++)tick(s)
  assert.equal(s.xp,xp+1);assert.equal(s.kills,kills+1)
  assert.equal(s.combo,0);assert.equal(s.energy,0)
}
console.log('八关24种助战技能、移动与穿门、伙伴击败计数、20%阈值、急救冷却、就近指引与绕桌拾取测试通过。')

// 不同帧率、真实选卡停顿与临时加成。走完时间，不直接推进时钟。
for(const stage of [1,7]){
 for(const fps of [20,30,60]){
  const s=init(stage), p=s.player, base=p.maxHp, first=s.target
  const dt=1/fps, step=()=>s.update(dt)
  for(let frame=0;frame<59;frame++)tick(s)
  to(s,first)
  const ally=s.allies[0]
  assert.equal(ally.remaining,30)
  assert.equal(p.maxHp,base+(stage===7?50:0))
  let total=0,pauses=0,heartBonus=0
  while(total<30*fps-1){
    if(s.state==='choice'){
      const view=[s.time,ally.remaining,ally.casts]
      for(let j=0;j<fps*3;j++)step()
      assert.deepEqual([s.time,ally.remaining,ally.casts],view)
      pauses++
      const id=s.choices.findIndex(c=>c.id==='heart')
      if(id>=0)heartBonus+=25
      assert(s.choose(Math.max(0,id)))
    }
    step();total++
    assert(s.allies.includes(ally))
  }
  // 第30秒有存活升级，先选择再继续计时。
  while(s.state==='choice'){
    const i=s.choices.findIndex(c=>c.id!=='heart')
    assert(s.choose(Math.max(0,i)))
  }
  assert(pauses>0)
  const casts=ally.casts
  ally.cooldown=dt-1/120  // 本帧最后一个 60 Hz 物理步才会就绪
  if(stage===7)p.hp=p.maxHp
  assert(Math.abs(ally.remaining-dt)<1e-7)
  step()
  assert(Math.abs(s.time-first.savedAt-30)<1e-7)
  assert.equal(ally.remaining,0)
  assert.equal(ally.casts,casts,'离队帧不能施法')
  assert.equal(s.allies.length,0)
  assert.equal(s.saved,1)
  assert.equal(s.rescued[0],first)
  assert(s.fx.some(f=>f.text===first.name+'已撤离'))
  assert.equal(p.maxHp,base+heartBonus)
  if(stage===7)assert.equal(p.hp,p.maxHp)
  while(s.state==='choice')assert(s.choose(0))
  to(s,first)
  assert.equal(s.allies.length,0)
  assert.equal(s.saved,1)
 }
}
console.log('20、30、60 帧下精确到期。选卡冻结、到期不再施法、临时上限撤销、重复经过不再入队均通过。')
