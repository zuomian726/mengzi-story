'use strict'

// 无尽挑战只有战斗时钟。每个阶段持续 30 秒，上一波的怪物、掉落和冷却都保留。
const seconds=30, tau=2*Math.PI, eps=1e-8
const tactics=[
  ['四面来袭','贴近打连招，冲刺穿出包围'],
  ['红线突袭','看到红线就侧移，冲刺可破甲'],
  ['首领追击','留一格必杀，应对首领反扑'],
  ['落点围堵','红圈预判前路，及时改变方向'],
  ['双向夹击','两侧同时冲锋，向空档突围'],
  ['重装合围','震地打断重砸，留意首领大招']
]
// 六种阵形循环，轮次推进会缩短间隔、增加协同攻击，首领另按八关顺序轮换。
const advanced=[
  ['交叉封路','绕开十字落点，再反向冲刺'],
  ['疾速追兵','折返避开追兵，找空档连打'],
  ['弹幕护卫','躲开弹幕，找机会逼近首领'],
  ['连环点名','连续转向，走出成排的红圈'],
  ['三面截击','避开交错红线，留一格必杀'],
  ['首领围城','分散重装群，再对付首领']
]
const tactic=w=>(w<=6?tactics:advanced)[(w-1)%6]

function createEndless(s,{spawn,warnCharge,effect,banner,sound,rand,zones,stages}){
  const p=s.player
  let packAt=1,chargeAt=0,markAt=0,eliteAt=0,serial=0,bossDue=false,bossIndex=0
  let anger=0
  function describe(){
    const w=s.wave
    const [name,hint]=tactic(w)
    s.waveName=name
    s.waveHint=hint
    s.nextWaveName=tactic(w+1)[0]
    s.waveLeft=seconds
    chargeAt=s.time+3
    markAt=s.time+5
    eliteAt=s.time+9
    if(w%3===0&&!s.boss)bossDue=true
    // 后期增加耐久和伤害，限制移动速度、同屏数量、红圈与冲锋频率。
    anger=w-1
    banner('第 {0} 波  ·  {1}',1.6,w,s.waveName)
    if(w>1)sound('special')
  }
  function tune(e){
    const n=anger
    const tough=e.type==='tank',fast=e.type==='runner',captain=e.type==='boss'
    const base=155+30*n+6*n*n
    e.hp=e.maxHp=Math.round(captain?12500+2600*n+410*n*n:
      base*(tough?1.92:fast?0.92:1)*(e.elite?5:1))
    e.damage=(captain?21:tough?18:fast?13:12)+Math.ceil(n*1.8)+(e.elite&&!captain?4:0)
    e.speed=(captain?86:tough?61:fast?133:85)*(.96+rand()*.08)*(1+Math.min(.62,n*.046))
  }
  function ring(type,a,r,elite=false){
    const e=spawn(type,elite,p.x+r*Math.cos(a),p.y+Math.min(220,r)*Math.sin(a))
    if((e.x-p.x)**2+(e.y-p.y)**2<104**2){
      e.x=p.x+(Math.cos(a)<0?-182:182)
      e.y=p.y+Math.sin(a)*108
    }
    return e
  }
  function captain(){
    const index=bossIndex++%stages.length,st=stages[index]
    const e=ring('boss',p.face>0?-.15:Math.PI+.15,Math.min(s.width*.36,246))
    e.model=st.bossModel
    e.name=s.bossName=st.bossName
    e.ultimate=st.ultimate
    e.finisher=index
    e.final=index===stages.length-1
    e.elite=!e.final
    e.r=e.final?36:30
    s.boss=e
    s.bossDefeated=false
    bossDue=false
    effect('ring',e.x,e.y,.6,'#ff475c',78)
    banner('{0}来袭！',1.8,e.name)
    sound('boss')
  }
  function group(opening){
    const w=s.wave
    const size=opening?12+Math.min(12,w):3+Math.min(6,Math.floor(w/2))
    const n=Math.min(size,Math.min(94,40+w*6)-s.enemies.length)
    const phase=serial++*2.4+rand()*.45
    for(let i=0;i<n;i++){
      const a=phase+i*tau/n
      const front=w>=3&&i<Math.min(4,Math.floor((w+1)/4))
      const kind=front?'runner':(serial+i)%(w>=6?5:8)===0?'tank':i%3?'normal':'runner'
      const e=ring(kind,a,front?169:207+rand()*101)
      if(front&&w>=4){
        e.chaser=true
        e.speed+=35
        e.hp=e.maxHp=Math.round(e.hp*2.1)
      }
      if(opening||front)effect('ring',e.x,e.y+8,.3,front?'#fb5f5e':'#fff596',21)
    }
    packAt=s.time+Math.max(.53,1.18-.075*anger)
  }
  function flank(){
    const w=s.wave,angle=(p.moving?Math.atan2(p.vy,p.vx):rand()*tau)+.6
    const count=w>=17?4:w>=11?3:w>=5?2:1
    for(let i=0;i<count&&s.enemies.length<98;i++){
      const e=ring('runner',angle+i*tau/count,166+12*i)
      e.rush=true
      e.hp=e.maxHp=Math.round(e.hp*1.45)
      const lead=i===0?0:.48
      warnCharge(e,Math.atan2(p.y+p.vy*lead-e.y,p.x+p.vx*lead-e.x))
    }
    chargeAt=s.time+Math.max(2.35,6.1-.34*anger)-(w>=7&&w%6===2?0.42:0)
  }
  function traps(){
    const w=s.wave,phase=(w-1)%6
    const heading=Math.atan2(p.vy,p.vx)
    const cross=w>=7&&phase===0,row=w>=10&&phase===3
    const count=cross?5:row?4:w>=7?3:2
    for(let i=0;i<count;i++){
      const ang=heading+(cross?(i-1)*Math.PI/2:i===2&&!row?Math.PI/2:0)
      const d=row?i*80:i?101:0
      const x=p.x+Math.cos(ang)*d,y=p.y+Math.sin(ang)*d
      // 第三轮开始，远处的圈依次落下，沿原方向直跑会撞上下一个落点。
      const delay=w>=13?i*.14:0
      const fx=effect('circle',x,y,Math.max(.77,1.02-.02*w)+delay,'#ff435d',40)
      zones.push({x,y,fx,damage:15+Math.ceil(w*1.35)})
    }
    markAt=s.time+Math.max(2.6,7-.36*anger)
  }
  function advance(){
    const w=Math.floor((s.time+eps)/seconds)+1
    const opening=w!==s.wave
    if(opening){
      s.wave=w
      describe()
    }
    s.waveLeft=Math.min(seconds,w*seconds-s.time)
    if(bossDue&&!s.boss&&!s.horde.active&&s.enemies.length<99)captain()
    if(opening||s.time>=packAt)group(opening)
    if(w>=2&&s.time>=chargeAt)flank()
    if(w>=4&&s.time>=markAt&&s.sceneTime>.8)traps()
    if(w>=2&&s.time>=eliteAt){
      const volley=w>=9&&w%6===3
      const n=volley?3:w>=6?2:1
      const phase=rand()*tau
      for(let i=0;i<n&&s.enemies.length<98;i++)ring(volley||i%2===0?'tank':'runner',phase+i*tau/n,211,true)
      eliteAt=s.time+Math.max(7,17-.9*anger)
    }
  }
  describe()
  return {advance,tune}
}
module.exports={createEndless,seconds}
