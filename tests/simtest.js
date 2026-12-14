'use strict'

// 解压后在顶层运行 node tests/simtest.js Mengzi-WeChat，可加 --checks 仅查机制，或 --full 扩大种子和设备范围。
const assert = require('node:assert/strict')
const path = require('node:path')
const local = require('node:fs').existsSync(path.join(__dirname,'sim.js')) ? __dirname : path.join(__dirname,'../Mengzi-WeChat')
const src = process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : local
const { create, stages, recommended, skills } = require(path.join(src, 'sim.js'))
const rooms = require(path.join(src, 'rooms.js'))
const practiced = require('./skill-run.cjs')
const bounds = { left: -720, right: 720, top: -110, bottom: 650 }
const standard = { bounds, seed: 1, width: 800, height: 390 }

// 按游戏允许的方向和按键输入推进，模拟点按至少间隔一个松开帧。
const pressed = new WeakMap()
function fight(s, dt, u={}, slow=false) {
  const attack = !u.dash && !u.ultimate && practiced.tapAttack(s,pressed.get(s),dt) &&
    (!slow || s.time >= (slow.next || 0))
  if (slow && attack) slow.next=s.time+.42
  pressed.set(s,attack)
  const before=s.strikes
  s.update(dt,u.x,u.y,u.dash,u.ultimate,attack)
  if(s.superTime>0)assert.notEqual(s.state,'choice','必杀不能被选卡中断')
  if(s.horde.active)assert.notEqual(s.state,'choice','尸潮中应先存卡，不能打断玩家')
  practiced.claimPending(s)
  assert.ok(s.strikes === before || s.strikes === before+1)
  assert.ok(s.nextStrike >= 1 && s.nextStrike <= 3 && s.strikeCD >= 0 && s.chainLeft >= 0)
}

function testManualOnly() {
  // 初始与满级技能存档均应静默。原地不操作时不应凭空产生攻击或击退。
  for(const stage of [1,4,8]){
    const ranks=Object.fromEntries(skills.map(c=>[c.id,c.max]))
    const s=create({...standard,stage,carry:stage===8?{ranks}:undefined})
    for(let i=0;i<30*60&&s.state!=='lost';i++){
      while(s.state==='choice'){
        assert.equal(s.choiceSource,'time')
        assert.ok(s.choose(practiced.pick(s)))
      }
      s.update(1/30,0,0,false,false,false)
      assert.equal(s.strikes,0)
      assert.equal(s.kills,0)
      assert.equal(s.combo,0)
      assert.ok(!s.shots.some(q=>q.type!=='orb'))
    }
    assert.equal(s.state,'lost')
    assert.equal(s.saved,0)
    assert.equal(s.allies.length,0)
  }
  for(const fps of [20,30,60]){
    const s=create({...standard,stage:8})
    for(let i=0;i<fps*2;i++){
      s.update(1/fps,0,0,false,false,true)
      assert.equal(s.strikes,1,'按住两秒只能出一招')
      if(i>fps)assert.ok(!s.shots.some(q=>q.type==='star'),'停止点按后环绕星应消失')
    }
    assert.equal(s.nextStrike,1,'停顿后从冲拳重新开始')
    s.update(1/fps,0,0,false,false,false)
    s.update(1/fps,0,0,false,false,true)
    assert.equal(s.strikes,2)
    assert.ok(s.events.includes('punch'))
    assert.ok(s.shots.some(q=>q.type==='star'))
  }
  // 宿主的多个手指按下事件有可能落在同一渲染帧。最多缓冲本套三招，不能预存下一套。
  const rapid=create(standard)
  for(let i=0;i<15;i++)rapid.pressAttack()
  for(let i=0;i<60;i++)rapid.update(1/30)
  assert.equal(rapid.strikes,3)
  const canceled=create(standard)
  for(let i=0;i<3;i++)canceled.pressAttack()
  canceled.update(1/30)
  canceled.cancelAttacks()
  for(let i=0;i<60;i++)canceled.update(1/30)
  assert.equal(canceled.strikes,1,'暂停清空缓冲后不得续招')
}

const items=['heart','magnet','speed']
function assertSkillCards(s) {
  assert.equal(s.superTime,0)
  assert.equal(s.state,'choice')
  assert.equal(s.choiceKind,'skill')
  assert.ok(['time','kill'].includes(s.choiceSource))
  assert.equal(s.choices.length,3)
  assert.equal(new Set(s.choices.map(c=>c.id)).size,3)
  if(s.stage===1)assert.ok(s.choices.every(c=>['plane','star','ball','speaker','bolt','regen','leech','guard'].includes(c.id)),'第一关只发攻击与生存技能')
}
function assertItemCards(s) {
  practiced.checkHorde(s)
  assert.equal(s.superTime,0)
  assert.equal(s.pending,0)
  assert.equal(s.stage,1)
  assert.equal(s.state,'choice')
  assert.equal(s.choiceKind,'item')
  assert.equal(s.choiceSource,'item')
  assert.ok(s.time>=s.duration && s.bossDefeated && s.saved===3)
  assert.deepEqual(s.choices.map(c=>c.id).sort(),items)
  const cards=JSON.stringify(s.choices), rerolls=s.rerolls
  assert.equal(s.reroll(),false)
  assert.equal(s.rerolls,rerolls)
  assert.equal(JSON.stringify(s.choices),cards)
  assert.ok(!s.itemReward)
}
function points(s) {
  return Object.values(s.ranks).concat(Object.values(s.mastery)).reduce((sum,n)=>sum+n,0)
}

function testFirstChoice() {
  const s = create(standard)
  assert.equal(s.teachers.length, 1)
  assert.equal(s.teachers[0].name, '语文老师')
  assert.ok(s.enemies.length >= 10)
  assert.equal(s.choose(0), false)
  assert.equal(s.reroll(), false)
  assert.equal(s.need,60)
  assert.equal(s.xp,0)
  assert.equal(s.level,1)
  let firstHit = null
  while (s.state === 'playing' && s.time < s.duration/s.waves) {
    fight(s,1/60,{x:1,y:0})
    if (firstHit == null && s.kills) firstHit = s.time
    if(!s.timeUpgrades){assert.equal(s.state,'playing');assert.equal(s.xp,s.kills)}
    else assertSkillCards(s)
  }
  assert.ok(firstHit > 0 && firstHit < 3)
  assert.ok(s.kills<60)
  assertSkillCards(s)
  assert.equal(s.choiceSource,'time')
  assert.equal(s.choiceAt,10)
  assert.ok(Math.abs(s.time-10)<1e-7)
  for(const id of ['regen','leech'])assert.ok(s.choices.some(c=>c.id===id))
  assert.equal(s.xp,s.kills)
  assert.equal(s.level, 2)
  const before = s.time
  s.update(0.1, 0, 1, true)
  assert.equal(s.time, before)
  assert.equal(s.player.cd, 0)
  assert.equal(s.choose(-1), false)
  assert.equal(s.choose(3), false)
  const offered = new Set(s.choices.map(c => c.id))
  assert.equal(offered.size, 3)
  assert.ok(s.reroll())
  assert.equal(s.rerolls, 0)
  assertSkillCards(s)
  assert.ok(s.choices.some(c => !offered.has(c.id)))
  assert.equal(s.reroll(), false)
  const chosen = s.choices[0]
  assert.ok(s.choose(0))
  assert.equal(s.ranks[chosen.id], chosen.level)
  assert.equal(s.state, 'playing')
  assert.equal(s.choose(0), false)
  while(s.time<s.duration/s.waves && s.kills<60){
    assert.equal(s.state,'playing')
    fight(s,1/60,{x:1,y:0})
    if(s.kills<60){
      assert.equal(s.xp,s.kills)
      assert.equal(s.level,1+s.timeUpgrades)
      if(s.state==='choice'){
        assert.equal(s.choiceSource,'time')
        assert.ok(s.choose(practiced.pick(s)))
      }
    }
  }
  assert.ok(s.kills>=60)
  assertSkillCards(s)
  assert.equal(s.choiceSource,'kill')
  assert.equal(s.xp,s.kills-60)
  assert.equal(s.level,2+s.timeUpgrades)
}

function testPickupProgression() {
  const s = create(standard)
  assert.equal(s.pickupRadius, 36)
  for(let i=0;i<12;i++)s.drops.push({x:0,y:0,value:8,type:'xp',age:0,magnet:false})
  s.update(1/60)
  assert.ok(s.energy>0,'蓝晶只用来积气')
  assert.equal(s.xp,0)
  assert.equal(s.kills,0)
  assert.equal(s.level,1)
  assert.equal(s.state,'playing')
  for (const [magnet, radius] of [36,68,104,144].entries()) {
    const g = create({...standard,carry:{ranks:{plane:1,magnet}}})
    assert.equal(g.pickupRadius, radius)
    g.drops.length = 0
    g.enemies.length = 0
    const crystal = x => ({x,y:0,value:1,type:'xp',age:0,magnet:false})
    const inside = crystal(radius-1), outside = crystal(radius+1)
    g.drops.push(inside, outside)
    g.energy = 100
    g.update(1/60,0,0,false,true)
    assert.ok(inside.magnet && !outside.magnet,'必杀不得绕过拾取范围')
    const remote = crystal(420)
    g.drops.push(remote)
    for (let i=0;i<40 && !g.saved;i++) g.update(1/30,1,0)
    assert.equal(g.saved,1)
    assert.equal(remote.magnet,false,'救人不得吸取整图晶石')
  }
}

function testDashAndBounds() {
  const s = create(standard)
  s.update(0.1, 1, -1, true)
  assert.ok(s.player.y < -40 && s.player.inv > 0)
  const previous = s.player.cd
  assert.ok(s.events.includes('dash'))
  s.update(0.1, 1, -1, true)
  assert.ok(!s.events.includes('dash') && s.player.cd < previous)
  s.update(0.1, 0, -1)
  s.update(0.1, 0, -1)
  assert.equal(s.player.y, bounds.top)
  const x = s.player.x
  s.update(0, 1, 0)
  assert.equal(s.player.x, x)
}

function testBreakthrough() {
  for (const mode of ['idle','dodge','super']) {
    const s = create(standard)
    let runner, angle, touched = false, hurt = false
    for (let i = 0; i < 30 * 4.5; i++) {
      while (s.state === 'choice') assert.ok(s.choose(practiced.pick(s)))
      const u = mode === 'dodge' && runner ?
        { x: Math.sin(angle), y: -Math.cos(angle) } : {}
      const counter = mode === 'super' && runner && runner.rush
      if (counter) s.energy = 100
      s.update(1 / 30, u.x, u.y, u.dash, u.ultimate || counter)
      if (!runner) {
        runner = s.enemies.find(e => e.rush)
        if (!runner) continue
        angle = runner.angle
        assert.ok(runner.warn > 0.6 && runner.line.type === 'warn')
        assert.ok(s.enemies.some(e => e.chaser))
      }
      assert.equal(angle, runner.angle, '红线预警后禁止转向追踪')
      if (s.events.includes('hurt')) hurt = true
      for (const e of s.enemies) {
        if ((s.player.x-e.x)**2 + (s.player.y-e.y)**2 >= (e.r+8)**2) continue
        if (e === runner) touched = true
      }
    }
    assert.ok(runner)
    if (mode === 'idle') assert.ok(touched && hurt, '原地停留应遭到冲锋')
    if (mode === 'dodge') assert.equal(touched, false, '侧移应能避开锁定的冲锋')
    if (mode === 'super') assert.ok(runner.dead && !runner.rush && !hurt)
  }
}

function testProgression() {
  assert.equal(stages.length, 8)
  assert.equal(new Set(stages.map(stage=>stage.ultimate)).size,8)
  const teachers = new Set(), classmates = new Set()
  let previous = 0
  for (const stage of stages) {
    const s = create({ stage: stage.stage, seed: 91 })
    assert.equal(s.stage, stage.stage)
    assert.equal(s.level, stage.recommendedLevel)
    assert.equal(s.scene, stage.start)
    assert.equal(s.target.scene, stage.start)
    assert.equal(s.allTeachers.length, 3)
    assert.equal(s.duration,stage.duration)
    assert.deepEqual(s.allTeachers.map(t => t.at), stage.targets.map(t=>t.at))
    practiced.checkTimeline(s)
    assert.equal(s.waves,stage.waves)
    assert.equal(s.duration/s.waves,60)
    assert.equal(s.duration-stage.bossAt,60,'最后一分钟开始首领战')
    assert.deepEqual(s.allTeachers.map(t => t.at), [0,0,0])
    assert.ok(stage.ultimate&&stage.evade)
    assert.deepEqual(s.ranks, recommended(stage.stage).ranks)
    assert.ok(s.enemies[0].maxHp > previous)
    previous = s.enemies[0].maxHp
    for (const t of s.allTeachers) {
      assert.ok(t.bonus && t.name)
      if (t.kind === 'teacher') teachers.add(t.name)
      else classmates.add(t.name)
    }
  }
  assert.equal(teachers.size, 16)
  assert.equal(classmates.size, 8)
}

function testHeavySlam() {
  // 用较低攻击力的入场配装，防止普通拳脚在第三招之前击退重装怪。
  for (const action of ['wait','two','three','dash']) {
    const s=create({...standard,stage:3,carry:{ranks:{heart:3,plane:1}}})
    let enemy
    for(let i=0;i<60*10 && s.state==='playing' && !enemy;i++){
      s.update(1/60)
      enemy=s.enemies.find(e=>e.slam)
    }
    assert.ok(enemy && s.time>=6 && enemy.type==='tank' && !enemy.elite)
    const fx=enemy.slam
    assert.ok(fx.slam && fx.life>.7 && fx.type==='circle' && fx.r===75+s.stage*2)
    const dx=enemy.x-s.player.x,dy=enemy.y-s.player.y
    assert.ok(Math.hypot(dx,dy)<83)
    let dashed=false
    for(let i=0;i<70 && enemy.slam;i++) {
      assert.equal(enemy.x,fx.x)
      assert.equal(enemy.y,fx.y)
      const dash=action==='dash'&&i===0
      const attack=(action==='two'||action==='three')&&(i===0||i===2||i===4&&action==='three')
      s.update(1/60,dash?dx:0,dash?dy:0,dash,false,attack)
      if(s.events.includes('dash'))dashed=true
    }
    assert.equal(enemy.slam,null)
    assert.ok(!enemy.dead)
    if(action==='wait'||action==='two') {
      if(action==='two')assert.equal(s.strikes,2)
      assert.ok(fx.t>=fx.life && s.events.includes('hit'),'停留或只按两次不能阻止重砸')
    } else {
      assert.ok(fx.dead && fx.t<fx.life)
      assert.ok(s.fx.some(f=>f.text==='打断！'))
      if(action==='three')assert.ok(s.strikes===3 && s.events.includes('smash'))
      else assert.ok(dashed)
    }
  }
}

function testRetry() {
  const carry = recommended(8)
  const snapshot = JSON.stringify(carry)
  const options = { stage: 8, seed: 108, width: 800, height: 420, carry }
  const loss = create(options)
  for (let i = 0; i < 30 * (loss.duration+30) && loss.state !== 'lost'; i++) {
    if (loss.state === 'choice') loss.choose(practiced.pick(loss))
    loss.update(1 / 30)
  }
  assert.equal(loss.state, 'lost')
  assert.equal(loss.player.hp, 0)
  assert.ok(loss.events.includes('lose'))
  assert.equal(JSON.stringify(carry), snapshot)
  const retry = create(options)
  assert.equal(retry.stage, 8)
  assert.equal(retry.saved, 0)
  assert.deepEqual(retry.allies, [])
  assert.equal(retry.lowHealth, false)
  assert.equal(retry.healTarget, null)
  assert.equal(retry.time, 0)
  assert.equal(retry.player.hp, retry.player.maxHp)
  assert.equal(retry.level, carry.level)
  assert.deepEqual(retry.ranks, carry.ranks)
  assert.deepEqual(retry.mastery, carry.mastery)
  assert.equal(retry.xp, carry.xp)
}

function testRescueAfterTime() {
  const s = create(standard)
  let waited = false
  for (let i = 0; i < 30 * (s.duration+45) && s.state !== 'won'; i++) {
    if (s.state === 'choice') { s.choose(practiced.pick(s)); continue }
    assert.equal(s.state, 'playing')
    // 救出第二人后让模拟操作者忽略指引，仅作避险，计时结束再进走廊。
    const input = practiced.play(s.saved===2 && s.time<s.duration+2 ? {...s,route:null,target:null} : s)
    fight(s,1/30,input)
    if (s.time > s.duration && s.saved < 3) {
      assert.ok(s.overtime)
      assert.ok(s.state === 'playing' || s.state === 'choice')
      assert.ok(s.target)
      waited = true
    }
  }
  assert.ok(waited)
  assert.equal(s.saved, 3)
  assert.equal(s.state, 'won')
}

// 模拟只看救援指示的普通走位。首次仅按固定节奏出招和用必杀。
function manualInput(s, retry) {
  const t = s.route || s.target
  const p = s.player
  let x = Math.cos(0.79 * s.time), y = Math.sin(0.79 * s.time)
  if (t) {
    const goal = t === s.entryLocked ? { x: 0, y: 0 } : s.scene === 'class' ? rooms.waypoint(p, t) : t
    x = goal.x - p.x
    y = goal.y - p.y
  }
  // 初次只跟指引，失败后在被追兵贴身或首领冲锋时手动冲刺突围。
  const dash = retry && !p.cd && p.inv < .1 && s.scene !== 'class' && s.enemies.some(e =>
    (e.chaser || e.charge || e.type === 'boss') && (p.x - e.x)**2 + (p.y - e.y)**2 < 59**2)
  return { x, y, dash, ultimate: s.energy >= 100 }
}

function testStage(stage, seed, width, height, fps, mode, carry, retry) {
  const s = create({stage, seed, width, height, fps, bounds, carry})
  practiced.checkTimeline(s)
  const initial = s.level, initialKills=s.xp, initialPoints=points(s)
  let skillCount=0, timeCount=0, itemCount=0
  assert.equal(s.need,60)
  const savedSnapshot = JSON.stringify(carry)
  if (carry) {
    assert.equal(s.level, carry.level)
    assert.deepEqual(s.ranks, carry.ranks)
    assert.deepEqual(s.mastery, carry.mastery)
    assert.equal(s.xp, carry.xp)
    assert.equal(s.itemReward,carry.itemReward)
    assert.equal(s.player.maxHp, 120 + carry.ranks.heart * 25 + carry.mastery.heart * 12)
  }
  let bossAt = 0, bossEnd = 0, smash = 0, special = 0
  const route = []
  let advanced = 0, last, scene, until=0
  const slow = mode==='casual' ? {} : null
  for (let i = 0; i < (s.duration+65) * fps; i++) {
    if (s.state === 'choice') {
      const item=s.choiceKind==='item',levelBefore=s.level
      if(item){
        assert.equal(itemCount++,0)
        assertItemCards(s)
        assert.equal(timeCount,9); assert.equal(skillCount-timeCount,Math.floor((s.kills+initialKills)/60))
      } else {
        assertSkillCards(s)
        if(s.choiceSource==='time'){
          assert.equal(s.choiceAt,10+20*timeCount)
          assert.ok(++timeCount<=s.timeUpgrades)
        }
        skillCount++
        assert.ok(s.kills+initialKills>=60*(skillCount-timeCount))
      }
      for (const c of s.choices) {
        assert.ok(c.level >= 1 && c.level <= c.max && c.max <= 5)
        if (!c.advanced) assert.equal(c.level, s.ranks[c.id] + 1)
        else assert.equal(c.tier, s.mastery[c.id] + 1)
      }
      const index = mode === 'first' ? 0 : mode === 'random' ? i % 3 : practiced.pick(s)
      const pick = s.choices[index]
      assert.ok(s.choose(index))
      if(item){
        assert.equal(s.itemReward,pick.id)
        assert.equal(s.level,levelBefore)
        assert.equal(s.state,'won')
      }
      assert.equal(points(s),initialPoints+skillCount+itemCount)
      if(!pick.advanced)assert.equal(s.ranks[pick.id],pick.level)
      if (pick.advanced) {
        advanced++
        assert.equal(s.mastery[pick.id], pick.tier)
      }
      continue
    }
    if (s.state !== 'playing') break
    let u
    if(mode==='casual')u=manualInput(s,retry)
    else if(!last || scene!==s.scene || s.time>=until) {
      u=last=practiced.play(s,last)
      scene=s.scene
      until=s.time+4/30-1e-7
    } else u={x:last.x,y:last.y}
    fight(s,1/fps,u,slow)
    practiced.checkTimeline(s)
    assert.equal(s.need,60)
    if(s.state!=='lost'){
      // 每个战斗帧都要守恒，单次清场触发的连续选卡在上面的分支逐张验证。
      assert.equal(s.xp,(s.kills+initialKills)%60)
      assert.equal(s.level,initial+s.timeUpgrades+Math.floor((s.kills+initialKills)/60))
      const open=s.state==='choice'&&s.choiceKind==='skill'?1:0
      assert.equal(s.level,initial+skillCount+s.pending+open)
    }
    assert.ok(s.player.hp >= 0 && s.player.hp <= s.player.maxHp)
    const extraHealth=s.allies.some(a=>a.id==='teacher2')?50:0
    assert.equal(s.player.maxHp,120+s.ranks.heart*25+s.mastery.heart*12+extraHealth,'伙伴生命加成仅随队时有效')
    assert.ok(s.player.x >= s.bounds.left && s.player.x <= s.bounds.right)
    assert.ok(s.player.y >= s.bounds.top && s.player.y <= s.bounds.bottom)
    const local=s.allTeachers.filter(t=>t.scene===s.scene&&!t.saved)
    assert.equal(s.teachers.length,local.length)
    assert.ok(local.every(t=>s.teachers.includes(t)))
    assert.equal(s.target,local[0]||s.allTeachers.find(t=>!t.saved)||null)
    assert.equal(s.saved,s.rescued.length)
    assert.equal(new Set(s.rescued).size,s.saved)
    if (s.target) {
      assert.ok(!s.target.saved && s.target.at <= s.time)
      if (s.target.scene === s.scene) assert.equal(s.route, null)
      else assert.ok(s.exits.includes(s.route))
    }
    if (s.scene === 'class') assertClear(s.player)
    for(const ally of s.allies){
      assert.ok(ally.x>=s.bounds.left&&ally.x<=s.bounds.right&&ally.y>=s.bounds.top&&ally.y<=s.bounds.bottom)
      if(s.scene==='class')assertClear(ally)
    }
    assert.ok(s.enemies.length <= 110 && s.drops.length <= 240, [stage,seed,mode,s.state,s.time,s.enemies.length,s.drops.length].join(" "))
    if (i % fps === 0) {
      for (const arr of [s.enemies, s.drops, s.shots, s.fx, s.teachers, s.allies]) {
        for (const e of arr) assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y))
      }
    }
    if (s.boss) {
      if (!bossAt) bossAt = s.time
      assert.ok(s.time >= stages[stage - 1].bossAt)
      assert.ok(s.boss.hp > 0 && s.boss.hp <= s.boss.maxHp)
      assert.equal(s.boss.final, stage === 8)
      assert.equal(s.boss.model === 'boss', stage === 8)
      assert.equal(s.boss.name, s.bossName)
      assert.equal(s.boss.ultimate,stages[stage-1].ultimate)
      if(s.boss.cast>0)assert.ok(s.boss.casts>0&&s.boss.cast<=s.boss.castMax)
    }
    if (s.bossDefeated && !bossEnd) bossEnd = s.time
    if (s.events.includes('smash')) smash++
    if (s.events.includes('super')) special++
    if (s.saved > route.length) {
      const t = s.rescued[route.length]
      assert.ok(s.time >= t.at && t.saved)
      assert.ok(s.events.includes('heal'))
      route.push(t.name)
    }
  }
  if (s.state === 'lost') {
    assert.equal(s.player.hp, 0)
    assert.ok(s.events.includes('lose'))
    assert.equal(JSON.stringify(carry), savedSnapshot)
    return null
  }
  assert.equal(s.state, 'won', '第 ' + stage + ' 关，种子 ' + seed + '，运行模式 ' + mode)
  practiced.checkTimeline(s)
  assert.equal(s.pending,0)
  assert.equal(s.superTime,0)
  assert.ok(s.events.includes('win'))
  assert.equal(s.wave, s.waves)
  assert.equal(s.saved, 3)
  assert.deepEqual(s.allies.map(a=>a.id),s.rescued.filter(t=>t.savedAt+30>s.time+1e-8).map(t=>t.id))
  assert.equal(new Set(route).size, 3)
  assert.equal(s.teachers.length, 0)
  assert.equal(s.target, null)
  assert.equal(s.boss, null)
  assert.ok(s.bossDefeated && bossAt>=120 && bossAt<=120+1/fps+1e-8 && bossEnd>bossAt)
  assert.ok(Math.abs(s.bossDownAt-bossEnd)<=1/fps+1e-8)
  assert.ok(!s.horde.active && s.time+1e-8>=s.bossDownAt+10)
  assert.ok(s.time >= s.duration)
  assert.ok(s.transitions >= 2)
  assert.equal(timeCount,9); assert.equal(skillCount-timeCount,Math.floor((s.kills+initialKills)/60))
  assert.equal(s.level,initial+skillCount)
  assert.equal(itemCount,stage===1?1:0)
  assert.equal(points(s),initialPoints+skillCount+itemCount)
  assert.ok(s.strikes > 0 && smash && special)
  if (stage === 8) assert.ok(bossEnd - bossAt >= 8)
  const before = s.time
  s.update(0.1, 1, 0, true, true)
  assert.equal(before, s.time)
  assert.equal(JSON.stringify(carry), savedSnapshot)
  const save = JSON.parse(JSON.stringify(s.carry()))
  assert.equal(save.level, s.level)
  assert.equal(save.progressType,'kills')
  assert.equal(save.xp,(s.kills+initialKills)%60)
  assert.equal(save.itemReward,s.itemReward)
  if(carry)assert.equal(save.itemReward,carry.itemReward)
  assert.deepEqual(save.ranks, s.ranks)
  assert.deepEqual(save.mastery, s.mastery)
  for (const item of skills) assert.ok(s.ranks[item.id] <= item.max)
  return { stage, save, upgrades: s.level - initial, advanced, transitions: s.transitions,
    kills: s.kills, hp: s.player.hp, combo: s.maxCombo, time: s.time, bossDuration: bossEnd - bossAt, route }
}

function campaign(mode, seed, width, height, fps) {
  let carry = null, attempts=0
  const rows=[], failed=[]
  for (let stage = 1; stage <= stages.length; stage++) {
    let row = null
    for(let attempt=0;attempt<4&&!row;attempt++){
      const runSeed = (seed * 100 + stage + Math.imul(attempt, 0x9e3779b9)) >>> 0
      // 普通节奏或随意选卡失败两次后，沿用入场存档改以熟练操作再试两次。
      const strategy = attempt >= 2 ? 'practiced' : mode
      attempts++
      row=testStage(stage,runSeed,width,height,fps,strategy,mode==='direct'?null:carry,attempt>0)
      if(row)row.retries=attempt
    }
    if(!row){
      failed.push(stage)
      if(mode!=='direct')break
      continue
    }
    rows.push(row)
    carry=row.save
  }
  if(!failed.length)assert.equal(new Set(rows.flatMap(row => row.route)).size, 24)
  return {rows,failed,attempts}
}

function assertClear(p) {
  for (const d of rooms.desks) {
    assert.ok(p.x <= d.left || p.x >= d.right || p.y <= d.top || p.y >= d.bottom, '脚底与桌子重叠')
  }
}

function advance(s, x, y) {
  while (s.state === 'choice') assert.ok(s.choose(practiced.pick(s)))
  assert.equal(s.state, 'playing')
  fight(s,1/30,{x,y})
}

function testDoors() {
  const map = rooms.createRooms(bounds)
  for (const key of Object.keys(map)) {
    for (const d of map[key].exits) {
      assert.ok(map[d.to].exits.some(back => back.to === key))
      assert.equal(d.r, 42)
    }
    for (const destination of Object.keys(map)) {
      const path = rooms.route(map, key, {x:0, y:0}, {scene:destination, x:100, y:20})
      assert.ok(Number.isFinite(path.cost))
      if (destination !== key) assert.ok(map[key].exits.includes(path.exit))
      else assert.equal(path.exit, null)
    }
  }
  const s = create(standard)
  assert.deepEqual(s.exits.map(d => [d.x,d.y,d.to]), [[0,-110,'class'],[720,270,'library'],[0,650,'lab'],[-720,270,'music']])
  const previousDrops = s.drops.slice()
  for (let i = 0; i < 30 && !s.transitions; i++) advance(s, 0, -1)
  assert.equal(s.scene, 'class')
  assert.equal(s.transitions, 1)
  assert.equal(s.route,null)
  assert.equal(s.target,s.allTeachers[1])
  assert.deepEqual(s.teachers,[s.allTeachers[1]])
  assert.ok(previousDrops.every(d => !s.drops.includes(d)))
  assert.equal(s.xp,s.kills,'过门结算蓝晶不应改变击败进度')
  // 刚穿门时持续反向输入，不应在两幅地图间反复切换。
  for (let i = 0; i < 45; i++) advance(s, 0, 1)
  assert.equal(s.scene, 'class')
  assert.ok(s.entryLocked)
  for (let i = 0; i < 38; i++) advance(s, 0, -1)
  assert.equal(s.entryLocked, null)
  // 从左侧撞右下方的桌子，验证碰撞与绕行。
  for (let i = 0; i < 65; i++) advance(s, 1, 0)
  assert.equal(s.player.x, 174)
  const goal = {x:402,y:82}
  for (let i = 0; i < 150 && s.player.x < 390; i++) {
    const next = rooms.waypoint(s.player, goal)
    advance(s, next.x - s.player.x, next.y - s.player.y)
    assertClear(s.player)
  }
  assert.ok(s.player.x >= 390)
  for (let i = 0; i < 190 && s.transitions === 1; i++) {
    const next = rooms.waypoint(s.player,s.exits.find(d=>d.to==='yard'))
    advance(s, next.x-s.player.x, next.y-s.player.y)
    assertClear(s.player)
  }
  assert.equal(s.scene, 'yard')
  assert.equal(s.transitions, 2)
  assert.ok(previousDrops.some(d => s.drops.includes(d)), '返回操场应能找回未过期的晶石')
}

function testBossFollows(stage) {
  const s = create({ ...standard, stage, seed:200+stage, width:900, height:420 })
  let last,scene,until=0
  for (let i = 0; i < 30 * (stages[stage-1].bossAt+10) && !s.boss; i++) {
    while (s.state === 'choice') assert.ok(s.choose(practiced.pick(s)))
    assert.equal(s.state, 'playing')
    let next
    if(!last||scene!==s.scene||s.time>=until){
      next=last=practiced.play(s,last)
      scene=s.scene
      until=s.time+4/30-1e-7
    }else next={x:last.x,y:last.y}
    fight(s,1/30,next)
  }
  const boss = s.boss
  assert.ok(boss)
  const hp = boss.hp, old = s.transitions
  const d2 = d => (d.x - s.player.x) ** 2 + (d.y - s.player.y) ** 2
  const door = s.exits.slice().sort((a, b) => d2(a) - d2(b))[0]
  for (let i = 0; i < 140 && s.transitions === old; i++) {
    const next = s.scene === 'class' ? rooms.waypoint(s.player, door) : door
    advance(s, next.x - s.player.x, next.y - s.player.y)
  }
  assert.equal(s.transitions, old + 1)
  assert.equal(s.boss, boss)
  assert.ok(s.enemies.includes(boss))
  assert.ok(boss.hp > 0 && boss.hp <= hp)
  // 模拟压到半血后的第一次攻击，确认预警固定、可被必杀解除。
  boss.hp = Math.min(boss.hp, Math.floor(boss.maxHp * 0.5))
  advance(s,0,0)
  for(let i=0;i<26&&!s.fx.some(f=>f.mark);i++) advance(s,0,0)
  const mark = s.fx.find(f=>f.mark)
  assert.equal(mark.mark,2+Math.floor(stage/2))
  assert.ok(mark.life >= 0.7)
  const x=mark.x, y=mark.y
  advance(s,1,0)
  assert.equal(mark.x,x)
  assert.equal(mark.y,y)
  s.energy=100
  while(s.state==='choice')assert.ok(s.choose(practiced.pick(s)))
  s.update(1/30,0,0,false,true)
  assert.ok(!s.fx.includes(mark)||mark.dead)
}

function testCombo() {
  const s = create(standard)
  const moves = []
  for (let i = 0; i < 60 && moves.length < 3; i++) {
    s.update(1 / 60, 0, 0, false, false, i===0 || i===2 || i===4)
    assert.ok(!s.events.includes('super'))
    const move = ['punch','kick','smash'].find(name => s.events.includes(name))
    if (!move) continue
    moves.push(move)
    assert.equal(s.player.stage, moves.length)
    assert.ok(s.player.attack > 0 && Number.isFinite(s.player.aim))
    assert.ok(s.fx.some(f => f.type === 'slash' && f.stage === moves.length))
    assert.ok(s.fx.some(f => f.type === 'impact' && f.heavy === (move === 'smash')))
    assert.ok(!s.events.includes('hit'))
  }
  assert.deepEqual(moves, ['punch','kick','smash'])
  assert.equal(s.strikes,3)
  assert.equal(s.nextStrike,1)
  assert.ok(s.maxCombo >= 3)
  assert.ok(s.energy > 0)
  const knocked = s.fx.find(f => f.type === 'ko')
  assert.ok(knocked && knocked.model && Math.abs(knocked.side) === 1)
  // 清空后续目标，确认纯时间流逝不会叠加连击，最高纪录仍保留。
  const before = s.maxCombo, energy = s.energy
  for (let i = 0; i < 22; i++) {
    s.enemies.length = 0
    s.drops.length = 0
    s.update(0.1)
    if (i < 21) assert.ok(s.combo > 0)
  }
  assert.equal(s.combo, 0)
  assert.equal(s.comboTime, 0)
  assert.equal(s.maxCombo, before)
  assert.equal(s.energy, energy)

  const u = create(standard)
  u.energy = 100
  const count = u.enemies.length
  u.update(1 / 60, 0, 0, false, true)
  assert.equal(u.energy, 0)
  assert.equal(u.kills, count)
  assert.equal(u.combo, count)
  assert.ok(u.events.includes('super') && !u.events.includes('hit'))
  assert.ok(u.superTime > 0 && u.player.inv > 0)
  u.update(1 / 60, 0, 0, false, true)
  assert.ok(!u.events.includes('super'))
}

function testVeteranProgression(){
  // 旧存档保留技能与进阶等级，旧经验不能直接当作已击败丧尸。
  const ranks=Object.fromEntries(skills.map(item=>[item.id,item.max]))
  const s=create({...standard,stage:8,carry:{ranks,xp:180,mastery:{power:3}}})
  assert.equal(s.xp,0)
  assert.ok(!s.itemReward)
  assert.equal(s.level,points(s))
  assert.equal(s.mastery.power,3)
  assert.equal(s.need,60)
  for(let i=0;i<30*60&&s.state==='playing';i++){
    const u=practiced.play(s)
    fight(s,1/30,u)
  }
  assert.equal(s.state,'choice')
  assert.ok(s.choices.every(c=>c.advanced))
  const chosen=s.choices[0]
  assert.ok(s.choose(0))
  const restored=create({...standard,stage:8,carry:s.carry()})
  assert.equal(restored.mastery[chosen.id],chosen.tier)
  assert.deepEqual(restored.ranks,ranks)
  assert.equal(restored.xp,s.kills%60)
  assert.equal(restored.level,s.level)
}
// 保留整段演出，验证点击领取和选卡都不能提前打断必杀。关底可以在最后一帧弹出奖励。
function waitForSuper(s,owed){
  assert.ok(s.superTime>0&&s.events.includes('super'))
  const before=s.time
  for(let i=0;i<60&&s.superTime>0;i++){
    assert.equal(s.state,'playing')
    assert.equal(s.choices.length,0)
    assert.equal(s.pending,owed)
    assert.equal(s.claimSkills(),false)
    assert.equal(s.choose(0),false)
    s.update(1/60)
  }
  assert.equal(s.superTime,0)
  assert.ok(s.time>before)
}
function testKillCounter(){
  // 边界单测只设置入场进度、目标数量和满气，不改击败计数、升级或选项。
  for(const count of [1,2,18,61,70]){
    const carry={...recommended(2),progressType:'kills',xp:59}
    const s=create({...standard,stage:2,carry})
    const level=s.level
    const enemy={...s.enemies[0]}
    assert.equal(s.xp,59)
    assert.equal(s.claimSkills(),false)
    while(s.enemies.length<count)s.enemies.push({...s.enemies[0],id:1000+s.enemies.length})
    s.enemies.length=count
    s.enemies[0].elite=true
    s.energy=100
    s.update(1/60,0,0,false,true)
    assert.equal(s.kills,count)
    let earned=Math.floor((count+59)/60)
    assert.ok(s.time<.02,'未达到旧版时间阈值时也应立即升级')
    assert.equal(s.xp,(count+59)%60)
    assert.equal(s.level,level+earned)
    waitForSuper(s,earned)
    assert.equal(s.state,'playing')
    s.update(1/30)
    if(count===18){
      // 未领取时用普通拳再打满 60 次击败，仍需留在战斗中，随后一次领取两次升级。
      s.enemies.length=0
      for(let i=0;i<60;i++)s.enemies.push({...enemy,id:2000+i,hp:1,x:s.player.x+40,y:s.player.y})
      s.update(1/60,0,0,false,false,true)
      assert.equal(s.kills,count+60)
      assert.equal(s.xp,(count+59)%60)
      earned++
      assert.equal(s.level,level+earned)
    }
    assert.equal(s.state,'playing')
    assert.equal(s.pending,earned)
    assert.equal(s.claimSkills(),true)
    for(let i=0;i<earned;i++){
      assertSkillCards(s)
      assert.equal(s.pending,earned-i-1)
      assert.equal(s.claimSkills(),false)
      assert.ok(s.choose(0))
    }
    assert.equal(s.state,'playing')
    assert.equal(s.pending,0)
    assert.equal(s.claimSkills(),false)
    assert.equal(s.carry().xp,s.xp)
    assert.equal(s.choose(0),false)
  }
}

function testRewardAndRetry(){
  for(const id of items){
    const s=create(standard)
    let cards=0
    for(let i=0;i<30*(s.duration+45);i++){
      if(s.state==='choice'){
        if(s.choiceKind==='item')break
        assertSkillCards(s)
        assert.ok(s.choose(practiced.pick(s)))
        cards++
      }else{
        assert.equal(s.state,'playing')
        fight(s,1/30,practiced.play(s))
      }
    }
    assertItemCards(s)
    assert.equal(s.timeUpgrades,9)
    assert.equal(cards,9+Math.floor(s.kills/60))
    assert.equal(s.level,1+cards)
    const old=s.level,time=s.time,remaining=s.xp
    assert.equal(remaining,s.kills%60)
    s.update(.1,1,0,true,true,true)
    assert.equal(s.time,time)
    assert.equal(s.choose(-1),false)
    const idx=s.choices.findIndex(c=>c.id===id)
    assert.ok(idx>=0 && s.choose(idx))
    assert.equal(s.state,'won')
    assert.equal(s.itemReward,id)
    assert.equal(s.ranks[id],1)
    assert.equal(s.level,old)
    assert.equal(s.choose(idx),false)
    const carry=JSON.parse(JSON.stringify(s.carry()))
    assert.equal(carry.itemReward,id)
    assert.equal(carry.xp,remaining)
    const next=create({...standard,stage:2,carry})
    assert.deepEqual(next.allies,[])
    assert.equal(next.lowHealth,false)
    assert.equal(next.healTarget,null)
    assert.equal(next.level,old)
    assert.equal(next.itemReward,id)
    assert.equal(next.ranks[id],1)
    assert.equal(next.xp,remaining)
    if(id==='magnet')assert.equal(next.pickupRadius,68)
    for(let i=0;i<30*(next.duration+30)&&next.state!=='lost';i++){
      practiced.claimPending(next)
      if(next.state==='choice'){
        assertSkillCards(next)
        assert.ok(next.choose(0))
      }else if(next.level===old)fight(next,1/30,practiced.play(next))
      else next.update(1/30)
    }
    assert.equal(next.state,'lost')
    assert.ok(next.level>old)
    const retry=create({...standard,stage:2,carry})
    assert.equal(retry.timeUpgrades,0)
    assert.equal(retry.nextTimeUpgrade,10)
    assert.equal(retry.itemReward,id)
    assert.equal(retry.level,old)
    assert.equal(retry.xp,remaining)
    assert.equal(retry.ranks[id],1)
    assert.deepEqual(retry.ranks,s.ranks)
  }
}

// 构造两次临界击败。加时用必杀击退首领时满 60 只，反扑结束的最后一帧再满 60 只。
// 仅此边界用例设置时钟、目标数量、血量和必杀能量，不计入战役通过率。
function testLastHit(){
  for(const stage of [1,2]){
    const s=create({...standard,stage})
    const normal={...s.enemies[0]}
    for(let i=0;i<30*(stages[stage-1].bossAt+10) && (!s.boss||s.superTime>0);i++){
      while(s.state==='choice')assert.ok(s.choose(practiced.pick(s)))
      assert.equal(s.state,'playing')
      fight(s,1/30,practiced.play(s))
    }
    while(s.state==='choice')assert.ok(s.choose(practiced.pick(s)))
    assert.ok(s.boss && s.saved===3)
    assert.equal(s.pending,0)
    // 逐次领完剩余存活奖励，再单独检查最后一击触发的升级。
    for(const at of [130,150,170]){
      s.time=at
      s.update(1/60)
      if(at===170){
        assert.ok(s.horde.final>0)
        assert.equal(s.state,'playing')
        assert.equal(s.pending,1)
        const time=s.time
        assert.ok(s.claimSkills())
        assert.equal(s.time,time)
      }
      assert.equal(s.choiceAt,at)
      assert.ok(s.choose(practiced.pick(s)))
    }
    assert.equal(s.timeUpgrades,9)
    const remaining=60-s.xp,kills=s.kills,level=s.level
    s.enemies.length=0
    for(let i=1;i<remaining;i++)s.enemies.push({...normal,id:10000+i,hp:1})
    s.boss.hp=1
    s.enemies.push(s.boss)
    s.energy=100
    s.time=s.duration
    s.update(1/60,0,0,false,true)
    assert.ok(s.bossDefeated)
    assert.ok(s.horde.active&&s.horde.revenge===10&&s.horde.final===0)
    assert.equal(s.bossDownAt,s.time)
    assert.equal(s.kills,kills+remaining)
    assert.equal(s.xp,0)
    assert.equal(s.level,level+1)
    waitForSuper(s,1)
    assert.equal(s.state,'playing','击退加时首领后仍需撑过反扑，不能直接结算')
    assert.equal(s.pending,1)
    assert.ok(s.claimSkills())
    assert.equal(s.pending,0)
    assert.equal(s.kills,kills+remaining)
    assertSkillCards(s)
    assert.ok(s.choose(0))
    const end=s.bossDownAt+10
    assert.equal(s.state,'playing')
    while(s.time+1/60<end-1e-8){
      const u=practiced.play(s)
      s.update(1/60,u.x,u.y)
      practiced.checkTimeline(s)
      assert.equal(s.state,'playing')
      assert.ok(s.horde.active&&s.horde.revenge>0)
    }
    assert.equal(s.kills,kills+remaining)
    s.enemies.length=0
    for(let i=0;i<60;i++)s.enemies.push({...normal,id:20000+i,hp:1})
    s.energy=100
    s.update(1/60,0,0,false,true)
    assert.ok(Math.abs(s.time-end)<1e-8)
    assert.equal(s.horde.active,false)
    assert.equal(s.kills,kills+remaining+60)
    assert.equal(s.xp,0)
    assert.equal(s.level,level+2)
    waitForSuper(s,1)
    assert.equal(s.pending,0)
    assertSkillCards(s)
    assert.ok(s.choose(0))
    if(stage===1){
      assertItemCards(s)
      assert.ok(s.choose(0))
    }
    assert.equal(s.state,'won')
    assert.equal(s.level,level+2)
    assert.equal(s.carry().xp,0)
    assert.ok(s.events.includes('win'))
  }
}

testKillCounter()
testRewardAndRetry()
testLastHit()
testManualOnly()
testVeteranProgression()
testFirstChoice()
testPickupProgression()
testBreakthrough()
testHeavySlam()
testCombo()
testDashAndBounds()
testDoors()
testBossFollows(1)
testBossFollows(8)
testProgression()
testRetry()
testRescueAfterTime()
console.log('存活升级、每 60 次击败升级、连杀余数、必杀直接释放、待领技能连选、最后一击延迟结算、首关三种道具、二关回滚、旧档迁移、手动点按、长按防连发、三段连招、重砸打断、技能联动、升级重抽、穿门绕桌、首领追击、重试还原、加时救援测试通过。')
if(process.argv.includes('--checks'))process.exit(0)
const reports = []
const devices = [[800,390,60],[932,430,30],[650,460,20],[860,420,30]]
const modes = ['practiced','direct','casual','first','random']
const names={practiced:'熟练走位与选卡',direct:'推荐配装单关',casual:'常规走位与慢节奏出招',first:'优先选第一张卡',random:'轮换卡位'}
const cases = process.argv.includes('--full') ? 8 : 2
let attempts=0,campaigns=0,clears=0,practicedClears=0
console.log('每关最多尝试四次，后两次改用熟练走位与选卡，保留原有入关配置。')
for (const mode of modes) {
  const failures=[]
  for (let i=1;i<=cases;i++) {
    const result=campaign(mode,i,...devices[i%devices.length])
    if(mode==='practiced'&&i===1)assert.deepEqual(campaign(mode,i,...devices[i%devices.length]),result)
    attempts+=result.attempts
    reports.push(...result.rows)
    if(mode!=='direct'){
      campaigns++
      if(!result.failed.length){
        clears++
        if(mode==='practiced')practicedClears++
      }
    }
    if(result.failed.length)failures.push('种子 '+i+' 第 '+result.failed.join('、')+' 关')
  }
  console.log(names[mode]+' 完成全部八关 '+(cases-failures.length)+'/'+cases+'。')
  if(failures.length)console.log('四次尝试内未过关的情况有 '+failures.join('，')+'。')
}
const average=stages.map(({stage})=>{
  const rows=reports.filter(r=>r.stage===stage)
  assert.ok(rows.length,'第 '+stage+' 关应有通关样本')
  return (rows.reduce((sum,r)=>sum+r.upgrades,0)/rows.length).toFixed(1)
})
const times=reports.filter(row=>row.stage===8).map(row=>row.bossDuration)
console.log(attempts+' 次尝试，完成 '+reports.length+' 关。连续战役通关 '+clears+'/'+campaigns+'，另测推荐配装单关。')
console.log('第 1 至 8 关成功局平均升级次数依次为 '+average.join('、')+'。')
console.log('丧尸校长战用时 '+Math.min(...times).toFixed(1)+' 至 '+Math.max(...times).toFixed(1)+' 秒。')
assert.ok(practicedClears>0,'熟练操作至少应有一条连续通关八关的路线')
