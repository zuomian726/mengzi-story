'use strict'
// node tests/pace.cjs Mengzi-WeChat 4 [--active|--compare] [--retries=1] [--stages=1,4,8] [--tap-frames=15]
// 比较相同种子下的关卡推荐配装。连续挑战另行统计，只有过关才带入下一关。
const path = require('node:path')
const local = require('node:fs').existsSync(path.join(__dirname,'sim.js')) ? __dirname : path.join(__dirname,'../Mengzi-WeChat')
const dir = path.resolve(process.argv[2] || local)
const n = Number(process.argv[3] || 4)
const flags = process.argv.slice(4)
const arg = (name,fallback)=>(flags.find(v=>v.startsWith('--'+name+'='))||'='+fallback).split('=')[1]
const retries = Number(arg('retries',1))
const selected = arg('stages','1,4,8').split(',').map(Number)
const interval = Number(arg('tap-frames',0))
if (!Number.isSafeInteger(n) || n < 1 || !Number.isInteger(retries) || retries < 0 || retries > 6 ||
    flags.includes('--active') && flags.includes('--compare') ||
    flags.some(v=>! /^(?:--active|--compare|--retries=[0-6]|--stages=[1-8](?:,[1-8])*|--tap-frames=(?:[2-9]|[1-9][0-9]))$/.test(v))) {
  throw Error('用法：node tests/pace.cjs 目录 种子数 [--active|--compare] [--retries=0…6] [--stages=1,4,8] [--tap-frames=15]')
}
const {create,stages} = require(path.join(dir,'sim.js'))
const {play,pick,tapAttack,claimPending,checkTimeline} = require('./skill-run.cjs')
const FPS=30
function trial(mode,stage,seed,carry) {
  const s=create({stage,seed,carry,width:900,height:420})
  const initial=s.level,initialKills=s.xp
  // 开局站桩不会遇到队友。另测按正常操作救齐三人后停手或只点普攻。
  const stopAfterRescue=mode==='救齐后挂机'||mode==='救齐后原地出招'
  let last,scene,until=0,hits=0,low=1,loss=0,pressed=false
  let final=false,revenge=false,overlap=false,peak=0
  const times=[]
  let items=0,skills=0,timeCards=0,rescuedAt=null
  checkTimeline(s)
  for(let frame=0;frame<FPS*(s.duration+65);frame++) {
    claimPending(s)
    while(s.state==='choice'){
      if(s.choiceKind==='item')items++
      else {
        if(s.choiceSource==='time'){
          if(s.choiceAt!==10+20*timeCards)throw Error('存活奖励时刻错误')
          timeCards++
        }else if(s.choiceSource!=='kill')throw Error('技能奖励来源错误')
        skills++
      }
      if(!s.choose(pick(s)))throw Error('选卡失败')
    }
    if(s.state!=='playing')break
    const rescuing=stopAfterRescue&&s.saved<3
    const move=rescuing||mode==='主动走位出招'||mode==='只走位'
    const attack=rescuing||mode==='主动走位出招'||mode==='原地出招'||mode==='救齐后原地出招'
    let input={}
    if(move){
      if(!last || s.time>=until || s.scene!==scene) {
        input=last=play(s,last)
        scene=s.scene
        until=s.time+4/FPS-1e-7
      }else input={x:last.x,y:last.y}
    }
    const hp=s.player.hp,level=s.level
    const dash=attack&&input.dash,ultimate=attack&&input.ultimate
    pressed=attack&&!dash&&!ultimate&&(interval?frame%interval===0:tapAttack(s,pressed))
    s.update(1/FPS,input.x,input.y,dash,ultimate,pressed)
    checkTimeline(s)
    if(s.horde.active){
      if(s.state==='choice')throw Error('尸潮中升级自动弹窗')
      if(s.horde.final>0)final=true
      if(s.horde.revenge>0)revenge=true
      if(s.horde.overlap)overlap=true
      peak=Math.max(peak,s.enemies.length)
    }
    if(s.saved===3&&rescuedAt===null)rescuedAt=s.time
    // 记录实际通过存活和击败升级的时刻，不能把领取时刻算作升级时刻。
    for(let n=level;n<s.level;n++)times.push(s.time)
    if(s.superTime>0&&s.state==='choice')throw Error('必杀被选卡中断')
    if(s.events.includes('hurt'))hits++
    loss+=Math.max(0,hp-s.player.hp)
    low=Math.min(low,s.player.hp/s.player.maxHp)
  }
  if(s.state==='won'){
    checkTimeline(s)
    if(!final||!revenge||!peak)throw Error('通关未完整经历两轮尸潮')
    if(s.pending||skills!==times.length||s.need!==60||timeCards!==9||times.length!==timeCards+Math.floor((initialKills+s.kills)/60)||times.length!==s.level-initial||
       s.xp!==(initialKills+s.kills)%60||items!==(stage===1?1:0))throw Error('通关结算不符，第 '+stage+' 关，种子 '+seed)
  }
  return {won:s.state==='won',timeout:s.state!=='won'&&s.state!=='lost',carry:s.state==='won'?s.carry():null,
    time:s.time,up:s.level-initial,times,hits,low,loss,strikes:s.strikes,kills:s.kills,alive:s.player.hp>0,rescuedAt,final,revenge,overlap,peak}
}
function empty(){
  return {entered:0,won:0,first:0,timeout:0,tries:0,up:0,hits:0,low:0,time:0,firstAt:[],gaps:[],loss:0,strikes:0,kills:0,alive:0,rescue:[],final:0,revenge:0,overlap:0,peak:0}
}
function add(row,t,retry) {
  row.tries++
  if(t.timeout)row.timeout++
  if(t.won)row.won++
  // 每个种子、每关只取首次尝试统计节奏，避免把多次失败当作多份独立样本。
  if(retry)return
  row.entered++
  if(t.won)row.first++
  for(const k of ['up','hits','low','time','loss','strikes','kills','alive','final','revenge','overlap'])row[k]+=t[k]
  row.peak=Math.max(row.peak,t.peak)
  if(t.times.length)row.firstAt.push(t.times[0])
  if(t.rescuedAt!==null)row.rescue.push(t.rescuedAt)
  for(let i=1;i<t.times.length;i++)row.gaps.push(t.times[i]-t.times[i-1])
}
const mean=arr=>arr.length?(arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(1):'—'
const pct=(a,b)=>b?(a*100/b).toFixed(0)+'%':'—'
function compare() {
  console.log('同关同种子推荐配装，各 '+n+' 局。原地出招只点普攻。救齐后两组先正常救人，再停手或只点普攻。各组均正常选卡。')
  console.log('关  操作  通关  存活  超时  生存秒  受伤次  失血量  最低血量  出招  击退  救齐  最后尸潮局  反扑局  重叠局  尸潮敌数峰值')
  for(const stage of selected)for(const mode of ['原地不动','只走位','原地出招','救齐后挂机','救齐后原地出招','主动走位出招']){
    const row=empty()
    for(let seed=1;seed<=n;seed++)add(row,trial(mode,stage,seed*100+stage,null),0)
    const avg=k=>(row[k]/n).toFixed(1)
    console.log([stage,mode,row.won+'/'+n,row.alive+'/'+n,row.timeout,avg('time'),avg('hits'),avg('loss'),pct(row.low,n),avg('strikes'),avg('kills'),row.rescue.length+'/'+n,row.final,row.revenge,row.overlap,row.peak].join('   '))
  }
}
function report() {
  const rows=stages.map(empty),total=empty()
  let done=0,first=0
  for(let seed=1;seed<=n;seed++) {
    let carry=null,clean=true,ok=true
    for(let i=0;i<stages.length;i++) {
      for(let retry=0;retry<=retries;retry++){
        const trialSeed=(seed*100+i+1+Math.imul(retry,0x9e3779b9))>>>0
        const t=trial('主动走位出招',i+1,trialSeed,carry)
        add(rows[i],t,retry)
        add(total,t,retry)
        if(t.won){carry=t.carry;break}
        clean=false
        if(retry===retries)ok=false
      }
      if(!ok)break
    }
    if(ok)done++
    if(clean)first++
  }
  console.log('连续挑战，每关最多重试 '+retries+' 次。首轮全通 '+first+'/'+n+'，最终通关 '+done+'/'+n+'，重试 '+(total.tries-total.entered)+'，超时 '+total.timeout)
  console.log('关  过/入  首过率  完成率  击败  技能升级  首升秒  间隔秒  受伤次  失血量  最低血量  出招  时长秒  救齐秒')
  for(let i=0;i<=rows.length;i++){
    const row=rows[i]||total
    const name=i===rows.length?'均':String(i+1)
    if(!row.entered){console.log(name,' 未到达');continue}
    const avg=k=>(row[k]/row.entered).toFixed(1)
    console.log([name,row.won+'/'+row.entered,pct(row.first,row.entered),pct(row.won,row.entered),avg('kills'),avg('up'),mean(row.firstAt),
      mean(row.gaps),avg('hits'),avg('loss'),pct(row.low,row.entered),avg('strikes'),avg('time'),mean(row.rescue)].join('   '))
  }
}
console.log('900×420，30 帧/秒。每关 180 秒，三波各 60 秒，第三波开始首领战。按首局统计战斗时间和逐帧生命下降量之和。超过关卡时长 65 秒仍未分胜负计作超时，存活包含通关与超时。')
console.log(interval?'固定每 '+interval+' 帧点按一次，遇冲刺或必杀时跳过。':'根据出招冷却及时点按，遇冲刺或必杀时跳过。')
if(!flags.includes('--active'))compare()
if(!flags.includes('--compare'))report()
