'use strict'
// 无尽模式实战模拟。仅移动、出招、选择技能，不改动生命、敌人和时间。
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs')
const tools=fs.existsSync(path.join(__dirname,'skill-run.cjs'))?__dirname:path.resolve(__dirname,'../..')
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../Mengzi-WeChat'))
const {create,objective}=require(path.join(dir,'sim'))
const {play,pick,tapAttack,claimPending}=require(path.join(tools,'skill-run.cjs'))
const fps=30
function playTest(seed,mode){
 const s=create({seed,width:900,height:420,endless:true})
 let m,last,scene,pressed=false,peak=0,round=0,incoming=0,events=[]
 for(let frame=0;frame<fps*1200;frame++){
  claimPending(s)
  while(s.state==='choice')assert(s.choose(pick(s)))
  if(s.state!=='playing')break
  if(!last||frame%4===0||scene!==s.scene) {
   m=last=mode==='原地'||mode==='挂机'?{x:0,y:0}:play(s,last)
   scene=s.scene
  }else m={x:last.x,y:last.y}
  pressed=mode!=='挂机'&&!m.dash&&!m.ultimate&&tapAttack(s,pressed)&&(mode!=='慢攻'||frame%15===0)
  s.update(1/fps,m.x,m.y,m.dash,m.ultimate,pressed)
  if(s.events.includes('hurt'))incoming++
  if(round!==s.wave){
    assert.equal(s.wave,round+1)
    round=s.wave
    if(process.argv.includes('--detail'))console.log(mode,seed,'波次',round,s.waveName,'剩余',s.player.hp+'/'+s.player.maxHp,'累计受伤',incoming,'击败',s.kills,'等级',s.level,'存活升级',s.timeUpgrades)
  }
  if(s.events.includes('boss'))events.push(s.bossName)
  assert(s.waveLeft>0&&s.waveLeft<=30)
  assert(s.time<30*s.wave+1e-7&&s.time+1e-7>=30*(s.wave-1))
  assert(!s.horde.final&&!s.overtime&&s.saved===0&&s.allTeachers.length===0)
  assert(!s.horde.active||!s.boss)
  assert.equal(s.enemies.filter(e=>e.type==='boss').length,s.boss?1:0)
  peak=Math.max(peak,s.enemies.length)
  assert(peak<=100&&s.drops.length<=240)
  if(frame%30===0)assert(['survive','boss'].includes(objective(s).kind))
 }
 assert.equal(s.state,'lost','20 分钟内未自然结束，请检查后期难度')
 console.log(mode,seed,'存活',s.time.toFixed(1),'波次',s.wave,'击败',s.kills,'首领',s.endlessBossKills,'等级',s.level,'受伤',incoming,'敌群峰值',peak,'出场',events.join('、'))
 return s.time
}
for(const mode of ['挂机','原地','慢攻','熟练']){
 const results=[]
 for(let j=1;j<=Number(process.argv[3]||4);j++)results.push(playTest(j+100,mode))
 console.log(mode,'平均存活',(results.reduce((a,b)=>a+b,0)/results.length).toFixed(1))
}
