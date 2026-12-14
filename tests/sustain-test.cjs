// 从工程顶层执行 node tests/sustain-test.cjs Mengzi-WeChat。
// 只在测试里隔离敌人、飞行物和拾取物。使用真实的战斗时间、按键、伤害和选卡逻辑。
'use strict'
const path=require('node:path'), assert=require('node:assert/strict')
const game=require(path.resolve(process.argv[2]||path.join(__dirname,'../Mengzi-WeChat'),'sim.js'))
const frame=1/60
const targets=new WeakMap()
function start(ranks={},carry={ranks}){
  const s=game.create({stage:1,seed:422,carry})
  targets.set(s,{...s.enemies[0],x:45,y:0,speed:0,hp:5000,maxHp:5000})
  s.player.inv=60
  return s
}
function clear(s){s.shots.length=s.enemies.length=s.drops.length=0}
function wait(s,n,dt=frame){
  for(let i=0;i<n;i++){clear(s);s.update(dt)}
}
function hit(s,n,superMove=false){
  clear(s)
  for(let i=0;i<n;i++)s.enemies.push({...targets.get(s),id:-1-i})
  if(superMove)s.energy=100
  const before=s.combo
  s.update(frame,0,0,false,superMove,!superMove)
  assert.equal(s.combo-before,n,'每个靶子应只被击中一次')
}

// 各档选卡描述与刚学会、已有技能升级后的首次回复时刻。
for(let rank=0;rank<3;rank++){
  const s=start({regen:rank,leech:rank})
  wait(s,600)
  assert.equal(s.state,'choice')
  const description=id=>s.choices.find(c=>c.id===id).desc.replace(/\s/g,'')
  const restore=[3,5,8][rank]
  assert.equal(description('regen'),'每6秒回复'+restore+'点生命')
  assert.equal(description('leech'),'每命中12次回复'+[3,5,7][rank]+'点，冷却3秒')
  s.player.hp=55
  const t=s.time
  wait(s,480)
  assert.equal(s.time,t)
  assert.equal(s.player.hp,55)
  assert(s.choose(s.choices.findIndex(c=>c.id==='regen')))
  // 10 秒时首次学习应在 16 秒生效，升级已学技能沿用 12 秒的下一跳。
  wait(s,(rank?120:360)-1)
  assert.equal(s.player.hp,55)
  wait(s,1)
  assert.equal(s.player.hp,55+restore)
}
for(const fps of [20,30,60]){
  const s=start({regen:1})
  wait(s,6*fps,1/fps)
  assert.equal(s.player.hp,s.player.maxHp)
  assert(!s.fx.some(f=>f.text?.startsWith('回血 +')))
  s.player.hp--
  wait(s,4*fps,1/fps)
  assert.equal(s.state,'choice')
  assert(s.choose(s.choices.findIndex(c=>c.id==='leech')))
  wait(s,2*fps-1,1/fps)
  assert.equal(s.player.hp,s.player.maxHp-1,'满血期间不应预存回复')
  wait(s,1,1/fps)
  assert.equal(s.player.hp,s.player.maxHp)
  assert(s.fx.some(f=>f.text==='回血 +1'),'只应显示有效回复量')
}

// 满血、必杀期间不积累吸血。恢复后只显示补齐上限所需的 1 点。
{
  const s=start({leech:3})
  hit(s,11)
  wait(s,30);s.player.hp--
  hit(s,12,true)
  assert.equal(s.player.hp,s.player.maxHp-1)
  wait(s,60);hit(s,1)
  assert.equal(s.player.hp,s.player.maxHp-1)
  wait(s,30);hit(s,11)
  assert.equal(s.player.hp,s.player.maxHp)
  assert(s.fx.some(f=>f.text==='吸血 +1'))
}
// 2.5 秒时的 11 次命中不能提前触发或计入下一轮，恰好 3 秒时应再次计数。
{
  const s=start({leech:1})
  s.player.hp=60
  hit(s,12)
  assert.equal(s.player.hp,63)
  wait(s,149);hit(s,11)
  assert.equal(s.player.hp,63)
  wait(s,29);hit(s,1)
  assert.equal(s.player.hp,63)
  wait(s,30);hit(s,11)
  assert.equal(s.player.hp,66)
}

// 1.15 版导出的进阶五级关卡存档，首关选了牛奶，击败进度为 59/60。
const previous={
  level:19,xp:59,progressType:'kills',itemReward:'heart',
  ranks:{plane:1,ball:0,star:0,speaker:0,bolt:0,speed:0,power:0,magnet:0,heart:3,regen:3,leech:3,guard:0},
  mastery:{plane:0,ball:0,star:0,speaker:0,bolt:0,speed:0,power:0,magnet:0,heart:0,regen:5,leech:5,guard:0}
}
const old=start({},JSON.parse(JSON.stringify(previous)))
assert.deepEqual(old.carry(),previous)
old.player.hp=90
hit(old,12);assert.equal(old.player.hp,102)
wait(old,358);assert.equal(old.player.hp,102)
wait(old,1);assert.equal(old.player.hp,115)
assert.deepEqual(old.carry(),previous)
console.log('回血与吸血通过。含三级卡面、选卡冻结、满血与溢出、必杀排除、三秒冷却边界、三档帧率和 1.15 旧档。')
