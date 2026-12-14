'use strict'
// node tests/durability.cjs Mengzi-WeChat [--strict]
// 受控单体战斗。保留游戏真实出生的敌人血量、动作、击退和技能逻辑，仅把它单独放入攻击距离。
// 回旋踢和震地测试先空挥前置招式，避免预先损伤目标。每次按键后再观察 0.75 秒联动伤害。
// 对比连续按键时，从冲拳开始在冷却允许时再按下一次，统计目标倒下所需的出招次数。
const assert=require('node:assert/strict')
const path=require('node:path')
const local=require('node:fs').existsSync(path.join(__dirname,'../sim.js'))?'..':'../Mengzi-WeChat'
const dir=path.resolve(process.argv.slice(2).find(v=>v!=='--strict')||path.join(__dirname,local))
const {create,skills}=require(path.join(dir,'sim.js'))
const dt=1/60,strict=process.argv.includes('--strict')
const profiles=[
  {name:'第一关开局',stage:1},
  {name:'第一关救援后',stage:1,rescued:true},
  {name:'第一关强化后',stage:1,rescued:true,carry:{ranks:{plane:3,bolt:1}}},
  {name:'第四关推荐',stage:4},
  {name:'第八关推荐',stage:8},
  {name:'第八关满技能',stage:8,carry:{ranks:Object.fromEntries(skills.map(c=>[c.id,c.max])),mastery:{power:5}}}
]
const attacks=['punch','kick','smash']
const distances=[28,39,48,56,62,68], count=distances.length*8
const pct=x=>Math.round(100*x/count)+'%'
function setup(profile,type,idx,move=1){
  const s=create({...profile,width:900,height:420,seed:idx+1})
  const e=s.enemies.find(z=>z.type===type&&!z.elite&&!z.chaser)
  assert.ok(e && e.hp===e.maxHp)
  // 只隔离非目标敌人，不改动目标生命或主角属性。
  const emptyFrame=(dx=0,attack=false)=>{
    s.enemies.length=0
    s.update(dt,dx,0,false,false,attack)
  }
  if(profile.rescued){
    for(let i=0;i<100&&!s.saved;i++)emptyFrame(1)
    assert.equal(s.saved,1)
  }
  for(let j=1;j<move;j++){
    emptyFrame(0,true)
    assert.ok(s.events.includes(attacks[j-1]))
    while(s.strikeCD>dt+1e-8)emptyFrame()
  }
  const r=distances[idx%distances.length],a=Math.floor(idx/distances.length)*Math.PI/4
  e.x=s.player.x+r*Math.cos(a);e.y=s.player.y+r*Math.sin(a)
  let hp=e.hp,first=null,hits=0
  // 只观察生命写入，区分第一段物理命中与后续附带技能；不改变伤害。
  Object.defineProperty(e,'hp',{enumerable:true,configurable:true,get(){return hp},set(v){
    if(v<hp){hits++; if(first===null)first=v}
    hp=v
  }})
  function frame(attack=false,ultimate=false){
    assert.equal(s.state,'playing')
    s.enemies.length=0
    if(!e.dead)s.enemies.push(e)
    s.update(dt,0,0,false,ultimate,attack)
  }
  return {s,e,frame,get first(){return first},get hits(){return hits}}
}
function single(profile,type,k,move){
  const t=setup(profile,type,k,move)
  const {s,e,frame}=t
  frame(true)
  assert.ok(s.events.includes(attacks[move-1]))
  assert.notEqual(t.first,null,'测试目标必须被第一击命中')
  for(let i=1;i<45&&!e.dead;i++)frame()
  assert.equal(s.strikes,move)
  return {physical:t.first<=0,dead:!!e.dead}
}
function combo(profile,type,k){
  const t=setup(profile,type,k)
  const {s,e,frame}=t
  for(let i=0;i<60*5&&!e.dead;i++)frame(s.strikeCD<=dt+1e-8)
  assert.ok(e.dead,'持续按键应能击败目标')
  assert.equal(s.kills,1)
  return {strikes:s.strikes,hp:e.maxHp,level:s.level,hits:t.hits}
}
function superMove(profile,type,k){
  const {s,e,frame}=setup(profile,type,k)
  s.energy=100
  frame(false,true)
  assert.ok(s.events.includes('super'))
  return !!e.dead
}
console.log('每行每招 '+count+' 个满血目标，6 种距离 × 8 个方位。百分比为第一段直接击杀率 / 一次点按含后续 0.75 秒联动的击杀率。')
console.log('配装  目标 等级 生命  冲拳  回旋踢  震地  连打按键次数与样本数  必杀击杀率')
let failures=0
for(const profile of profiles){
  for(const type of ['normal','runner']){
    const stats=attacks.map(()=>({physical:0,dead:0})),hist={}
    let cleared=0,info
    for(let i=0;i<count;i++){
      for(let j=0;j<stats.length;j++){
        const one=single(profile,type,i,j+1)
        stats[j].physical+=one.physical
        stats[j].dead+=one.dead
      }
      info=combo(profile,type,i)
      hist[info.strikes]=(hist[info.strikes]||0)+1
      cleared+=superMove(profile,type,i)
    }
    const text=Object.entries(hist).map(([k,n])=>k+'按×'+n).join('，')
    console.log([profile.name,type==='normal'?'普通':'快跑',info.level,info.hp,...stats.map(c=>pct(c.physical)+'/'+pct(c.dead)),text,pct(cleared)].join('   '))
    if(stats.some(c=>c.dead)||hist[1]||cleared!==count)failures++
  }
}
if(strict)assert.equal(failures,0,'存在满血小怪被一次按键击败，或满气必杀无法收割的样本')
