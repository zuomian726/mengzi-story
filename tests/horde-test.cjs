'use strict'
// 仅在本脚本控制场景、时间和生命以精确复现边界。完整对局使用 simtest.js 和 check-wx.cjs。
const assert=require('node:assert/strict'),path=require('node:path')
const root=path.resolve(process.argv[2]||path.join(__dirname,'../Mengzi-WeChat'))
const {create,objective}=require(path.join(root,'sim.js'))
const {createHorde}=require(path.join(root,'horde.js'))
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' 与 '+b+' 不一致')
const dt=1/60
function init(stage,limit=3) {
  const s=create({stage,seed:1050+stage,carry:{ranks:{plane:1}}})
  s.player.inv=500
  for(let n=0;n<15&&s.saved<limit;n++){
    if(s.route&&s.route===s.entryLocked){
      s.player.x=s.player.y=0
      for(let j=0;j<50;j++)s.update(dt)
    }
    const g=s.route||s.target
    Object.assign(s.player,{x:g.x,y:g.y})
    s.update(dt)
  }
  assert.equal(s.saved,limit)
  s.time=120-dt;s.update(dt)
  while(s.state==='choice')assert(s.choose(0))
  assert(s.boss)
  return s
}
function to(s,t,ultimate=false){
  assert(t>s.time)
  assert.equal(s.state,'playing')
  s.time=t-dt
  if(ultimate){
    assert(s.boss)
    s.boss.hp=1;s.energy=100
  }
  s.update(dt,0,0,false,ultimate)
  near(s.time,t)
  while(s.state==='choice')assert(s.choose(0))
}
function run(stage,at){
  const s=init(stage)
  if(at>160){to(s,160);assert.equal(s.horde.final,20);assert(s.boss&&!s.boss.swarm)}
  if(at>180){to(s,180);assert(s.overtime&&!s.horde.active)}
  to(s,at,true)
  assert.equal(s.bossDownAt,s.time)
  assert(s.bossDefeated&&!s.boss)
  assert(s.events.includes('swarm'))
  near(s.horde.revenge,10)
  assert.equal(s.horde.overlap,at>=160&&at<180)
  assert.equal(s.state,'playing')
  assert(s.enemies.length>=15)
  for(const e of s.enemies){
    assert(e.swarm&&e.hp>0&&e.maxHp>e.baseLife&&e.damage>e.baseDamage&&e.speed>e.baseSpeed)
  }
  const finish=Math.max(180,at+10)
  if(at<160){
    to(s,at+9.95)
    assert(s.horde.revenge>0)
    to(s,at+10)
    assert(!s.horde.revenge)
    if(at+10<160){assert(!s.horde.active);to(s,160)}
    if(at+10===160)assert(s.horde.final===20)
  }
  if(at>170&&at<180){
    to(s,180)
    assert(s.overtime&&s.horde.active&&!s.horde.final)
    near(s.horde.revenge,finish-180)
    assert.equal(objective(s).kind,'hold')
    assert.equal(objective(s).seconds,Math.ceil(finish-180-1e-8))
    // 穿门仍须完成剩余反扑。此时尚未到发道具与存档的时刻。
    const door=s.exits.find(d=>d!==s.entryLocked)
    Object.assign(s.player,{x:door.x,y:door.y})
    s.update(dt)
    assert.equal(s.scene,door.to)
    near(s.horde.revenge,finish-s.time)
    assert.equal(s.bossDownAt,at)
  }
  to(s,finish-.1)
  assert(s.horde.active&&s.state==='playing'&&!s.itemReward)
  for(let n=0;n<90&&s.state!=='won';n++){
    if(s.state==='choice')assert(s.choose(0))
    else s.update(dt)
  }
  assert.equal(s.state,'won')
  assert(!s.horde.active&&!s.pending&&s.player.hp>0)
  assert(s.time>=finish-1e-8&&s.time<finish+1)
  assert.equal(s.timeUpgrades,9)
}
for(let stage=1;stage<=8;stage++)for(const at of [140,150,158,160,165,170,174,179.75,180,183])run(stage,at)
{
  const s=init(2,0)
  to(s,174,true);to(s,185)
  assert.equal(s.state,'playing');assert.equal(objective(s).kind,'rescue')
  assert(!s.horde.active&&s.overtime)
}
{
  const s=init(4)
  to(s,174,true);to(s,182)
  s.player.inv=0;s.player.hp=1
  Object.assign(s.enemies[0],{x:s.player.x,y:s.player.y,charge:0,warn:0,kx:0,ky:0})
  s.update(dt)
  assert.equal(s.state,'lost')
  const again=create({stage:4,seed:1054})
  assert.equal(again.bossDownAt,null);assert(!again.horde.active&&again.time===0)
}
{
  // 不出招时场上敌人达到调度上限，切换倍率不会叠乘或给残血敌人补满生命。
  const e={type:'normal',x:0,y:0,hp:49,maxHp:100,damage:25,speed:100}
  const s={time:154,player:{x:0,y:0},duration:180,bossDownAt:154,horde:{final:0,revenge:0},width:840,height:390,enemies:[e],stage:8,shake:0}
  let events=[]
  function spawn(type,elite,x,y){const z={type,x,y,hp:100,maxHp:100,damage:25,speed:100};s.enemies.push(z);return z}
  const h=createHorde(s,spawn,()=>{},()=>{},x=>events.push(x))
  for(let f=0;f<=26*60;f++){
    s.time=154+f/60
    h.advance()
    assert(s.enemies.length<=96)
    const max=f<360?150:f<600?175:f<1560?160:100
    assert.equal(e.maxHp,max)
    assert(Math.abs(e.hp/e.maxHp-.49)<=.012)
    if(f===360)assert(s.horde.overlap)
    if(f===600)assert(!s.horde.overlap&&s.horde.final>0)
  }
  assert(s.enemies.length>=70)
  assert.equal(e.damage,25);assert.equal(e.speed,100);assert(!e.swarm)
  assert.equal(events.filter(e=>e==='swarm').length,2)
}
console.log('八关共80组击败时机与延迟结算、漏救、跨门、加时失败重试、尸潮属性还原和人数上限通过。')
