'use strict'
// 人工控制无敌、气槽、首领剩余生命与房间位置，以复测很长的对局和精确边界。
// 正常操作与实际存活时间另见 endless-balance.cjs 和 endless-test.cjs。
const assert=require('node:assert/strict'),path=require('node:path')
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../Mengzi-WeChat'))
const {create,stages,objective}=require(path.join(dir,'sim'))
const {timeText}=require(path.join(dir,'draw'))
assert.equal(timeText(3599),'59:59')
assert.equal(timeText(3600),'01:00:00')
assert.equal(timeText(6001),'01:40:01')
const start=()=>{
 const s=create({endless:true,stage:8,carry:{ranks:{heart:2}},seed:11,width:844,height:390})
 assert.equal(s.level,36)
 assert.equal(s.waveLeft,30)
 assert.equal(s.scene,'yard')
 assert.equal(s.boss,null)
 s.player.inv=2000
 return s
}
function auto(s){
 if(!s.superTime&&s.pending)s.claimSkills()
 while(s.state==='choice')assert(s.choose(0))
}
let peak=0
function advance(s,until,clear=false){
 while(s.time+1e-8<until){
   auto(s)
   if(clear) s.enemies.splice(0,s.enemies.length,...s.enemies.filter(e=>e.type==='boss'))
   s.update(Math.min(.1,until-s.time))
   peak=Math.max(peak,s.enemies.length)
   assert(peak<=100)
   assert(s.drops.length<=240)
   assert(s.timeUpgrades===Math.floor((s.time+10+1e-8)/20))
   assert.equal(s.wave,1+Math.floor((s.time+1e-8)/30))
   assert.equal(s.enemies.filter(e=>e.type==='boss').length,s.boss?1:0)
   assert(s.waveLeft>0&&s.waveLeft<=30)
   assert(!s.horde.final&&!s.horde.overlap&&!s.overtime&&!s.target&&!s.route)
   assert.notEqual(s.state,'won')
   assert(!s.horde.revenge||!s.boss)
   assert(['boss','survive'].includes(objective(s).kind))
 }
 auto(s)
}
function defeat(s){
 const n=s.endlessBossKills
 s.energy=100;s.boss.hp=1
 s.update(1/60,0,0,false,true)
 assert.equal(s.boss,null);assert.equal(s.endlessBossKills,n+1)
 assert(Math.abs(s.horde.revenge-10)<1e-7)
 assert(s.events.includes('swarm'))
}
{
 const s=start()
 advance(s,59.98)
 assert(!s.boss)
 advance(s,60)
 const boss=s.boss
 assert.equal(boss.name,stages[0].bossName)
 advance(s,119)
 const door=s.exits.find(e=>e.to==='class')
 s.player.x=door.x;s.player.y=door.y
 s.update(.05);assert.equal(s.scene,'class')
 assert.equal(s.boss,boss);assert.equal(s.wave,4)
 advance(s,150)
 assert.equal(s.wave,6);assert.equal(s.boss,boss)
 advance(s,174)
 defeat(s)
 const down=s.bossDownAt
 advance(s,180)
 assert.equal(s.wave,7);assert(s.horde.revenge>3.9)
 advance(s,down+10)
 assert(!s.horde.active);assert(!s.enemies.some(e=>e.swarm))
 advance(s,240)
 assert.equal(s.boss.name,stages[1].bossName)
 assert.equal(s.timeUpgrades,12)
}
{
 const s=start()
 let hp=0
 for(let j=0;j<9;j++){
   const at=60+90*j,st=stages[j%8]
   advance(s,at,true)
   assert.equal(s.wave,3*(j+1))
   const e=s.boss
   assert(e&&e.name===st.bossName&&e.ultimate===st.ultimate&&e.model===st.bossModel)
   assert(e.maxHp>hp);hp=e.maxHp
   advance(s,at+3,true)
   assert(e.cast>0&&objective(s).detail.includes(st.ultimate))
   assert.equal(e.final,j%8===7)
   defeat(s);advance(s,s.bossDownAt+10,true)
   assert.equal(s.horde.revenge,0)
   assert.equal(s.endlessBossKills,j+1)
 }
 assert.equal(s.wave,27)
}
{
 const s=start()
 // 接近下一波才击退首领，避免新首领与反扑同时压进。
 advance(s,147,true); defeat(s)
 advance(s,150,true);assert(!s.boss&&s.horde.revenge>6.9)
 advance(s,157.2,true);assert(!s.horde.active&&s.boss.name===stages[1].bossName)
}
console.log('27 波受控测试通过。首领跨波与过门、八名首领大招与轮换、反扑跨波、迟到首领、继续升级、长局计时正确。观察到的敌人数峰值为 '+peak+'。')
