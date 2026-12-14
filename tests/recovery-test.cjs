// 用真实模拟器和受控战斗状态分别检查数值、存活奖励与并发结算。
'use strict'
const path=require('node:path'),assert=require('node:assert/strict')
const game=require(path.resolve(process.argv[2]||path.join(__dirname,'../Mengzi-WeChat'),'sim.js'))
const sample=(ranks={},mastery={})=>{
 const s=game.create({seed:422,stage:1,carry:{ranks:{plane:1,...ranks},mastery}})
 s.player.inv=50
 s.drops.length=0
 return s
}
const tick=(s,n)=>{for(let i=0;i<n;i++)s.update(1/60,0,0)}
const targets=(s,n,range=28)=>{
 const e=s.enemies[0]
 s.enemies.length=0
 for(let i=0;i<n;i++)s.enemies.push({...e,x:range,y:0,id:500+i})
}
for (let rank=1;rank<=3;rank++) {
 const s=sample({regen:rank})
 s.player.hp=75
 tick(s,359);assert.equal(s.player.hp,75)
 tick(s,1);assert.equal(s.player.hp,75+[0,3,5,8][rank])
 const a=sample({leech:rank})
 a.player.hp=50
 targets(a,25)
 a.update(1/60,0,0,false,false,true)
 assert(a.combo>=12)
 assert.equal(a.player.hp,50+[0,3,5,7][rank])
 tick(a,26);a.update(1/60,0,0,false,false,true)
 assert.equal(a.player.hp,50+[0,3,5,7][rank])
 const g=sample({guard:rank})
 g.player.inv=0;targets(g,1,0);g.enemies[0].damage=50
 tick(g,1)
 assert.equal(g.player.hp,120-[0,46,43,40][rank])
}
const cap=sample({regen:3},{regen:5})
cap.player.hp=119;tick(cap,360);assert.equal(cap.player.hp,120)
const s=sample()
s.time=9.995;s.xp=59;s.energy=270
targets(s,4)
s.update(1/60,0,0,false,true)
assert.equal(s.state,'playing');assert.equal(s.pending,2)
assert.equal(s.level,3);assert.equal(s.xp,s.kills-1);assert.equal(s.timeUpgrades,1)
assert.equal(s.energy,170)
tick(s,48)
assert(s.claimSkills());assert.equal(s.choiceSource,'time');assert.equal(s.choiceAt,10)
assert.deepEqual(s.choices.map(c=>c.id).slice(1),['regen','leech'])
let before=s.time;tick(s,90);assert.equal(s.time,before)
s.choose(1);assert.equal(s.choiceSource,'kill');assert.equal(s.choiceAt,0)
s.choose(0);assert.equal(s.pending,0);assert.equal(s.ranks.regen,1)
assert.equal(s.nextTimeUpgrade,30)
const fresh=game.create({stage:2,carry:s.carry()})
assert.equal(fresh.timeUpgrades,0);assert.equal(fresh.energy,0);assert.equal(fresh.ranks.regen,1)
const bank=sample()
bank.energy=299;bank.drops.push({x:0,y:0,age:0,magnet:true,type:'xp',value:60})
tick(bank,1);assert.equal(bank.energy,300)
for(let i=2;i>=0;i--){
 bank.enemies.length=0;bank.drops.length=0
 bank.update(.01,0,0,false,true)
 assert.equal(bank.energy,i*100);assert(bank.superTime>0)
 bank.update(.01,0,0,false,true);assert.equal(bank.energy,i*100)
 tick(bank,42)
}
bank.update(.01,0,0,false,true);assert.equal(bank.superTime,0)
for(const stage of game.stages){
 const carry=game.recommended(stage.stage)
 const r=game.create({stage:stage.stage,carry})
 assert.equal(r.level,stage.recommendedLevel)
 assert.deepEqual(carry.mastery,r.mastery)
}
console.log('自动回血、吸血冷却、护身减伤、生命上限、同帧双升、必杀补领、三格存取和跨关重置均通过。')
