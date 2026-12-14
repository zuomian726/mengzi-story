'use strict'

// 所有坐标都在校园的世界坐标系内。渲染、音频与输入均由宿主负责。
const rooms = require('./rooms')
const {format} = require('./format')
const {lineup, createTeam} = require('./team')
const {createHorde} = require('./horde')
const {createEndless} = require('./endless')
const TAU = Math.PI * 2
// 选卡、手册和实战共用同一套数值。进阶仍逐级增加 1 点，不改旧存档的技能等级。
const regenSeconds = 6, regenPoints = [0, 3, 5, 8]
const leechCooldown = 3, leechThreshold = 12, leechPoints = [0, 3, 5, 7]
const regenText = rank => '每 ' + regenSeconds + ' 秒回复 ' + regenPoints[rank] + ' 点生命'
const leechText = rank => '每命中 ' + leechThreshold + ' 次回复 ' + leechPoints[rank] + ' 点，冷却 ' + leechCooldown + ' 秒'
const skills = [
  { id: 'plane', name: '纸飞机', desc: '出招时追击附近丧尸', max: 5 },
  { id: 'ball', name: '弹力篮球', desc: '在丧尸之间弹射，最多命中 4 次', max: 5 },
  { id: 'star', name: '环绕星', desc: '出招唤出两颗星，连按延长环绕', max: 5 },
  { id: 'speaker', name: '小喇叭', desc: '广播音波击退周围丧尸', max: 5 },
  { id: 'bolt', name: '闪电尺', desc: '放出闪电，连续击中 3 个目标', max: 5 },
  { id: 'speed', name: '风火鞋', desc: '移动速度增加 12%', max: 3 },
  { id: 'power', name: '红领巾', desc: '所有技能伤害增加 20%', max: 3 },
  { id: 'magnet', name: '吸铁石', desc: '扩大拾取范围，晶石半径 36 → 68', max: 3 },
  { id: 'heart', name: '牛奶', desc: '生命上限增加 25，立即回复 50', max: 3 },
  { id: 'regen', name: '自动回血', desc: regenText(1), max: 3 },
  { id: 'leech', name: '吸血', desc: leechText(1), max: 3 },
  { id: 'guard', name: '护身符', desc: '受到的伤害减少 8%', max: 3 }
]

// 关卡保存师生原型。每次开局单独复制，重玩不会沿用已救标记或上一关的临时加成。
const bonusesById = {
  teacher0: '全技能伤害 +20%', teacher1: '晶石积气 +20%', teacher2: '生命上限 +50',
  teacher3: '出招积气加快', teacher4: '广播与闪电加快', teacher5: '受到伤害减少 20%',
  student0: '移速 +10%', student1: '投掷速度 +20%', student2: '每 5 秒回血 5'
}
const stageList = [
  ['操场突围', 1, '冲锋队长', 'runner',
    ['teacher0','语文老师','yard',175,25], ['student0','小满','class',104,-28], ['teacher1','数学老师','hall',136,28]],
  ['书海追击', 1.65, '铁壁队长', 'tank',
    ['teacher0','英语老师','library',-172,18], ['student1','果果','yard',240,212], ['teacher3','音乐老师','music',94,-32]],
  ['实验警报', 2.55, '闪电队长', 'normal2',
    ['teacher4','科学老师','lab',168,-41], ['student2','阿豆','hall',-165,24], ['teacher1','信息老师','class',-126,-22]],
  ['节奏冲刺', 3.5, '疾风队长', 'runner',
    ['teacher3','美术老师','music',-162,35], ['student0','小禾','library',158,27], ['teacher2','体育老师','yard',320,95]],
  ['走廊追逐', 4.6, '重装队长', 'tank',
    ['teacher5','劳动老师','hall',188,48], ['student1','悠悠','lab',-174,40], ['teacher3','舞蹈老师','music',143,22]],
  ['教室逆袭', 5.7, '旋风队长', 'normal2',
    ['teacher0','班主任','class',-157,-6], ['student2','乐乐','music',185,25], ['teacher4','生物老师','lab',-122,-68]],
  ['全员集结', 6.8, '暴走队长', 'tank',
    ['teacher2','足球老师','yard',194,52], ['student0','冬冬','library',-181,-28], ['teacher5','道德老师','hall',116,57]],
  ['决战校长', 8.4, '丧尸校长', 'boss',
    ['teacher1','教导主任','hall',-169,-38], ['student1','桃桃','class',112,15], ['teacher2','武术老师','yard',295,203]]
]

const masteryTypes = {
  plane: ['强力纸翼', '纸飞机伤害增加 12%'],
  ball: ['灌篮高手', '篮球伤害增加 14%'],
  star: ['星光护体', '环绕星的伤害增加 15%'],
  speaker: ['超级广播', '广播音波伤害增加 16%'],
  bolt: ['连锁电流', '闪电伤害增加 12%'],
  speed: ['急速冲刺', '冲刺伤害增加 20%'],
  power: ['勇气勋章', '所有攻击伤害增加 5%'],
  magnet: ['充能磁场', '拾取晶石时额外积气'],
  heart: ['活力早餐', '生命上限增加 12，回复 35'],
  regen: ['生机焕发', '自动回血每次多回复 1 点'],
  leech: ['超级吸血', '吸血每次多回复 1 点'],
  guard: ['守护之光', '额外减伤 2%，最高减伤 30%']
}

const skillInterval = 60
const maxEnergy = 300
const survivalFirst = 10, survivalEvery = 20
const sustain = ['regen', 'leech', 'guard']
const rewards = ['magnet', 'speed', 'heart']
const recommendation = [1, 17, 36, 55, 75, 95, 115, 135]
// 招式以预警时的玩家位置为中心，用相对坐标标记落点，留出闪避方向。
const finishers = [
  ['冲锋震地', 63, [[0,0],[90,0],[-90,0]], '往上或往下躲'],
  ['铁壁夹击', 64, [[0,0],[0,94],[0,-94]], '往左或往右躲'],
  ['闪电斜阵', 65, [[0,0],[-80,-80],[80,80]], '往右上或左下躲'],
  ['疾风十字', 60, [[0,0],[110,0],[-110,0],[0,110],[0,-110]], '往斜角冲刺'],
  ['重装撼地', 86, [[0,0],[141,0],[-141,0]], '上下冲刺离开红圈'],
  ['旋风连爆', 62, [[0,0],[-85,-85],[85,85],[85,-85],[-85,85]], '往上下左右躲'],
  ['暴走封路', 68, [[0,0],[0,105],[0,-105],[0,210],[0,-210]], '向左或右冲刺'],
  ['全校点名', 68, [[0,0],[122,0],[-122,0],[0,122],[0,-122]], '斜向冲刺或放必杀']
]
const stageSeconds = 3 * 60
const stages = stageList.map((row, index) => {
  const targets = row.slice(4).map((t, j) => ({
    id: t[0], name: t[1], scene: t[2], x: t[3], y: t[4], at: 0,
    skill: lineup[index][j], bonus: bonusesById[t[0]], r: 48, kind: j === 1 ? 'student' : 'teacher'
  }))
  return {
    stage: index + 1, name: row[0], duration: stageSeconds, start: targets[0].scene, hp: row[1],
    waves: 3, bossName: row[2], bossModel: row[3], bossAt: stageSeconds - 60,
    ultimate: finishers[index][0], evade: finishers[index][3],
    targets: targets, recommendedLevel: recommendation[index]
  }
})

function freshRanks() {
  const ranks = {}
  for (const item of skills) ranks[item.id] = 0
  return ranks
}

function chapter(value) {
  return Math.min(stages.length, Math.max(1, Math.floor(Number(value) || 1)))
}

// 直接选关时使用该关建议配装。正常过关和失败重试均以玩家保存的配装为准。
function recommended(stage) {
  const level = recommendation[chapter(stage) - 1]
  const ranks = freshRanks(), mastery = freshRanks()
  const plan = [
    'plane','regen','bolt','plane','leech','guard','power','ball','star','magnet','speaker','plane','heart','bolt',
    'power','ball','plane','bolt','star','speed','speaker','power','ball','plane','bolt',
    'star','heart','magnet','speaker','ball','bolt','star','speed','heart','speaker','magnet',
    'ball','star','speed','speaker','regen','leech','guard','regen','guard','leech'
  ]
  const extra = ['power','plane','bolt','speaker','star','heart','ball','magnet','speed']
  for (let i = 0; i < level; i++) {
    if (i < plan.length) ranks[plan[i]]++
    else {
      const n = i - plan.length
      const sequence = n < 60 ? extra.concat(sustain) : extra
      mastery[sequence[n % sequence.length]]++
    }
  }
  return { level, ranks, mastery, xp: 0, progressType:'kills', itemReward:null }
}

function restore(stage, input) {
  if (!input || !input.ranks || typeof input.ranks !== 'object') return recommended(stage)
  const ranks = freshRanks(), mastery = freshRanks()
  let level = 0
  for (const item of skills) {
    const id = item.id
    ranks[id] = Math.max(id === 'plane' ? 1 : 0, Math.min(item.max, input.ranks[id] | 0))
    if (ranks[id] === item.max && input.mastery) mastery[id] = Math.max(0, Math.min(sustain.includes(id) ? 5 : 99, input.mastery[id] | 0))
    level += ranks[id] + mastery[id]
  }
  // 旧经验与击败数单位不同。保留全部已选技能，道具奖励不计入技能等级。
  const itemReward = rewards.includes(input.itemReward) && ranks[input.itemReward] ? input.itemReward : null
  const xp = input.progressType === 'kills' ? Math.max(0, Math.min(skillInterval - 1, input.xp | 0)) : 0
  return { level: level - (itemReward ? 1 : 0), ranks, mastery, xp, progressType:'kills', itemReward }
}


const pickupRange = [36, 68, 104, 144]
const upgrades = {
  regen: [regenText(2), regenText(3)],
  leech: [leechText(2), leechText(3)],
  guard: ['受到的伤害减少 14%', '受到的伤害减少 20%'],
  magnet: ['扩大拾取范围，晶石半径 68 → 104', '扩大拾取范围，晶石半径 104 → 144'],
  plane: ['一次投出两架纸飞机', '穿透两个目标，伤害提升', '一次投出三架，飞得更快', '四机编队，投掷间隔缩短'],
  ball: ['弹射次数增加到 6 次', '伤害提升，投球间隔缩短', '弹射次数增加到 9 次', '双球出手，伤害提升'],
  star: ['增加一颗星星', '转速更快，伤害提升', '四星环绕，范围扩大', '六星守护，伤害提升'],
  speaker: ['音波范围扩大，伤害提升', '广播间隔缩短至 3 秒', '扩大范围，伤害再次提升', '全场音波，冷却缩短至 2 秒'],
  bolt: ['连锁目标增加到 5 个', '伤害提升，放电更快', '连锁目标增加到 8 个', '双倍电流，连锁 10 个目标']
}
const boosts = {plane: 0.12, ball: 0.14, star: 0.15, speaker: 0.16, bolt: 0.12, dash: 0.2}
const waves = ['校园集合', '丧尸加速', '最后冲刺']
const radii = {normal: 13, runner: 10, tank: 17, boss: 29}
const INK = { punch: '#ffef94', kick: '#69f6ff', smash: '#ff9556', super: '#ffe333', plane: '#fff7d6', ball: '#ff9a4a', star: '#fff06a', speaker: '#5dffe3', bolt: '#b2efff', dash: '#fff5a5', orb: '#d494ff', danger: '#ff5664' }

function distance2(a, b) {
  const x = a.x - b.x, y = a.y - b.y
  return x * x + y * y
}

function compact(list) {
  let j = 0
  for (let i = 0; i < list.length; i++) if (!list[i].dead) list[j++] = list[i]
  list.length = j
}

// 战斗画面和暂停页共用这份目标。所有时间来自战斗时钟，不另设定时器。
function objective(s, tr = format) {
  const cfg = stages[s.endless&&s.boss?s.boss.finisher:s.stage-1]
  const info = {kind:'', title:'', detail:'', dest:null, waypoint:null, seconds:0, person:null}
  const person = s.target
  const left = Math.ceil(Math.max(0, s.duration - s.time, s.horde.revenge) - 1e-8)
  const p = s.player
  if (person) {
    const door = s.route
    const dest = door || person
    const locked = door && door === s.entryLocked
    // 走错门后不能在门圈里等解锁。先退回房内，再指向返程门。
    const next = locked ? {x:0, y:(s.bounds.top + s.bounds.bottom) / 2} : dest
    const step = s.scene === 'class' ? rooms.waypoint(p, next) : next
    const dx = step.x - p.x, dy = step.y - p.y
    const dir = (Math.abs(dx) > Math.abs(dy)*.45 ? (dx < 0 ? '左' : '右') : '') +
      (Math.abs(dy) > Math.abs(dx)*.45 ? (dy < 0 ? '上' : '下') : '')
    info.kind = 'rescue'
    info.person = person
    info.dest = dest
    info.waypoint = step
    const room = rooms.names[person.scene]
    info.title = s.overtime ? tr('加时救援') + ' · ' + tr(person.name) : tr('救出{0} · {1}',person.name,room)
    if (locked) info.detail = tr('先离开门口，再转身穿过黄门')
    else if (step !== dest) info.detail = tr('往{0}绕过课桌，跟着黄箭头走',dir)
    else if (door) info.detail = tr('往{0}穿过黄门，进入{1}',dir,rooms.names[door.to])
    else info.detail = tr('往{0}走进黄圈，自动救人',dir)
  } else if (s.boss) {
    info.kind = 'boss'
    info.dest = info.waypoint = s.boss
    info.title = tr('击退{0}',cfg.bossName)
    info.detail = s.boss.cast > 0 ? (s.overtime?tr('加时')+' · ':'')+tr('{0}！{1}',cfg.ultimate,cfg.evade) :
      s.overtime ? tr('加时伤害翻三倍，集中攻击首领') :
      s.boss.marks ? tr('点名了！走出红圈再反击') :
      s.boss.warn || s.boss.charge ? tr('横向躲开红线，再靠近连打') :
      s.energy >= 100 ? tr('必杀可用 ×{0}，点一下释放',Math.floor(s.energy/100)) : tr('靠近连打，躲开红圈和弹幕')
  } else if (s.endless) {
    info.kind = 'survive'
    info.seconds = Math.ceil(s.waveLeft - 1e-8)
    info.title = s.horde.active ? tr('首领已退 · 撑过反扑') : tr('第 {0} 波',s.wave)+' · '+tr(s.waveName)
    info.detail = s.horde.active ? tr('丧尸强化！用冲刺和必杀脱围') : tr(s.waveHint)
  } else if (!s.bossDefeated) {
    info.kind = 'survive'
    info.seconds = Math.max(0, Math.ceil(cfg.bossAt - s.time))
    const mins = Math.floor(info.seconds / 60), secs = info.seconds % 60
    info.title = tr('距{0}登场 {1}',cfg.bossName,('0' + mins).slice(-2) + ':' + ('0' + secs).slice(-2))
    info.detail = tr('已救齐！不用换房，继续走位打怪')
  } else if (left) {
    info.kind = 'hold'
    info.seconds = left
    info.title = tr('首领已退！再坚持 {0} 秒',left)
    info.detail = s.horde.overlap ? tr('双重尸潮！留好冲刺和必杀') :
      s.horde.revenge ? tr('撑过反扑，避开围攻') :
      s.horde.final ? tr('最后尸潮！活下来就能过关') : tr('保持移动，最后 20 秒还有尸潮')
  } else {
    info.kind = 'clear'
    info.title = tr('本关完成')
    info.detail = tr('师生已救齐，首领已击退')
  }
  return info
}

function create(options) {
  options = options || {}
  const tr = options.tr || format
  // 战斗与粒子使用不同的随机序列，低帧率时减少粒子不影响掉落。
  let seed = options.seed == null ? Math.floor(Math.random() * 4294967296) : options.seed >>> 0
  let visualSeed = 129
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  function visual() {
    visualSeed = (visualSeed * 1664525 + 1013904223) >>> 0
    return visualSeed / 4294967296
  }
  // 无尽沿用第三关的起始装备与基础攻防节奏，独立生成每波敌人，不读取关卡快照。
  const endless = options.endless === true
  const stage = endless ? 3 : chapter(options.stage)
  const config = stages[stage - 1], duration = endless ? Infinity : config.duration
  const startData = endless ? recommended(stage) : restore(stage, options.carry)
  const ranks = startData.ranks, mastery = startData.mastery
  const initialHp = 120 + ranks.heart * 25 + mastery.heart * 12
  const map = rooms.createRooms(options.bounds)
  const startScene=endless?'yard':config.start
  let bounds = map[startScene].bounds
  const p = {
    x: 0, y: endless?(bounds.top+bounds.bottom)/2:0, face: 1, hp: initialHp, maxHp: initialHp, moving: false,
    attack: 0, stage: 1, aim: 0, hurt: 0, inv: 0, dash: 0, cd: 0, vx: 0, vy: 0
  }
  function clampX(x) { return bounds ? Math.max(bounds.left, Math.min(bounds.right, x)) : x }
  function clampY(y) { return bounds ? Math.max(bounds.top, Math.min(bounds.bottom, y)) : y }

  const allTeachers = endless ? [] : config.targets.map(t => {
    const b = map[t.scene].bounds
    const x = Math.max(b.left, Math.min(b.right, t.x))
    const y = Math.max(b.top, Math.min(b.bottom, t.y))
    return Object.assign({}, t, {x: x, y: y, saved: false})
  })
  const bonuses = {}
  let lastHeal = 0, chargeDrops = 0, warningAt = 9.4
  // 前两波穿插精英补给，后几关追加精英。最后一波留给首领。
  const elites = stage <= 2 ? [24, 67, 109] : stage < 6 ? [17, 45, 76, 109] : [15, 37, 66, 84, 109]
  const s = {
    state: 'playing', player: p, time: 0, kills: 0, wave: 1, boss: null,
    stage, duration, endless, endlessBossKills:0, waves: endless?Infinity:config.waves, bossName: endless?'':config.bossName,
    bossDownAt: null, horde: {final:0,revenge:0,active:false,overlap:false},
    bossDefeated: false, carry: carry, mastery: mastery, overtime: false,
    scene: startScene, prevScene: null, sceneTime: 0, transitions: 0,
    entryLocked: null, exits: map[startScene].exits, route: null, target: allTeachers[0]||null,
    bounds: bounds, width: options.width || 800, height: options.height || 390,
    allies: [], lowHealth: false, healTarget: null, healPoint: null,
    allTeachers: allTeachers, teachers: allTeachers.filter(t => t.scene === startScene), rescued: [], saved: 0,
    combo: 0, maxCombo: 0, comboTime: 0, energy: 0, superTime: 0,
    strikes: 0, nextStrike: 1, strikeCD: 0, chainLeft: 0,
    pressAttack: pressAttack, cancelAttacks: cancelAttacks,
    timeUpgrades: 0, nextTimeUpgrade: survivalFirst, choiceSource: '', choiceAt: 0,
    choiceKind: 'skill', itemReward: startData.itemReward, pending: 0, claimSkills,
    xp: startData.xp, need: skillInterval, level: startData.level, ranks: ranks, choices: [], rerolls: 1,
    shake: 0, banner: '', bannerTime: 0, enemies: [], shots: [], drops: [], fx: [], events: [],
    pickupRadius: pickupRange[ranks.magnet], pulse: 0,
    update: update, choose: choose, reroll: reroll
  }
  // 每项记下来源，必杀期间或同帧多次升级均按获得顺序发放。
  const earnedCards = []
  let regenAt = ranks.regen ? regenSeconds : 0, leechHits = 0, leechReady = 0
  let interceptShown = false
  let flankAt = 3.2, flankIndex = 0, nextRefill = 0, slamAt = 6
  let quarterCharge = 0, queued = 0, held = false, orbitLeft = 0
  let rescueUntil = 0, reinforceAt = 4
  let uid = 0, eliteIndex = 0, bossSpawned = false, nextSpawn = 0.45
  let planeCD = 0, boltCD = 0, ballCD = 0, speakerCD = 0, starAngle = 0
  let dashNo = 0, hitSound = 0, pickupSound = 0
  const roomDrops = Object.create(null)
  const zones = []
  const enemies = s.enemies, shots = s.shots, drops = s.drops, fx = s.fx

  const team = createTeam(s,hit,recover,effect,sound)
  const horde = createHorde(s,spawn,effect,banner,sound)
  const survival = endless ? createEndless(s,{spawn,warnCharge,effect,banner,sound,rand,zones,stages}) : null
  function canFinish() {
    return !endless && s.time >= duration && !s.horde.active && s.bossDefeated && s.saved === allTeachers.length
  }

  function carry() {
    // 保留未满 60 的击败数与首关道具选项，临时加成和气槽不跨关。
    return {
      level: s.level, ranks: Object.assign({}, ranks), mastery: Object.assign({}, mastery),
      xp: s.xp % skillInterval, progressType: 'kills', itemReward: s.itemReward
    }
  }

  function sound(id) {
    if (s.events.indexOf(id) < 0) s.events.push(id)
  }

  function banner(text, seconds, ...args) {
    s.banner = tr(text, ...args)
    s.bannerTime = seconds || 2
  }

  function effect(type, x, y, life, color, radius) {
    const f = {type: type, x: x, y: y, life: life, t: 0, color: color, r: radius || 0}
    fx.push(f)
    return f
  }
  function line(type, x, y, x2, y2, life, color) {
    const f = effect(type, x, y, life, color)
    f.x2 = x2
    f.y2 = y2
    return f
  }
  function label(x, y, text, color) {
    if (fx.length > 165) return
    const f = effect('text', x, y, 0.55, color)
    f.text = String(text)
  }
  function sparks(x, y, color, count) {
    if (fx.length > 115) return
    for (let i = 0; i < count; i++) {
      const angle = visual() * TAU, v = 42 + visual() * 105
      const f = effect('spark', x, y, 0.18 + visual() * 0.17, color, 1 + visual() * 2)
      f.vx = Math.cos(angle) * v
      f.vy = Math.sin(angle) * v - 24
    }
  }
  function updateFx(dt) {
    for (let i = 0; i < fx.length; i++) {
      const f = fx[i]
      f.t += dt
      if (f.t >= f.life) f.dead = true
      else if (f.type === 'text') f.y -= 43 * dt
      else if (f.type === 'spark') {
        f.x += f.vx * dt
        f.y += f.vy * dt
        f.vy += 280 * dt
      }
    }
    compact(fx)
    s.shake = Math.max(0, s.shake - dt * 26)
    s.bannerTime = Math.max(0, s.bannerTime - dt)
    if (!s.bannerTime) s.banner = ''
  }

  function rollChoices(exclude) {
    const list = [], advanced = [], blocked = [], extra = []
    for (const a of skills) {
      if (stage === 1 && a.max !== 5 && !sustain.includes(a.id)) continue
      if (sustain.includes(a.id) && mastery[a.id] >= 5) continue
      const id = a.id, n = ranks[id]
      let pick
      if (n < a.max) {
        pick = {id: id, name: a.name, level: n + 1, max: a.max, advanced: false, tier: 0,
          desc: n && upgrades[id] ? upgrades[id][n - 1] : a.desc}
      } else {
        const tier = mastery[id] + 1
        const info = masteryTypes[id]
        pick = {id: id, name: info[0], level: (tier - 1) % 5 + 1, max: 5,
          tier: tier, advanced: true, desc: info[1]}
      }
      if (exclude && exclude.indexOf(id) >= 0) { blocked.push(pick); continue }
      if (pick.tier > 5) extra.push(pick)
      else if (pick.advanced) advanced.push(pick)
      else list.push(pick)
    }
    // 先培养基础技能。满级技能逐步解锁进阶，技能全满仍然能三选一。
    const cardLevel = s.level - s.pending
    if (cardLevel >= 23 || list.length < 3) list.push.apply(list, advanced)
    if (list.length < 3) list.push.apply(list, extra)
    while (list.length < 3 && blocked.length) list.push(blocked.shift())
    const options = []
    // 第一个槽位优先攻击技能，第二个槽位优先新增技能。
    for (let i = 0; i < 3 && list.length; i++) {
      let pool = list
      if (i === 0) pool = list.filter(a => boosts[a.id])
      if (i === 1) pool = list.filter(function (a) { return a.level === 1 })
      // 每关第一次选卡给偏科的配装留出补强机会。仍只选一项，重抽按正常规则处理。
      if (!exclude && cardLevel === startData.level + 1) {
        if (stage === 1 && i > 0) pool = list.filter(a => a.id === (i === 1 ? 'regen' : 'leech'))
        if (i === 0 && stage >= 3 && ranks.plane < 3) pool = list.filter(a => a.id === 'plane')
        if (i === 1 && stage > 1 && !ranks.magnet) pool = list.filter(a => a.id === 'magnet')
        if (i === 2 && stage >= 3 && !ranks.speed && !options.some(a => a.id === 'speed')) {
          pool = list.filter(a => a.id === 'speed')
        }
      }
      if (!pool.length) pool = list
      const chosen = pool[Math.floor(rand() * pool.length)]
      list.splice(list.indexOf(chosen), 1)
      options.push(chosen)
    }
    s.choices = options
  }

  function claimSkills() {
    if (!s.pending || s.superTime > 0 || s.state !== 'playing') return false
    s.choiceAt = earnedCards.shift() || 0
    s.choiceSource = s.choiceAt ? 'time' : 'kill'
    s.pending--
    s.state = 'choice'
    s.choiceKind = 'skill'
    rollChoices()
    sound('level')
    return true
  }
  function settleProgress(continuePicking) {
    // 必杀与尸潮中先记足等级，玩家可点「选技能」，没领完的在结算前补齐。
    const killsEarned = Math.floor(s.xp / skillInterval)
    s.xp -= killsEarned * skillInterval
    // 时间奖励与击败进度独立。暂停不走战斗时钟，闯关加时不发卡，无尽模式持续发卡。
    while (s.nextTimeUpgrade && s.time + 1e-8 >= s.nextTimeUpgrade) {
      earnedCards.push(s.nextTimeUpgrade)
      s.timeUpgrades++
      const next = survivalFirst + survivalEvery * s.timeUpgrades
      s.nextTimeUpgrade = next < duration ? next : 0
    }
    for (let i = 0; i < killsEarned; i++) earnedCards.push(0)
    const openNow = earnedCards.length && !s.pending
    s.level += earnedCards.length - s.pending
    s.pending = earnedCards.length
    const clear = canFinish()
    if (s.superTime > 0) return
    // 无尽高波次击败速度快，最多攒三张再弹窗，随时可以手动领取。
    const autoPick=endless ? s.pending>=3 || (s.wave<=2 && s.pending>0) : openNow
    if ((continuePicking || clear || (!s.horde.active && autoPick)) && claimSkills()) return
    if (!clear) return
    if (stage === 1 && !s.itemReward) {
      s.state = 'choice'
      s.choiceKind = s.choiceSource = 'item'
      s.choiceAt = 0
      s.choices = rewards.map(id => {
        const item = skills.find(a => a.id === id)
        const n = ranks[id]
        if (n >= item.max) {
          const tier = mastery[id] + 1, info = masteryTypes[id]
          return { id, name:info[0], level:(tier-1)%5+1, max:5, tier, advanced:true, desc:info[1] }
        }
        return { id, name:item.name, level:n+1, max:item.max, advanced:false, tier:0,
          desc:id === 'heart' ? '生命上限增加 25，下一关满血出发' : n && upgrades[id] ? upgrades[id][n-1] : item.desc }
      })
      sound('level')
      return
    }
    s.state = 'won'
    sound('win')
  }

  function choose(index) {
    if (s.state !== 'choice' || !Number.isInteger(index) || !s.choices[index]) return false
    const choice = s.choices[index]
    if (s.choiceKind === 'item') s.itemReward = choice.id
    if (choice.advanced) mastery[choice.id]++
    else ranks[choice.id]++
    if (choice.id === 'regen' && !regenAt) regenAt = s.time + regenSeconds
    if (choice.id === 'heart') {
      p.maxHp += choice.advanced ? 12 : 25
      const restored = Math.min(choice.advanced ? 35 : 50, p.maxHp - p.hp)
      p.hp += restored
      label(p.x, p.y - 28, '+' + restored, '#66ff9c')
    }
    if (choice.id === 'speaker') speakerCD = 0
    if (choice.id === 'ball') ballCD = 0
    if (choice.id === 'bolt') boltCD = 0
    if (choice.id === 'plane') planeCD = 0
    if (choice.id === 'magnet' && !choice.advanced) {
      s.pickupRadius = pickupRange[ranks.magnet]
      effect('ring', p.x, p.y, 0.68, '#64eaff', s.pickupRadius)
    }
    p.inv = Math.max(p.inv, 0.48)
    s.state = 'playing'
    s.choices = []
    settleProgress(true)
    team.guide()
    effect('ring', p.x, p.y, 0.35, '#ffea77', 60)
    return true
  }

  function reroll() {
    if (s.state !== 'choice' || s.choiceKind === 'item' || !s.rerolls) return false
    s.rerolls--
    rollChoices(s.choices.map(function (a) { return a.id }))
    return true
  }

  function positionAtEdge(e) {
    const w = s.width * 0.5 + e.r + 14, h = s.height * 0.5 + e.r + 14
    let x, y
    if (rand() < 0.43 && p.moving) {
      const angle = Math.atan2(p.vy, p.vx) + (rand() - 0.5) * 2.2
      const dx = Math.cos(angle), dy = Math.sin(angle)
      const t = Math.min(w / Math.abs(dx), h / Math.abs(dy))
      x = dx * t
      y = dy * t
    } else if (rand() < w / (w + h)) {
      x = w * (rand() * 2 - 1)
      y = h * (rand() < 0.5 ? 1 : -1)
    } else {
      x = w * (rand() < 0.5 ? 1 : -1)
      y = h * (rand() * 2 - 1)
    }
    e.x = p.x + x
    e.y = p.y + y
  }

  // 仅按进关时的等级计算一次额外耐久，战斗中升级不会同步增强敌人。
  const growthTier = Math.max(0, Math.min(1, (startData.level - [1, 6, 10, 14, 18, 22, 26, 31][stage-1]) / 88))
  const captainScale = 1 + 2.00 * growthTier
  const pursuitScale = 1 + 1.65 * growthTier
  const normalScale = 1 + 0.90 * growthTier
  function spawn(type, elite, x, y) {
    const runner = type === 'runner', tank = type === 'tank', boss = type === 'boss'
    const growth = Math.min(1, s.time / duration)
    // 首波留出救人和选技能的空间。第二、三波只增强新入场的敌人。
    const pressure = (s.wave - 1) * (.04 + stage * .010)
    const base = Math.ceil((13 + (stage - 1) + 4 * growth) * config.hp)
    const captainHP = [2840, 6500, 10100, 14800, 19200, 24000, 30200, 40800][stage - 1]
    // 普通敌人要能吃下整套连招的前两段。追兵与精英使用独立的成长曲线。
    const regular = Math.round((base + 35 + (stage - 1) * 2) * normalScale * (1 + pressure))
    const specialBase = Math.ceil(base * (tank ? 2.45 : runner ? 0.82 : 1) * (1 + pressure))
    const hp = boss ? Math.round(captainHP * captainScale) : elite ? Math.ceil(base * (tank ? 2.45 : runner ? 0.82 : 1) * 8 * (1 + pressure))
      : tank ? Math.max(specialBase, Math.ceil(regular * 1.85)) : runner ? Math.ceil(regular * 0.9) : regular
    const speed = boss ? 79 + stage * 3 : runner ? 103 + stage * 7 + growth * 21 :
      tank ? 41 + stage * 6 + growth * 15 : 47 + stage * 7 + growth * 21
    const e = {
      id: ++uid, x: x, y: y, type: type, face: 1, hp: hp, maxHp: hp, pursuitBase: specialBase,
      flash: 0, r: boss ? (stage===8 ? 36 : 30) : radii[type] * (elite ? 1.25 : 1), elite: !!elite || (boss && stage < 8),
      speed: speed * (0.94 + rand() * 0.12) * (1 + pressure * .40),
      damage: boss ? 17 + stage * 2 : (tank ? 15 : runner ? 10 : 9) + stage + (elite ? 6 : 0) + (s.wave - 1) * (stage < 6 ? 1 : 2),
      warn: 0, angle: 0, charge: 0, kx: 0, ky: 0, starCD: 0,
      action: boss ? 1.1 : elite ? 0.72 : 2 + rand() * 3, step: 0
    }
    e.model = type === 'normal' && e.id % 3 === 0 ? 'normal2' : type
    if (boss) { e.model = config.bossModel; e.name = config.bossName; e.final = stage === 8
      e.cast = 0; e.casts = 0; e.ultimate = config.ultimate; e.nextCast = s.time + 2.8
    }
    if (survival) survival.tune(e)
    if (x == null) positionAtEdge(e)
    if (s.scene === 'class') rooms.resolveDesk(e)
    e.face = p.x > e.x ? 1 : -1
    enemies.push(e)
    return e
  }

  function makeChaser(e) {
    e.chaser = true
    e.speed += 57
    // 技能从多目标弹射成长到全屏群攻，追兵的耐久随关卡技能曲线调整。
    e.maxHp = e.hp = Math.round(e.pursuitBase * [6, 9, 10, 12, 12, 12, 12, 11][stage - 1] * pursuitScale)
    e.damage += 1 + Math.min(4, stage - 1) + s.wave
    effect('ring', e.x, e.y + 12, 0.34, INK.danger, 23)
  }

  function spawnWave(dt) {
    if (survival) return survival.advance()
    const wave = Math.min(s.waves, Math.floor(s.time / (duration / s.waves)) + 1)
    if (wave !== s.wave) {
      s.wave = wave
      banner('第 {0} 波  ·  {1}', 2, wave, waves[wave - 1])
    }
    if (s.time >= elites[eliteIndex]) {
      spawn(eliteIndex % 2 ? 'tank' : 'runner', true)
      eliteIndex++
      banner('精英丧尸出没！')
      sound('special')
    }
    if (!bossSpawned && s.time >= config.bossAt) {
      bossSpawned = true
      const dir = p.face || 1
      s.boss = spawn('boss', false, p.x + dir * Math.min(246, s.width * 0.36), p.y - 45)
      effect('ring', s.boss.x, s.boss.y, 0.6, INK.danger, 78)
      banner('{0}出现了！', 2.4, config.bossName)
      sound('boss')
    }
    // 从第二关开始，落地前的光圈提醒玩家及时换位。救援加时不再产生新光圈。
    if (stage >= 2 && s.time >= warningAt && s.time < duration) {
      warningAt = s.time + 9.1 - stage * 0.6 - (s.wave - 1) * .46
      // 预判落点只取预警出现时的方向。直跑会撞上第二个圈，转向即可躲过。
      const intercept = stage >= 3 && s.wave >= 2 && p.moving
      const n = Math.max(intercept ? 2 : 1, stage < 5 ? 1 : stage < 7 ? 2 : 3)
      const heading = Math.atan2(p.vy, p.vx)
      for (let i = 0; i < n; i++) {
        const a = heading + (i === 1 ? (intercept ? 0 : -0.34) : 0.57)
        const lead = i === 1 && intercept ? 118 : 96
        const x = p.x + (i ? Math.cos(a) * lead : 0), y = p.y + (i ? Math.sin(a) * lead : 0)
        const f = effect('circle', x, y, 0.9 - stage * 0.014, INK.danger, 36 + stage * 2)
        zones.push({x: x, y: y, fx: f, damage: 10 + stage * 2})
      }
      if (intercept && !interceptShown && !s.bannerTime && s.wave === 2) {
        interceptShown = true
        banner('前方红圈！转向或冲刺躲避', 1.6)
      }
    }
    // 一只红圈追兵贴身追击，另一只提前亮出冲刺路径。锁定后不再转向。
    if (s.time >= flankAt && s.time < duration && enemies.length < 94) {
      const heading = p.moving ? Math.atan2(p.vy, p.vx) : rand() * TAU
      const side = flankIndex % 2 ? -1 : 1
      const angle = heading + side * (0.28 + rand() * 0.56)
      const chaser = spawn('runner', false, p.x + Math.cos(angle) * 148, p.y + Math.sin(angle) * 148)
      makeChaser(chaser)
      const cross = heading - side * (1.03 + rand() * 0.48)
      const rush = spawn('runner', false, p.x + Math.cos(cross) * 140, p.y + Math.sin(cross) * 140)
      rush.rush = true
      rush.maxHp = rush.hp = Math.max(rush.hp, rush.pursuitBase * 2)
      const lead = flankIndex % 3 === 0 ? 0 : 0.72
      const k = Math.min(1, 166 / (Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1)) * lead
      warnCharge(rush, Math.atan2(p.y + p.vy * k - rush.y, p.x + p.vx * k - rush.x))
      if (stage === 1 && !flankIndex && !s.bannerTime) banner('冲锋来了！侧移躲开红线', 1.6)
      for (let i = 0; i < s.wave; i++) {
        const a = angle + side * (1.1 + i * 1.5)
        const d = 157 + i * 17
        const e = spawn('runner', false, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)
        const pinch = (stage >= 3 && s.wave === 3 && (stage >= 6 ? flankIndex % 3 !== 1 : flankIndex % 2 === 0)) ||
          (stage >= 4 && s.wave === 2 && flankIndex % (stage >= 6 ? 2 : 3) === 0)
        if (pinch && i === 1) {
          makeChaser(e)
          continue
        }
        e.speed += 20
        effect('ring', e.x, e.y + 12, 0.23, '#e8ffc4', 18)
      }
      flankIndex++
      const interval = (stage < 4 ? 5.12 : 4.55) + Math.max(0, 4 - stage) * 0.32 - stage * 0.15 - s.wave * 0.24 + rand() * 0.7
      flankAt = s.time + interval * (s.wave === 1 ? 1 : s.wave === 2 ? .9 : .86)
    }
    // 走位会把敌群引到镜头外。优先补齐可见的敌人，让操场一直热闹。
    if (s.time >= reinforceAt && s.time < duration && enemies.length < 54) {
      let visible = 0
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j]
        if (!e.dead && Math.abs(e.x - p.x) < s.width * 0.47 && Math.abs(e.y - p.y) < s.height * 0.46) visible++
      }
      const afterRescue = s.time < rescueUntil
      const minimum = s.boss ? 3 + Math.ceil(stage / 2) : 7 + s.wave + Math.ceil(stage / 2)
      const count = afterRescue ? 6 + Math.floor(stage / 3) : visible < minimum ? Math.min(s.boss ? 2 : 3, minimum - visible + 2) : 0
      reinforceAt = s.time + (s.boss ? 3.1 : 3.3)
      const phase = rand() * TAU
      for (let j = 0; j < count; j++) {
        const a = phase + j * TAU / count
        const x = p.x + Math.cos(a) * s.width * 0.455
        const y = p.y + Math.sin(a) * s.height * 0.45
        const e = spawn(j === 1 && s.wave > 1 ? 'runner' : 'normal', false, x, y)
        effect('ring', e.x, e.y + 10, 0.27, '#e8ffc4', 17)
      }
    }
    nextSpawn -= dt
    if (nextSpawn > 0 || enemies.length >= 105 || s.time >= duration) return
    const burst = s.time % 30 >= 23
    let rate = (0.82 + stage * 0.058 + Math.min(1, s.time / duration) * 0.36) * (burst ? 1.45 : 1)
    if (s.boss) rate *= 0.4
    nextSpawn = (0.74 + rand() * 0.52) / rate
    const pick = rand()
    const tankPct = stage === 1 && s.time < 20 ? 0 : 0.04 + 0.015 * stage
    const runnerPct = 0.10 + 0.018 * stage
    const type = pick < runnerPct ? 'runner' : pick < runnerPct + tankPct ? 'tank' : 'normal'
    spawn(type, false)
  }

  function drop(x, y, type, value) {
    const d = {x: clampX(x), y: clampY(y), type: type, value: value, age: 0, magnet: false}
    if (type === 'heart' && s.scene === 'class') rooms.resolveDesk(d)
    drops.push(d)
  }
  function defeat(e) {
    e.dead = true
    if (e.slam) e.slam.dead = true
    const ko = effect('ko', e.x, e.y, 0.36, '#fff5aa', e.r)
    ko.model = e.model
    ko.side = e.x === p.x ? p.face : e.x > p.x ? 1 : -1
    s.kills++
    s.xp++
    const boss = e.type === 'boss'
    sparks(e.x, e.y, '#8ef6c1', 7)
    if (boss || e.elite) {
      effect('ring', e.x, e.y, 0.5, '#ffdc55', boss ? 130 : 68)
      s.shake = Math.max(s.shake, 5)
      drop(e.x - 22, e.y + 4, 'heart', boss ? 30 : 18)
      drop(e.x + 22, e.y + 4, 'magnet', 0)
      drop(e.x, e.y - 10, 'xp', 15)
      if (boss) {
        if(endless)s.endlessBossKills++
        s.boss = null
        s.bossDefeated = true
        s.bossDownAt = s.time
        clearZones()
        for (let i = 0; i < shots.length; i++) if (shots[i].type === 'orb') shots[i].dead = true
      }
      sound('special')
      return
    }
    const bonus = e.id <= 14 ? 0.5 : rand()
    drop(e.x, e.y + 5, 'xp', e.chaser ? 8 : e.type === 'tank' ? 5 : bonus < 0.18 ? 3 : 1)
    if (bonus > 0.996) drop(e.x + 16, e.y - 10, 'magnet', 0)
    else if (bonus > 0.9905 && p.hp < p.maxHp) drop(e.x + 16, e.y - 10, 'heart', 18)
  }

  function hit(e, damage, kind, knock, action) {
    if (e.dead || e.hp <= 0) return
    if (e.slam && (kind === 'smash' || kind === 'dash' || kind === 'rescue' || kind === 'super')) {
      e.slam.dead = true
      e.slam = null
      label(e.x, e.y - 43, tr('打断！'), '#9dffed')
    }
    const boost = 1 + (boosts[kind] || 0) * (kind === 'dash' ? mastery.speed : mastery[kind] || 0)
    const support = e.type === 'boss' && s.time >= duration && s.saved === allTeachers.length ? 3 : 1
    // 冲锋护甲仅在蓄力和直线冲锋时生效。主动冲刺、救援冲击波和必杀均可破甲。
    if (e.rush && (kind === 'dash' || kind === 'super' || kind === 'rescue')) {
      if (kind === 'dash') {
        p.cd = Math.max(0, p.cd - 2)
        p.hp = Math.min(p.maxHp, p.hp + 10)
        label(p.x, p.y - 38, tr('破甲反击！'), '#88ffd4')
        sound('special')
      }
      e.rush = false
      e.warn = e.charge = 0
      if (e.line) e.line.dead = true
    }
    const armor = e.rush ? 0.08 : 1
    const dmg = Math.round(damage * armor * support * boost * (1 + 0.2 * ranks.power + 0.05 * mastery.power) * (bonuses.teacher0 ? 1.2 : 1))
    if (dmg <= 0) return
    // 将同一次按键产生的拳脚、音波和延迟命中的投射物视作一招。
    // 满血小怪可扛住第一招。后续出招、冲刺追击和必杀可正常收尾。
    let applied = Math.min(e.hp, dmg)
    if (kind !== 'super' && !e.elite && e.type !== 'boss' && !e.chaser) {
      const source = kind === 'dash' ? -dashNo : kind === 'rescue' ? 'rescue' + s.saved : action == null ? s.strikes : action
      if (e.hp === e.maxHp) e.opening = source
      if (source === e.opening) {
        const floor = Math.ceil(e.maxHp * (e.type === 'tank' ? 0.55 : 0.38))
        applied = Math.min(applied, e.hp - floor)
        if (applied <= 0) return
      }
    }
    e.hp -= applied
    // 只计算玩家实际造成伤害的命中，满血不囤治疗，救援和必杀不吸血。
    if (kind !== 'ally' && ranks.leech && kind !== 'rescue' && kind !== 'super' && p.hp < p.maxHp && s.time + 1e-8 >= leechReady) {
      if (++leechHits >= leechThreshold) {
        leechHits = 0
        leechReady = s.time + leechCooldown
        recover('吸血', leechPoints[ranks.leech] + mastery.leech)
      }
    }
    // 队友击败计入升级，但助攻不替玩家续连招、积气或触发吸血。
    if (kind !== 'ally') {
      s.combo++
      s.comboTime = 2.2
      if (s.combo > s.maxCombo) s.maxCombo = s.combo
    }
    // 命中、击退都积气，近身招式额外回气。必杀技自身不回气。
    const close = kind === 'punch' || kind === 'kick' || kind === 'smash'
    if (kind !== 'ally' && kind !== 'super' && s.energy < maxEnergy && !s.superTime) {
      const charge = s.level < 9 ? 2 : 1
      quarterCharge += (bonuses.teacher3 ? 1 : 0) + charge * (e.hp <= 0 ? 2 : 1) + (close ? 2 : 0) + (e.hp <= 0 && e.elite ? 10 : 0)
      s.energy = Math.min(maxEnergy, s.energy + Math.floor(quarterCharge / 4))
      quarterCharge = s.energy === maxEnergy ? 0 : quarterCharge % 4
    }
    e.flash = 0.12
    const color = INK[kind] || '#ffffff'
    const heavy = kind === 'smash' || kind === 'super' || kind === 'dash'
    if (fx.length < 140 || close || heavy) {
      const impact = effect('impact', e.x, e.y, heavy ? 0.23 : 0.135, color, heavy ? 31 : close ? 23 : 13)
      impact.heavy = heavy
    }
    sparks(e.x, e.y, color, heavy ? 6 : 3)
    label(e.x + (visual() - .5) * (e.final ? 71 : 12), e.y - e.r - (e.final ? 34 : e.elite ? 23 : 11), applied, color)
    if (!close && kind !== 'super' && s.time >= hitSound) {
      sound('hit')
      hitSound = s.time + 0.072
    }
    if (e.hp <= 0) defeat(e)
    else if (knock && !e.charge && !e.warn && !e.slam && e.type !== 'boss') {
      const dx = e.x - p.x, dy = e.y - p.y
      const scale = (e.chaser ? 0.12 : e.elite ? 0.45 : 1) * knock / (Math.sqrt(dx * dx + dy * dy) || 1)
      e.kx += dx * scale
      e.ky += dy * scale
    }
  }
  function recover(source, value) {
    if (p.hp <= 0 || p.hp >= p.maxHp) return
    const gained = Math.min(value, p.maxHp - p.hp)
    p.hp += gained
    label(p.x, p.y - (source === '吸血' ? 49 : 33), tr(source) + ' +' + gained, '#82ffb1')
    effect('ring', p.x, p.y + 7, 0.32, '#60eca6', 23)
  }
  function hurt(amount) {
    if (p.inv > 0 || p.hp <= 0) return
    const guard = [0, 8, 14, 20][ranks.guard] + mastery.guard * 2
    // 从第五波起，弹幕、红圈与接触都随波次加压，避免高阶回复抵消全部伤害。
    if(endless)amount*=1+Math.max(0,s.wave-4)*.072
    amount = Math.max(1, Math.round(amount * (bonuses.teacher5 ? 0.8 : 1) * (1 - guard / 100)))
    p.hp = Math.max(0, p.hp - amount)
    // 首领到场前给新手多留一点脱身时间，后几关仍需主动闪避。
    p.inv = endless ? (s.wave<3?1.16:1) : s.time < config.bossAt ? (stage < 3 ? 1.36 : 1.16) : 1
    p.hurt = 0.3
    s.shake = Math.max(s.shake, 4)
    effect('ring', p.x, p.y, 0.2, INK.danger, 32)
    label(p.x, p.y - 30, '-' + amount, INK.danger)
    sound('hurt')
  }

  function absorbCrystal(value) {
    if (s.energy >= maxEnergy) return
    // 晶石只给必杀积气。每次击败只在 defeat 中记一次，与掉落数量无关。
    chargeDrops += value * (bonuses.teacher1 ? 6 : 5) + Math.min(8, mastery.magnet) * 4
    s.energy = Math.min(maxEnergy, s.energy + Math.floor(chargeDrops / 60))
    chargeDrops = s.energy === maxEnergy ? 0 : chargeDrops % 60
  }

  function guide() {
    // 全员从开场就在各自的房间。先救眼前的人，离开房间后按任务卡顺序继续。
    const target = s.teachers[0] || allTeachers.find(t => !t.saved)
    s.target = target || null
    s.route = target && target.scene !== s.scene ? rooms.route(map, s.scene, p, target).exit : null
  }

  function enterRoom(exit) {
    const oldX = p.x, oldY = p.y
    const rapidReturn = (endless || s.boss) && exit.to === s.prevScene && s.sceneTime < 2
    s.prevScene = s.scene
    s.scene = exit.to
    s.sceneTime = 0
    s.transitions++
    bounds = s.bounds = map[s.scene].bounds
    s.exits = map[s.scene].exits
    s.entryLocked = s.exits.find(d => d.to === s.prevScene)
    p.x = exit.arrival.x
    p.y = exit.arrival.y
    // 首领战立即折返时保留落地保护，避免连续往返叠出全程无敌。
    p.inv = Math.max(p.inv, rapidReturn ? 0.35 : 1.05)
    p.dash = 0
    p.vx = p.vy = 0
    p.moving = false
    team.relocate()
    // 只结算已经吸到的晶石。未拾取的道具留在原处，返回时扣除离开的时间。
    const left = []
    for (const d of drops) {
      if (d.magnet && d.type === 'xp') absorbCrystal(d.value)
      else if (!d.dead && !d.emergency) { d.magnet = false; left.push(d) }
    }
    roomDrops[s.prevScene] = { time: s.time, items: left }
    clearZones()
    drops.length = shots.length = fx.length = 0
    const previous = roomDrops[s.scene]
    if (previous) {
      for (const d of previous.items) {
        d.age += s.time - previous.time
        if (d.age <= 38) drops.push(d)
      }
      delete roomDrops[s.scene]
    }
    // 追敌保持相对方位与剩余生命。Boss 过门后重新蓄力，玩家有短暂无敌时间。
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]
      const dx = e.x - oldX, dy = e.y - oldY
      const d = Math.sqrt(dx * dx + dy * dy) || 1
      const mult = Math.max(1, (95 + e.r) / d)
      e.x = p.x + dx * mult
      e.y = p.y + dy * mult
      if (s.scene === 'class') rooms.resolveDesk(e)
      e.warn = e.charge = e.kx = e.ky = 0
      e.rush = false
      e.line = null
      if (e.type === 'boss' || e.elite) e.action = 0.92
    }
    s.teachers = allTeachers.filter(t => !t.saved && t.scene === s.scene)
    effect('ring', p.x, p.y, 0.38, '#fff9a0', 65)
    banner('进入{0}', 1.3, rooms.names[s.scene])
    sound('special')
  }

  function portals(dt) {
    s.sceneTime += dt
    for (let i = 0; i < s.exits.length; i++) {
      const door = s.exits[i], dist = distance2(p, door)
      if (door === s.entryLocked) {
        if (s.sceneTime > 0.75 && dist > (door.r + 13) * (door.r + 13)) s.entryLocked = null
        else continue
      }
      if (dist <= door.r * door.r) { enterRoom(door); return }
    }
  }

  function evacuate(a) {
    delete bonuses[a.id]
    if (a.id === 'teacher2') {
      // 只收回伙伴临时提供的上限，保留牛奶、早餐等自行升级的部分。
      p.maxHp -= 50
      p.hp = Math.min(p.hp, p.maxHp)
    }
    effect('ring', a.x, a.y, .49, '#88ffdf', 30)
    sparks(a.x, a.y - 7, '#88ffdf', 7)
    const message=effect('text',a.x,a.y-20,1.1,'#a2ffe3')
    message.text=tr('{0}已撤离',a.name)
  }

  function rescueTeachers() {
    if (bonuses.student2 && s.time >= lastHeal + 5) {
      lastHeal = s.time
      const amount = Math.min(5, p.maxHp - p.hp)
      if (amount > 0) {
        p.hp += amount
        label(p.x, p.y - 28, '+' + amount, '#77ff96')
      }
    }
    for (let i = s.teachers.length - 1; i >= 0; i--) {
      const t = s.teachers[i]
      if (distance2(p, t) > t.r * t.r) continue
      t.saved = true
      s.teachers.splice(i, 1)
      s.rescued.push(t)
      team.join(t)
      s.saved++
      bonuses[t.id] = true
      if (t.id === 'teacher2') p.maxHp += 50
      if (t.id === 'student2') lastHeal = s.time
      p.hp = Math.min(p.maxHp, p.hp + 30)
      p.inv = Math.max(p.inv, 1.6)
      // 救援后的援军从视野边缘进入。
      rescueUntil = s.time + 2.35
      reinforceAt = s.time + 0.45
      banner('救出{0}！{1}', 2.8, t.name, t.bonus)
      label(t.x, t.y - 24, tr('救援成功'), '#fff370')
      sound('special')
      sound('heal')
      const range = Math.sqrt(s.width * s.width + s.height * s.height) * 0.5 + t.r
      effect('ring', t.x, t.y, 0.55, '#ffea77', range)
      effect('ring', t.x, t.y, 0.42, '#75ffdd', range * 0.7)
      sparks(t.x, t.y, '#ffdf47', 19)
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j]
        if (distance2(e, t) <= range * range) hit(e, 125, 'rescue', 500)
      }
      s.shake = Math.max(s.shake, 3)
    }
  }

  function updateDrops(dt) {
    s.pulse = Math.max(0, s.pulse - dt)
    const pull = s.pickupRadius + (s.pulse ? 32 : 0)
    const supply = 28 + 8 * ranks.magnet
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i]
      d.age += dt
      const dx = p.x - d.x, dy = p.y - d.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      const xp = d.type === 'xp'
      if (dist <= (xp ? pull : supply) && (d.type !== 'heart' || p.hp < p.maxHp)) d.magnet = true
      if (d.magnet) {
        const step = dt * Math.min(1150, 327 + dist * 1.65)
        if (dist <= 12 + step) {
          d.dead = true
          if (xp) {
            absorbCrystal(d.value)
            if (s.time >= pickupSound) {
              sound('pickup')
              pickupSound = s.time + 0.075
            }
            sparks(p.x, p.y, '#7ffcff', 3)
          } else if (d.type === 'heart') {
            team.consume(d)
            const amount = Math.min(d.value, p.maxHp - p.hp)
            p.hp += amount
            if (amount > 0) {
              label(p.x, p.y - 25, '+' + amount, '#77ff96')
              sound('heal')
            }
          } else {
            s.pulse = 2.4
            effect('ring', p.x, p.y, 0.5, '#64eaff', s.pickupRadius + 32)
            sound('special')
          }
        } else {
          d.x += dx * step / dist
          d.y += dy * step / dist
        }
      } else if (d.age > 38 || dist > 1250) d.dead = true
    }
    compact(drops)
    if (drops.length > 240) drops.splice(0, drops.length - 240)
  }

  const moves = [
    null,
    {kind: 'punch', reach: 70, active: 0.16, delay: 0.22, knock: 82},
    {kind: 'kick', reach: 85, active: 0.2, delay: 0.26, knock: 123},
    {kind: 'smash', reach: 108, active: 0.28, delay: 0.46, knock: 405}
  ]

  function pose(stage, angle, reach, active, kind) {
    p.stage = stage
    p.aim = angle
    p.attack = active
    p.face = Math.cos(angle) >= 0 ? 1 : -1
    const arc = effect('slash', p.x, p.y, active, INK[kind], reach)
    arc.angle = angle
    arc.stage = stage
    hitSound = s.time + 0.1
    const old = s.events.indexOf('hit')
    if (old >= 0) s.events.splice(old, 1)
    sound(kind)
  }

  // 一次按下只入队一次。允许快速点完本套三招，不预存下一整套。
  function pressAttack() {
    if (s.state !== 'playing') return
    const limit = s.nextStrike === 1 && s.strikeCD > 0.12 ? 1 : 4 - s.nextStrike
    if (queued < limit) queued++
  }
  function cancelAttacks() { queued = 0 }

  function melee() {
    if (!queued || s.strikeCD > 0 || p.dash || s.superTime > 0.24) return false
    queued--
    const stage = s.nextStrike, move = moves[stage]
    let target = null, best = Infinity
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]
      if (e.dead) continue
      const d = distance2(e, p), reach = move.reach + e.r
      if (d < reach * reach && d < best) { target = e; best = d }
    }
    // 允许空挥和提前准备第三招，只有主动出招时才辅助瞄准。
    const aim = target || nearest(p, s.boss ? 392 : 187)
    const angle = aim ? Math.atan2(aim.y - p.y, aim.x - p.x) :
      p.moving ? Math.atan2(p.vy, p.vx) : p.face > 0 ? 0 : Math.PI
    pose(stage, angle, move.reach, move.active, move.kind)
    s.strikes++
    s.strikeCD = move.delay
    s.chainLeft = stage === 3 ? 0 : 0.95
    s.nextStrike = stage === 3 ? 1 : stage + 1
    const base = stage === 1 ? 11 + s.level : stage === 2 ? 15 + s.level * 1.4 : 29 + s.level * 2.3
    const directionX = Math.cos(angle), directionY = Math.sin(angle)
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]
      if (e.dead) continue
      const dist2 = distance2(e, p), reach = move.reach + e.r
      if (dist2 > reach * reach) continue
      if (stage !== 3 && e !== target) {
        const dot = (e.x - p.x) * directionX + (e.y - p.y) * directionY
        if (dot < Math.sqrt(dist2) * (stage === 1 ? 0.73 : -0.38)) continue
      }
      hit(e, base, move.kind, move.knock)
    }
    if (stage === 3) {
      effect('ring', p.x, p.y + 8, 0.28, INK.smash, move.reach)
      effect('ring', p.x, p.y + 8, 0.19, '#fffaad', move.reach * 0.8)
      if (target) s.shake = Math.max(s.shake, 4.2)
    } else if (target) s.shake = Math.max(s.shake, stage === 1 ? 1.5 : 2.2)
    return true
  }

  function unleash() {
    if (s.energy < 100 || s.superTime > 0) return
    s.energy -= 100
    s.superTime = 0.65
    p.inv = Math.max(p.inv, 0.85)
    p.dash = 0
    s.strikeCD = 0.48
    s.nextStrike = 1
    s.chainLeft = 0
    cancelAttacks()
    pose(3, p.face > 0 ? 0 : Math.PI, 182, 0.28, 'super')
    const range = Math.sqrt(s.width * s.width + s.height * s.height) * 0.54
    effect('ring', p.x, p.y, 0.52, '#fff994', range)
    effect('ring', p.x, p.y, 0.4, '#ff824f', range * 0.87)
    effect('ring', p.x, p.y, 0.28, '#ffffff', range * 0.64)
    sparks(p.x, p.y, '#ffe348', 12)
    label(p.x, p.y - 41, tr('超必杀！'), '#ffe348')
    s.shake = 7
    for (let i = 0; i < shots.length; i++) if (shots[i].type === 'orb') shots[i].dead = true
    clearZones()
    for (let i = 0; i < enemies.length; i++) hit(enemies[i], 150 + s.level * 6, 'super', 590)
    reinforceAt = s.time + 0.22
  }

  function movePlayer(dt, dx, dy, dash) {
    p.cd = Math.max(0, p.cd - dt)
    p.inv = Math.max(0, p.inv - dt)
    p.hurt = Math.max(0, p.hurt - dt)
    p.dash = Math.max(0, p.dash - dt)
    const length = Math.sqrt(dx * dx + dy * dy)
    if (length < 0.05) dx = dy = 0
    if (length > 1) { dx /= length; dy /= length }
    if (!p.dash) {
      if (!p.attack && Math.abs(dx) >= 0.08) p.face = dx > 0 ? 1 : -1
      if (dash && !p.cd) {
        dashNo++
        p.dash = 0.17
        p.cd = 4
        p.inv = Math.max(p.inv, 0.33)
        const d = Math.sqrt(dx * dx + dy * dy)
        p.vx = (d ? dx / d : p.face) * 690
        p.vy = (d ? dy / d : 0) * 690
        effect('ring', p.x, p.y, 0.2, INK.dash, 42)
        sound('dash')
      } else {
        const speed = 132 * (1 + 0.12 * ranks.speed) * (bonuses.student0 ? 1.1 : 1)
        p.vx = dx * speed
        p.vy = dy * speed
      }
    }
    p.moving = !!(p.vx || p.vy)
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.x = clampX(p.x)
    p.y = clampY(p.y)
    if (s.scene === 'class') rooms.resolveDesk(p)
    if (p.dash) {
      sparks(p.x, p.y, INK.dash, 2)
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i]
        if (e.dashed !== dashNo && distance2(e, p) < (e.r + 23) * (e.r + 23)) {
          e.dashed = dashNo
          hit(e, 27 + 2 * s.level, 'dash', 300)
        }
      }
    }
  }

  function shot(type, origin, angle, speed, radius, life, damage) {
    const q = {
      type: type, x: origin.x, y: origin.y, angle: angle, r: radius, life: life,
      speed: speed, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      damage: damage, hit: [], strike: s.strikes
    }
    shots.push(q)
    return q
  }

  function nearest(origin, range, skip) {
    let near = null, best = range * range
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]
      if (e.dead || (skip && skip.indexOf(e.id) >= 0)) continue
      const d = distance2(origin, e)
      if (d < best) { near = e; best = d }
    }
    return near
  }

  function firePlanes(target) {
    const rank = ranks.plane
    const count = [0, 1, 2, 2, 3, 4][rank]
    let aimed = target
    const used = []
    for (let i = 0; i < count; i++) {
      if (i) aimed = nearest(p, 240, used) || target
      used.push(aimed.id)
      const angle = Math.atan2(aimed.y - p.y, aimed.x - p.x)
      const q = shot('plane', p, angle, rank >= 4 ? 470 : 390, 7, 1.35, [0, 14, 15, 21, 24, 29][rank])
      q.pierce = rank < 3 ? 1 : rank === 5 ? 3 : 2
      q.target = aimed
      if (aimed === target && i) {
        q.x += Math.cos(angle + Math.PI * 0.5) * 8 * (i % 2 ? 1 : -1)
        q.y += Math.sin(angle + Math.PI * 0.5) * 8 * (i % 2 ? 1 : -1)
      }
    }
    if (!p.moving && !p.attack) p.face = target.x > p.x ? 1 : -1
    planeCD = (rank === 5 ? 0.32 : 0.47) / (bonuses.student1 ? 1.2 : 1)
    sound('shot')
  }

  function fireBall(target) {
    const rank = ranks.ball
    for (let i = 0; i < (rank === 5 ? 2 : 1); i++) {
      const aimed = i ? nearest(p, 390, [target.id]) || target : target
      const angle = Math.atan2(aimed.y - p.y, aimed.x - p.x)
      const q = shot('ball', p, angle, 430, 10, 3.2, [0, 17, 19, 28, 32, 42][rank])
      q.pierce = [0, 4, 6, 6, 9, 9][rank]
      q.target = aimed
    }
    ballCD = (rank >= 3 ? 1.24 : 1.65) / (bonuses.student1 ? 1.2 : 1)
    sound('shot')
  }

  function broadcast() {
    const rank = ranks.speaker
    const range = [0, 127, 158, 164, 210, 390][rank]
    if (!nearest(p, range)) { speakerCD = 0.1; return }
    effect('ring', p.x, p.y, 0.43, INK.speaker, range)
    effect('ring', p.x, p.y, 0.32, '#fff9a0', range * 0.65)
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]
      if (distance2(e, p) <= range * range) hit(e, [0, 18, 27, 30, 43, 49][rank], 'speaker', 320)
    }
    speakerCD = [0, 4, 3.9, 3, 2.85, 2][rank]
    sound('special')
  }

  function lightning(target) {
    const rank = ranks.bolt, used = []
    const count = [0, 3, 5, 5, 8, 10][rank]
    let origin = p
    for (let i = 0; i < count && target; i++) {
      line('bolt', origin.x, origin.y, target.x, target.y, 0.18, INK.bolt)
      used.push(target.id)
      hit(target, [0, 18, 21, 31, 37, 74][rank], 'bolt', 55)
      origin = target
      target = nearest(origin, 160, used)
    }
    boltCD = rank >= 3 ? 1.27 : 1.73
    sound('special')
  }

  function fire(dt, strike) {
    // 各技能独立冷却。冷却结束只代表技能可用，下一次实际出招才会发动。
    planeCD -= dt
    if (ranks.ball) ballCD -= dt
    if (ranks.bolt) boltCD -= dt * (bonuses.teacher4 ? 1.2 : 1)
    if (ranks.speaker) speakerCD -= dt * (bonuses.teacher4 ? 1.2 : 1)
    if (strike && ranks.speaker && speakerCD <= 0) broadcast()
    if (strike && (planeCD <= 0 || (ranks.ball && ballCD <= 0) || (ranks.bolt && boltCD <= 0))) {
      const target = nearest(p, s.boss ? 392 : Math.min(187, s.height * 0.44))
      if (target) {
        if (planeCD <= 0) firePlanes(target)
        if (ranks.ball && ballCD <= 0) fireBall(target)
        if (ranks.bolt && boltCD <= 0) lightning(target)
      }
    }
    const rank = ranks.star
    if (strike && rank) orbitLeft = 0.65
    if (!rank || orbitLeft <= 0) return
    orbitLeft -= dt
    const count = [0, 2, 3, 3, 4, 6][rank]
    const range = rank < 4 ? 53 : 71
    starAngle += dt * (rank < 3 ? 3.6 : 5.2)
    for (let i = 0; i < count; i++) {
      const a = starAngle + i * TAU / count
      const x = p.x + Math.cos(a) * range, y = p.y + Math.sin(a) * range
      const q = shot('star', {x:x,y:y}, a, 0, rank >= 4 ? 13 : 11, dt, [0, 14, 17, 26, 28, 36][rank])
      q.orbit = true
    }
  }

  function updateShots(dt) {
    for (let i = 0; i < shots.length; i++) {
      const q = shots[i]
      if (q.dead) continue
      if (q.life <= 0) { q.dead = true; continue }
      q.life -= dt
      const ball = q.type === 'ball'
      if (q.target && q.target.dead) q.target = ball ? nearest(q, 265, q.hit) : null
      if (q.target) {
        const dx = q.target.x - q.x, dy = q.target.y - q.y
        const factor = q.speed / (Math.sqrt(dx * dx + dy * dy) || 1)
        q.vx = dx * factor
        q.vy = dy * factor
        if (!ball) q.angle = Math.atan2(q.vy, q.vx)
      }
      q.x += q.vx * dt
      q.y += q.vy * dt
      if (ball) q.angle += 9 * dt
      if (q.type === 'orb') {
        if (distance2(p, q) < 16 * 16) {
          hurt(q.damage)
          q.dead = true
          sparks(q.x, q.y, INK.orb, 3)
        }
        continue
      }
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j]
        if (e.dead || (q.orbit && e.starCD > 0)) continue
        const reach = e.r + q.r
        if (distance2(e, q) > reach * reach || q.hit.indexOf(e.id) >= 0) continue
        hit(e, q.damage, q.type, q.orbit ? 135 : 57, q.strike)
        if (q.orbit) {
          e.starCD = 0.33
          continue
        }
        q.pierce--
        if (!q.pierce) { q.dead = true; break }
        q.hit.push(e.id)
        q.target = ball ? nearest(q, 275, q.hit) : null
        if (ball) break
      }
    }
    compact(shots)
  }

  function warnCharge(e, angle) {
    e.angle = angle
    e.warn = e.type === 'boss' ? 0.87 : e.rush ? 0.84 - 0.034 * stage : 0.56
    const length = e.type === 'boss' ? 298 : e.rush ? 240 : 184
    e.line = line('warn', e.x, e.y, e.x + Math.cos(angle) * length, e.y + Math.sin(angle) * length, e.warn, INK.danger)
  }
  // 半血时按顺序锁定位置，每一个圈出现后都固定在原地。穿门会清除旧房间的圈。
  function rollCall(boss) {
    if (!boss.called && boss.hp * 2 <= boss.maxHp) {
      boss.called = true
      boss.marks = 2 + Math.floor(stage / 2)
      boss.markAt = s.time
      banner('连续点名！走出红圈', 2)
      sound('special')
    }
    if (!boss.marks || s.time < boss.markAt || s.sceneTime < 0.72) return
    const lead = stage >= 4 && boss.marks % 2 === 0 ? 0.32 : 0
    const x = clampX(p.x + p.vx * lead), y = clampY(p.y + p.vy * lead)
    const f = effect('circle', x, y, 0.93 - stage * 0.028, INK.danger, 45 + stage * 2)
    f.mark = boss.marks--
    zones.push({x, y, fx: f, damage: 11 + stage * 2})
    boss.markAt = s.time + 0.63 - stage * 0.032
  }
  function bossPower(e,dt) {
    if (e.cast > 0) {
      e.cast = Math.max(0,e.cast - dt)
      if (!e.cast) {
        s.shake = Math.max(5,s.shake)
        effect('ring',e.x,e.y,0.46,'#ee3878',126)
        sound('smash')
      }
      return true
    }
    if (s.time < e.nextCast || e.warn || e.charge || s.sceneTime < 0.75) return false
    const move=finishers[endless?e.finisher:stage-1]
    e.casts++
    e.cast=e.castMax=1.43-stage*0.045
    e.nextCast=s.time+(e.hp*2<e.maxHp ? 6.4 : 9.4)
    e.action=1.1
    e.kx=e.ky=0
    sound('special')
    banner('{0}！{1}', e.cast, e.ultimate, move[3])
    for(const pos of move[2]){
      const x=p.x+pos[0], y=p.y+pos[1]
      const f=effect('circle',x,y,e.cast,'#ff355e',move[1])
      f.finisher=true
      zones.push({x,y,fx:f,damage:22+stage*2})
    }
    return true
  }
  function clearZones() {
    if (s.boss && s.boss.cast>0) {
      s.boss.cast=0
      s.bannerTime=0
    }
    for (const z of zones) {
      z.fx.dead = true
      if (z.source) z.source.slam = null
    }
    zones.length = 0
  }

  // 重装丧尸原地蓄力，玩家可以走出范围，也可以近身用第三招打断。
  function heavySlam(e) {
    const f = effect('circle', e.x, e.y, 0.96 - stage * 0.025, INK.danger, 75 + stage * 2)
    f.slam = true
    e.slam = f
    e.kx = e.ky = 0
    zones.push({x:e.x, y:e.y, fx:f, source:e, damage:19 + 2 * stage})
    slamAt = s.time + 6.2 - stage * 0.32
    sound('special')
  }

  function pattern(e, angle) {
    const boss = e.type === 'boss'
    const rage = boss && e.hp < e.maxHp * 0.5
    const move = boss ? (e.step++ % 3) : e.type === 'runner' ? 0 : 1
    if (move === 0) {
      warnCharge(e, angle)
    } else if (move === 1) {
      const count = boss ? (rage ? 15 : 11) : 7
      for (let i = 0; i < count; i++) {
        const a = angle + i * TAU / count
        shot('orb', e, a, (boss ? 138 : 114) + stage * 3, 7, 3.3, (boss ? 14 : 10) + stage)
      }
      effect('ring', e.x, e.y, 0.38, INK.orb, 67)
    } else {
      const dir = Math.atan2(p.vy, p.vx)
      for (let i = 0; i < 3; i++) {
        const a = dir + (i === 1 ? 0.58 : -0.58)
        const x = p.x + (i ? 98 * Math.cos(a) : 0)
        const y = p.y + (i ? 98 * Math.sin(a) : 0)
        const f = effect('circle', x, y, 0.87, INK.danger, 48)
        zones.push({x:x, y:y, fx:f, damage:16 + stage})
      }
    }
    e.action = boss ? (rage ? 1.72 : 2.58) : 3.15
  }

  function updateEnemies(dt) {
    if (s.boss) rollCall(s.boss)
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i]
      if (e.dead) {
        if (e.line) e.line.dead = true
        continue
      }
      e.flash = Math.max(0, e.flash - dt)
      e.starCD = Math.max(0, e.starCD - dt)
      const boss = e.type === 'boss'
      if (!boss && !e.elite && (Math.abs(e.x - p.x) > s.width * 0.5 + 185 || Math.abs(e.y - p.y) > s.height * 0.5 + 185)) positionAtEdge(e)
      const dx = p.x - e.x, dy = p.y - e.y
      const dist = Math.sqrt(dx * dx + dy * dy) || 0.01
      if (boss && bossPower(e,dt)) continue
      if (e.slam) continue
      if (stage >= 3 && e.type === 'tank' && !e.elite && dist < 83 &&
          s.time >= slamAt && s.sceneTime > 0.9 && (endless||!s.bossDefeated)) {
        heavySlam(e)
        continue
      }
      if (e.warn > 0) {
        e.warn = Math.max(0, e.warn - dt)
        if (!e.warn) e.charge = boss || e.rush ? 0.6 : 0.46
      } else if (e.charge > 0) {
        const step = Math.min(dt, e.charge) * (boss ? 497 : 400)
        e.charge = Math.max(0, e.charge - dt)
        e.x += Math.cos(e.angle) * step
        e.y += Math.sin(e.angle) * step
        if (!e.charge) e.rush = false
      } else {
        e.face = dx > 0 ? 1 : -1
        e.action -= dt
        if ((boss || e.elite) && e.action <= 0 && dist < 330) pattern(e, Math.atan2(dy, dx))
        const catchUp = (boss || e.elite) && dist > 275 ? 195 : e.speed
        const next = s.scene === 'class' ? rooms.waypoint(e, p) : p
        const stepX = next.x - e.x, stepY = next.y - e.y
        const stepDist = next === p ? dist : Math.sqrt(stepX * stepX + stepY * stepY)
        const speed = dist > 8 && stepDist ? catchUp * (e.slowUntil > s.time ? e.slowFactor : 1) / stepDist : 0
        e.x += (stepX * speed + e.kx) * dt
        e.y += (stepY * speed + e.ky) * dt
        e.kx *= (1 - 8 * dt)
        e.ky *= (1 - 8 * dt)
      }
      // 轻微分离，既能形成包围圈，也不会让大量敌人完全叠在一起。
      if (!e.warn && !e.charge && !boss) {
        for (let j = 0; j < i; j++) {
          const other = enemies[j]
          if (other.dead) continue
          const reach = (e.r + other.r) * 0.91
          const rx = e.x - other.x
          if (Math.abs(rx) > reach) continue
          const ry = e.y - other.y
          const d2 = rx * rx + ry * ry
          if (d2 >= reach * reach) continue
          const d = Math.sqrt(d2) || 0.01
          const f = Math.min(0.5, dt * 22) * (reach - d) / d
          e.x += rx * f
          e.y += ry * f
          if (!other.warn && !other.charge && !other.slam && other.type !== 'boss') {
            other.x -= rx * f
            other.y -= ry * f
          }
        }
      }
      if (s.scene === 'class') rooms.resolveDesk(e)
      const touch = e.r + 8
      if (distance2(e, p) < touch * touch) hurt(e.damage + (e.charge ? (e.rush ? 11 : 5) : 0))
    }
    compact(enemies)
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i]
      if (z.source && (z.source.dead || z.source.slam !== z.fx)) { z.dead = true; continue }
      if (z.fx.t < z.fx.life) continue
      z.dead = true
      if (z.source) {
        z.source.slam = null
        s.shake = Math.max(s.shake, 3)
        sound('hit')
      }
      effect('ring', z.x, z.y, 0.28, INK.orb, z.fx.r)
      sparks(z.x, z.y, '#f690ff', 9)
      if (distance2(z, p) <= z.fx.r * z.fx.r) hurt(z.damage || 14)
    }
    compact(zones)
  }

  function step(dt, dx, dy, dash, ultimate) {
    const finishing=canFinish()
    s.time += dt
    if (s.time < duration && s.time + 1e-8 >= duration) s.time = duration
    s.comboTime = Math.max(0, s.comboTime - dt)
    if (s.comboTime < 1e-6) s.comboTime = s.combo = 0
    s.superTime = Math.max(0, s.superTime - dt)
    p.attack = Math.max(0, p.attack - dt)
    s.strikeCD = Math.max(0, s.strikeCD - dt)
    s.chainLeft = Math.max(0, s.chainLeft - dt)
    if (!s.chainLeft) s.nextStrike = 1
    updateFx(dt)
    team.expire(evacuate)
    // 最后一击已达成全部条件时，只把必杀特效放完，避免结算前再受伤或多算击败。
    if (finishing) {
      settleProgress()
      return
    }
    if (regenAt && s.time + 1e-8 >= regenAt) {
      recover('回血', regenPoints[ranks.regen] + mastery.regen)
      regenAt += regenSeconds
    }
    movePlayer(dt, dx, dy, dash)
    portals(dt)
    spawnWave(dt)
    horde.advance()
    rescueTeachers()
    guide()
    if (ultimate) unleash()
    const strike = melee()
    fire(dt, strike)
    updateShots(dt)
    team.update(dt)
    updateEnemies(dt)
    // 一次必杀可同时打倒首领和整群小怪。等命中循环结束再加入反扑队伍。
    if (s.bossDownAt === s.time && !s.horde.revenge) horde.advance()
    // 连续触发高等级群攻时，优先把下一小队调进视野，避免长时间没有目标。
    if (!endless && s.time > 12 && s.time < duration && !s.boss && s.superTime < 0.47 && s.time > nextRefill) {
      let visible = 0
      for (let i = 0; i < enemies.length && visible < 3; i++) {
        const e = enemies[i]
        if (Math.abs(e.x - p.x) < s.width * 0.47 && Math.abs(e.y - p.y) < s.height * 0.45) visible++
      }
      if (visible < 3) {
        reinforceAt = Math.min(reinforceAt, s.time + 0.05)
        nextRefill = s.time + 3.3
      } else nextRefill = s.time + 0.09
    }
    if (p.hp <= 0) {
      // 最后一击也可能同时击退多名敌人。失败帧不触发拾取，仍限制掉落数量。
      if (drops.length > 240) drops.splice(0, drops.length - 240)
      s.state = 'lost'
      sound('lose')
      return
    }
    updateDrops(dt)
    if (!s.overtime && s.time >= duration && !canFinish()) {
      s.overtime = true
      if (!s.horde.revenge)
        banner(s.saved < allTeachers.length ? '继续救援，找齐 3 位师生！' : '师生助威，攻击首领伤害翻三倍！', 2.6)
    }
    settleProgress()
  }

  function update(dt, dx, dy, dash, ultimate, attack) {
    s.events.length = 0
    if (attack && !held) pressAttack()
    held = !!attack
    if (!(dt > 0) || s.state !== 'playing') return
    dt = Math.min(0.1, dt)
    const n = Math.ceil(dt * 60)
    for (let i = 0; i < n && s.state === 'playing'; i++) {
      step(dt / n, dx || 0, dy || 0, dash && !i, ultimate && !i)
    }
    team.guide()
  }

  // 开场先让玩家读懂追击与晶石拾取，再从四侧补充新的一波。
  const start = [
    [77, 19], [-91, -26], [-49, 99], [124, -77], [218, 79],
    [230, -54], [-172, 45], [-214, -89], [-262, 94],
    [-315, -24], [298, -5], [335, 102], [63, 142], [-145, 139]
  ]
  const kx = Math.min(1.2, s.width / 800), ky = Math.min(1.2, s.height / 390)
  for (let i = 0; i < start.length; i++) {
    spawn(i === 7 || i === 11 ? 'runner' : 'normal', false, start[i][0] * kx, p.y+start[i][1] * ky)
  }
  if(endless)return s
  // 开场第一位老师已经被包围，留出一条可以冲刺救援的路线。
  const first = allTeachers[0]
  for (let i = 0; i < 4; i++) {
    const a = i * TAU / 4 + 0.35
    spawn('normal', false, first.x + 53 * Math.cos(a), first.y + 47 * Math.sin(a))
  }
  // 初始路线上放置显眼的晶石，沿指引救人为首次必杀积气。
  drop(46, 6, 'xp', 3)
  drop(89, 10, 'xp', 3)
  drop(118, 15, 'xp', 3)
  drop(63, -51, 'xp', 1)
  drop(-56, 51, 'xp', 1)
  drop(-126, 19, 'xp', 1)
  drop(143, 73, 'xp', 1)
  drop(268, -31, 'xp', 1)
  drop(-248, -26, 'xp', 3)
  return s
}

module.exports = { create: create, objective: objective, stages: stages, skills: skills, recommended: recommended, duration: stages[0].duration }
