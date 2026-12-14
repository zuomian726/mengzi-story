'use strict'
// node tests/skill-run.cjs Mengzi-WeChat 8
// 以熟练操作模型连续挑战八关。仅使用游戏的摇杆、按键、选卡和重抽接口。
const path = require('node:path')
const local = require('node:fs').existsSync(path.join(__dirname,'sim.js')) ? __dirname : path.join(__dirname,'../Mengzi-WeChat')
const dir = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : local)
const count = require.main===module ? Number(process.argv[3] || 8) : 1
if (!Number.isSafeInteger(count) || count < 1) throw Error('请输入正整数种子数')
const {create, stages} = require(path.join(dir, 'sim.js'))
const {waypoint, desks} = require(path.join(dir, 'rooms.js'))
const FPS = 30, RETRIES = 6
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
const dirs = Array.from({length:16}, (_,i) => ({x:Math.cos(i*Math.PI/8), y:Math.sin(i*Math.PI/8)}))

// 首关先选攻击技能，结算选吸铁石。之后优先群攻，低血量时优先恢复。
function pick(s) {
  if (s.choiceKind === 'item') return Math.max(0,s.choices.findIndex(c=>c.id==='magnet'))
  const critical = s.player.hp < .55*s.player.maxHp
  const wanted = s.stage===1 ? '' : critical ? 'heart' : !s.ranks.magnet ? 'magnet' : ''
  if (wanted && s.rerolls && !s.choices.some(c => c.id === wanted)) s.reroll()
  const ranks = {magnet:130,power:95,plane:92,bolt:90,speaker:88,ball:82,star:68,heart:74,speed:73,regen:79,leech:86,guard:77}
  let best = -Infinity, selected = 0
  s.choices.forEach((c,i) => {
    let score = ranks[c.id] + c.level*2 + (c.level === 5 ? 14 : 0)
    if (c.id === 'speed' && c.level === 1) score += 16
    if (c.advanced) score = ({power:91,bolt:85,speaker:87,magnet:75,plane:80,ball:77,heart:71,star:62,speed:52,regen:64,leech:69,guard:63})[c.id] - c.tier*2
    if (c.id === 'heart' && critical) score = 170
    if (score > best) {best = score; selected = i}
  })
  return selected
}

// 约每 0.13 秒调一次方向。根据视野中掉落、红线、追兵、弹道和红圈，估算各移动方向的危险。
// 只在教室用地图的桌角路径修正救援方向。
function play(s, last) {
  const p = s.player, b = s.bounds
  let goal = s.route || s.target
  if (goal && goal === s.entryLocked) goal = {x:0,y:(b.top+b.bottom)/2}
  if (goal && s.scene === 'class') goal = waypoint(p,goal)
  const visible = a => Math.abs(a.x-p.x)<s.width*.5 && Math.abs(a.y-p.y)<s.height*.5
  const loot = []
  let pickup = null, value = 0, danger = false
  for (const d of s.drops) {
    if (d.magnet || !visible(d)) continue
    if (d.type === 'xp') {loot.push(d); continue}
    const worth = d.type === 'heart' ? Math.min(110, (p.maxHp-p.hp)*2.4) : 51
    const score = worth - dist(d,p)*.13
    if (score > value) {value = score; pickup = d}
  }
  const threats = [], strikes = []
  for (const e of s.enemies) {
    if (!visible(e)) continue
    const distance = dist(p,e)
    if (e.warn || e.charge) {
      const v = e.type==='boss'?497:400
      const length = e.line ? dist({x:e.line.x2,y:e.line.y2},e.line) : e.type==='boss'?298:184
      strikes.push({x:e.x,y:e.y,r:e.r+20,vx:v*Math.cos(e.angle),vy:v*Math.sin(e.angle),
        from:e.warn,until:e.warn+(e.charge || length/v)})
      if (e.charge && distance<105) danger=true
    } else if (distance < 205) {
      if (distance<e.r+(e.chaser?48:25)) danger=true
      threats.push({x:e.x,y:e.y,r:e.r+10,speed:e.speed,weight:e.chaser||e.elite||e.type==='boss'?1:.35})
    }
  }
  for (const q of s.shots) if(q.type==='orb' && dist(q,p)<155) {
    strikes.push({x:q.x,y:q.y,r:23,vx:q.vx,vy:q.vy,from:0,until:q.life})
    if(dist(q,p)<38) danger=true
  }
  const zones = s.fx.filter(f => f.type==='circle' && visible(f))
  if(zones.some(f=>f.life-f.t<.23 && dist(f,p)<f.r+8)) danger=true
  const superMove = s.energy>=100 && !s.superTime && p.inv<.3 && (danger || !!s.boss || s.enemies.length>20 || strikes.length>0)
  const dashReady = !superMove && !p.cd && !p.dash && p.inv<.2
  const speed = 132*(1+.12*s.ranks.speed)
  const toward = goal || pickup
  let best = -Infinity, chosen
  const candidates = dirs.slice()
  if(toward){
    const d = dist(toward,p)||1
    candidates.push({x:(toward.x-p.x)/d,y:(toward.y-p.y)/d})
  }
  for (const dir of candidates) {
    // 同一方向比较持续走位与短冲刺。冲刺能穿过眼前的敌人，落地后仍需检查安全。
    for (let fast=0;fast<=(dashReady?1:0);fast++){
      let score = fast ? (danger ? 8 : -23) : 0
      if(last) score += 6*(last.x*dir.x+last.y*dir.y)
      const immunity = superMove ? 1 : fast ? .33 : p.inv
      const travel = t => fast ? Math.min(t,.17)*690+Math.max(t-.17,0)*speed : t*speed
      const length = travel(.43)
      const x = p.x+dir.x*length, y=p.y+dir.y*length
      const edge = Math.min(x-b.left, b.right-x, y-b.top, b.bottom-y)
      const approaching = s.route && dist(p,s.route)<length+45
      if (!approaching && edge<42) score -= Math.min(88,(42-edge)*.57)
      if (s.scene==='class' && desks.some(d=>x>d.left&&x<d.right&&y>d.top&&y<d.bottom)) score-=40
      for(const door of s.exits) {
        if(door!==s.route && Math.hypot(x-door.x,y-door.y)<door.r+15)score-=110
      }
      if(goal) score += (dist(goal,p)-Math.hypot(goal.x-x,goal.y-y))*.65
      if(pickup) score += (dist(pickup,p)-Math.hypot(pickup.x-x,pickup.y-y))*Math.min(.5,value/128)*(goal ? .32 : 1)
      if(!goal){
        let take=0
        for(const d of loot){
          const r2=(d.x-x)**2+(d.y-y)**2
          if(r2<36000) take+=d.value*(1-r2/36000)
        }
        score+=Math.min(45,take*1.3)
        if(s.boss) score-=.24*Math.abs(100-Math.hypot(x-s.boss.x,y-s.boss.y))
        else score-=.035*Math.hypot(x,y-(b.top+b.bottom)/2)
      }
      for(const f of zones){
        const t=f.life-f.t
        if(t<immunity)continue
        const distance=Math.hypot(p.x+travel(t)*dir.x-f.x,p.y+travel(t)*dir.y-f.y)
        if(distance<f.r+24)score-=(f.r+24-distance)*3.4*(t<.4?1:.5)
      }
      for (const strike of strikes) {
        let worst=0
        for(let t=Math.max(immunity,strike.from,.04); t<=Math.min(.85,strike.until); t+=.08){
          const a=p.x+travel(t)*dir.x-strike.x-strike.vx*(t-strike.from)
          const b=p.y+travel(t)*dir.y-strike.y-strike.vy*(t-strike.from)
          const r2=a*a+b*b
          if(r2<(strike.r+18)**2) worst=Math.max(worst,(strike.r+18-Math.sqrt(r2))*(t<.34?4.8:2.2))
        }
        score-=worst
      }
      for(const e of threats){
        let worst = 0
        for(const t of [.14,.29,.44]){
          if(t<immunity)continue
          const rx=p.x+travel(t)*dir.x-e.x,ry=p.y+travel(t)*dir.y-e.y
          const gap=Math.sqrt(rx*rx+ry*ry)-e.r-e.speed*t
          worst=Math.max(worst,Math.min(60,28-gap)*(t<.30?3.2:1.3))
        }
        score-=e.weight*worst
      }
      if(score>best){best=score;chosen={x:dir.x,y:dir.y,dash:!!fast,ultimate:superMove}}
    }
  }
  return chosen
}

// 每次点按后至少松开一帧，按招式冷却决定下一次出招，避免将按住误当连打。
function tapAttack(s, previous, dt=1/FPS) {
  return !previous && !s.player.dash && s.superTime <= .24 && s.strikeCD <= dt + 1e-7
}

// 模拟玩家在必杀结束的第一帧点击待领技能。已打开的选卡页由调用方依次处理。
function claimPending(s) {
  if (s.state!=='playing'||!s.pending||s.superTime>0)return false
  if (!s.claimSkills()||s.state!=='choice')throw Error('无法领取待选技能')
  return true
}

// 分开按关卡时钟和首领倒下的战斗时刻验算。两段可以交叠，但不能相互抵消或重置。
function checkHorde(s) {
  const h=s.horde,t=s.time,down=s.bossDownAt
  const fail=why=>{throw Error('第 '+s.stage+' 关 '+t.toFixed(5)+' 秒，'+why)}
  if(s.bossDefeated?(!Number.isFinite(down)||down<120||down>t+1e-8||s.boss):down!==null)
    fail('首领击败时间与首领存活状态不一致')
  const final=t+1e-8>=160&&t+1e-8<180?180-t:0
  const revenge=down!==null&&t+1e-8<down+10?down+10-t:0
  if(!h||!(h.final>=0&&Math.abs(h.final-final)<1e-7&&h.revenge>=0&&Math.abs(h.revenge-revenge)<1e-7))
    fail('最后 20 秒或击退首领后 10 秒倒计时不准确')
  if(h.active!==!!(final||revenge)||h.overlap!==!!(final&&revenge))fail('尸潮阶段标记或重叠状态错误')
  if(s.enemies.length>110)fail('丧尸数量超过 110')
  for(const e of s.enemies){
    if(e.dead)continue
    if(!!e.swarm!==(h.active&&e.type!=='boss'))fail('普通丧尸的强化状态未随尸潮切换，或首领被错误强化')
  }
  if((s.state==='won'||(s.state==='choice'&&s.choiceKind==='item'))&&
    (!s.bossDefeated||s.saved!==3||t+1e-8<180||h.active||t+1e-8<down+10))fail('两次尸潮未结束就发道具或通关')
}
// 校验玩家操作后的实际帧，不改动战斗时钟或关卡属性。
function checkTimeline(s) {
  checkHorde(s)
  const reached=Math.min(9,Math.floor((s.time+10+1e-8)/20))
  if(s.state!=='lost'&&(s.timeUpgrades!==reached||s.nextTimeUpgrade!==(reached===9?0:10+reached*20)))
    throw Error('第 '+s.stage+' 关 '+s.time+' 秒，存活升级时刻错误')
  if(s.rescued.length!==s.saved||s.allTeachers.filter(t=>t.saved).length!==s.saved)
    throw Error('第 '+s.stage+' 关 '+s.time+' 秒，救援进度错误')
  let active=0
  for(const t of s.rescued){
    if(!t.saved||!Number.isFinite(t.savedAt)||t.savedAt<0||t.savedAt>s.time)
      throw Error(t.name+' 救援时间错误')
    const left=30-(s.time-t.savedAt),ally=s.allies.find(a=>a.id===t.id)
    if(left<=1e-8){
      if(ally)throw Error(t.name+' 助战满 30 秒仍在队')
      continue
    }
    active++
    if(!ally||ally.scene!==s.scene||!(Math.abs(ally.remaining-left)<1e-6))
      throw Error('第 '+s.stage+' 关 '+s.time+' 秒，'+t.name+' 助战倒计时或所在房间错误')
  }
  if(s.allies.length!==active)throw Error('在队人数与各人助战时限不符')
  const critical=s.player.hp>0&&s.player.hp*5<s.player.maxHp&&(s.state==='playing'||s.state==='choice')
  if(s.lowHealth!==critical)throw Error('第 '+s.stage+' 关 '+s.time+' 秒，低血量状态错误')
  if(critical){
    const heart=s.healTarget
    if(!heart||heart.type!=='heart'||heart.dead||!s.drops.includes(heart))
      throw Error('低血量指引应指向本房间可拾取的爱心')
    const next=s.scene==='class'?waypoint(s.player,heart):heart
    if(!s.healPoint||s.healPoint.x!==next.x||s.healPoint.y!==next.y)throw Error('爱心指引缺少正确路点')
  }else if(s.healTarget!==null||s.healPoint!==null)throw Error('退出低血量状态后仍保留爱心指引')
  if(!(s.energy>=0&&s.energy<=300))throw Error('能量超出范围')
  if(s.duration!==180||s.waves!==3||stages[s.stage-1].bossAt!==120)
    throw Error('第 '+s.stage+' 关的三分钟、三波或首领时刻配置错误')
  if(s.wave!==(s.time<60?1:s.time<120?2:3))
    throw Error('第 '+s.stage+' 关 '+s.time+' 秒，波次错误')
  if((s.time>=120)!==!!(s.boss||s.bossDefeated))
    throw Error('第 '+s.stage+' 关 '+s.time+' 秒，首领出场时刻错误')
  if(s.state==='won'&&(s.time<180||s.saved!==3||!s.bossDefeated||s.pending||s.superTime))
    throw Error('第 '+s.stage+' 关提前结算')
  if(!s.time&&(s.allTeachers.length!==3||s.allTeachers.some(t=>t.at!==0)))throw Error('开局应可救援三位师生')
}

function campaign() {
  const rows = stages.map(()=>({tries:0,wins:0,started:0,first:0,up:0,mag:0,hits:0,max:0}))
  let done=0,clean=0
  for (let seed=1;seed<=count;seed++){
    let carry=null,retried=false,ok=true
    for(let stage=1;stage<=stages.length;stage++){
      const row = rows[stage-1]
      row.started++
      for(let retry=0;retry<=RETRIES;retry++){
        const trialSeed=(seed*100+stage+Math.imul(retry,0x9e3779b9))>>>0
        const s=create({stage,seed:trialSeed,width:900,height:420,carry})
        const level=s.level
        let input,until=0,scene=null,hits=0,pressed=false
        for(let frame=0;frame<FPS*(s.duration+65);frame++){
          checkTimeline(s)
          claimPending(s)
          // 一次清场可能连续跨过多个档位，最后一次击败也可能接着发放首关道具。
          while(s.state==='choice')if(!s.choose(pick(s)))throw Error('选卡失败')
          if(s.state!=='playing')break
          if(!input || s.time>=until || scene!==s.scene) {
            input=play(s,input);until=s.time+4/FPS-1e-7;scene=s.scene
          } else input={x:input.x,y:input.y}
          pressed=!input.dash && !input.ultimate && tapAttack(s,pressed)
          s.update(1/FPS,input.x,input.y,input.dash,input.ultimate,pressed)
          if(s.events.includes('hurt'))hits++
        }
        row.tries++;row.hits+=hits;row.max=Math.max(row.max,retry)
        if(s.state==='won'){
          checkTimeline(s)
          row.wins++;row.first+=retry===0?1:0;row.up+=s.level-level;row.mag+=s.ranks.magnet
          carry=s.carry()
          break
        }
        if(s.state!=='lost')throw Error('模拟超时，第 '+stage+' 关，种子 '+trialSeed)
        retried=true
        if(retry===RETRIES)ok=false
      }
      if(!ok)break
    }
    if(ok)done++
    if(!retried)clean++
  }
  return {rows,done,clean}
}
module.exports = { play, pick, tapAttack, claimPending, checkTimeline, checkHorde }
if (require.main===module) {
const skill=campaign()
function show(row) {
  const rate=(a,b)=>b?Math.round(100*a/b)+'%':'—'
  const avg=(a,b)=>b?(a/b).toFixed(1):'—'
  return [row.wins+'/'+row.started,rate(row.first,row.started),rate(row.wins,row.tries),avg(row.up,row.wins),avg(row.mag,row.wins),avg(row.hits,row.tries),row.max].join(' ')
}
console.log('每组 '+count+' 条战役，900×420，30 帧/秒。首过和胜率分别按战役和尝试次数统计，升级与磁铁等级只计过关局。')
console.log('关  过关/入关 首过 胜率 升级 磁铁 受伤 最多重试')
for(let i=0;i<stages.length;i++)console.log(i+1,' ',show(skill.rows[i]))
console.log('熟练模拟首轮全通 '+skill.clean+'/'+count+'，最终通关 '+skill.done+'/'+count+'。')
console.log('单关最多重试 '+RETRIES+' 次，失败沿用原配装并更换随机种子。')
}
