'use strict'

const rooms = require('./rooms')
const assistSeconds = 30
const dist2 = (a,b) => (a.x-b.x)*(a.x-b.x)+(a.y-b.y)*(a.y-b.y)
const bound = (n,min,max) => Math.max(min, Math.min(max,n))
const attack = (name,icon,cd,pattern,damage,n,r,desc) =>
  ({name,icon,cd,pattern,damage,n,r,desc,type:'attack',color:'#ffe264'})
const heal = (name,cd,points,extra,desc) =>
  ({name,cd,points,extra,desc,icon:'heartLife',type:'heal',color:'#67ffc1'})
const slow = (name,icon,cd,pattern,n,r,ratio,seconds,desc) =>
  ({name,icon,cd,pattern,n,r,ratio,seconds,desc,type:'slow',color:'#6eeaff'})

// 角色图像在不同关卡会复用，按关卡和原名单分配绝技，救援顺序不影响身份。
const lineup = [
  [attack('飞花书页','plane',2.35,'fan',.45,3,244,'向附近 3 只丧尸发射书页'),
   heal('暖心便当',6,10,'snack','回复 10 点生命，危急时加倍'),
   slow('冰点方阵','star',4.5,'blast',6,102,.45,2.2,'冻结目标周围，减速 55%')],
  [attack('字母接龙','bolt',2.8,'chain',.54,4,118,'字母在 4 个敌人之间弹射'),
   slow('冰糖泡泡','ball',3.9,'runners',3,262,.34,1.9,'优先困住 3 名追兵，减速 66%'),
   heal('治愈旋律',6.8,12,'charge','回复 12 点生命，积气 5 点')],
  [slow('低温实验','magnet',5.2,'wave',8,162,.4,2.5,'减缓主角身边 8 个敌人 60%'),
   heal('活力豆浆',5.2,8,'dash','回复 8 点生命，冲刺冷却减 1 秒'),
   attack('电流编程','bolt',2.4,'line',.64,5,38,'电流沿直线穿过最多 5 名敌人')],
  [slow('彩墨泼洒','star',4.1,'fan',4,246,.5,2,'用颜料使最近 4 只丧尸减速 50%'),
   heal('青禾新芽',6.1,8,'percent','回复 8 点生命，额外回复生命上限的 4%'),
   attack('灌篮震波','ball',3.2,'blast',.63,5,83,'篮球落地炸开，震退周围 5 名敌人')],
  [attack('扫帚旋风','speed',2.95,'wave',.46,7,138,'扫开主角周围 7 名敌人'),
   heal('元气果汁',4.5,7,'juice','回复 7 点生命，连击达 20 时额外回复 5 点'),
   slow('慢拍旋舞','speaker',4.8,'chain',6,109,.52,2.8,'节拍依次传给 6 名敌人，减速 48%')],
  [attack('重点批注','plane',2.15,'elite',1.1,1,314,'集中攻击首领、精英或重装丧尸'),
   slow('冰晶弹珠','ball',3.3,'line',5,44,.35,1.75,'弹珠直线穿行，沿途敌人减速 65%'),
   heal('复苏绿叶',7.2,15,'shield','回复 15 点生命，短暂保护 0.6 秒')],
  [attack('回旋抽射','ball',2.55,'chain',.68,3,155,'足球在相距较远的 3 个目标间反弹'),
   slow('寒冬封路','star',5.6,'front',7,122,.36,2.4,'前方生成冰圈，圈内敌人减速 64%'),
   heal('守望相助',6.3,11,'clear','回复 11 点生命并清除身边的弹幕')],
  [slow('全场整队','speaker',5.8,'wave',10,215,.5,2.65,'号令周围 10 名敌人减速 50%'),
   heal('蜜桃补给',5.8,12,'peach','回复 12 点生命，半血以下再回 8 点'),
   attack('连环掌风','fist',2.05,'fan',.76,3,195,'连续击退靠近主角的 3 名敌人')]
]

function createTeam(s, hit, recover, effect, sound) {
  const p=s.player, members=s.allies
  // 以移动方向为准，英雄原地出拳转身时，队友不会在身边来回横穿。
  let heading=0, serial=0, nextCast=0, emergency=null, bigAidAt=0
  const offsets=[-.87,.87,0]
  function inside(o) {
    const b=s.bounds
    o.x=bound(o.x,b.left,b.right)
    o.y=bound(o.y,b.top,b.bottom)
    if(s.scene==='class')rooms.resolveDesk(o)
    return o
  }
  function join(t) {
    t.savedAt=s.time
    members.push({id:t.id,name:t.name,skill:t.skill,scene:s.scene,x:t.x,y:t.y,face:p.face,
      expiresAt:s.time+assistSeconds,remaining:assistSeconds,
      moving:false,cast:0,cooldown:.52+.19*members.length,casts:0,goal:{x:t.x,y:t.y}})
  }
  // 只用本关战斗时钟。过门保持期限，暂停、选卡与首领登场都不偷走助战时间。
  function expire(onLeave) {
    for(let i=members.length-1;i>=0;i--){
      const a=members[i]
      a.remaining=a.expiresAt-s.time
      if(a.remaining>1e-8)continue
      a.remaining=0
      members.splice(i,1)
      onLeave(a)
    }
  }
  // 走廊边沿、教室桌角等狭窄位置，把队形沿墙铺开，避免三人挤在同一点。
  function formation(i) {
    const a=members[i], g=a.goal, radius=i===2?88:61
    for(let j=0;j<13;j++){
      const offset=j===0?0:Math.ceil(j/2)*.52*(j%2?-1:1)
      const angle=heading+offsets[i]+offset
      g.x=p.x-Math.cos(angle)*radius
      g.y=p.y-Math.sin(angle)*radius
      inside(g)
      if(dist2(g,p)<39*39)continue
      let free=true
      for(let k=0;k<i;k++)if(dist2(g,members[k].goal)<38*38)free=false
      if(free)break
    }
    return g
  }
  function relocate() {
    if(s.entryLocked)heading=Math.atan2(p.y-s.entryLocked.y,p.x-s.entryLocked.x)
    for(let i=0;i<members.length;i++){
      const a=members[i],g=formation(i)
      a.x=g.x;a.y=g.y;a.scene=s.scene;a.moving=false;a.cast=0
    }
    emergency=null
  }
  function follow(a,i,dt) {
    const g=formation(i)
    const waypoint=s.scene==='class'?rooms.waypoint(a,g):g
    const dx=waypoint.x-a.x,dy=waypoint.y-a.y,d=Math.sqrt(dx*dx+dy*dy)
    a.moving=d>2
    if(!a.moving)return
    const speed=Math.min(420,185+Math.max(0,d-16)*2.35)
    const step=Math.min(1,speed*dt/d)
    a.x+=dx*step;a.y+=dy*step
    inside(a)
    if(Math.abs(dx)>2&&!a.cast)a.face=dx>0?1:-1
  }
  function ray(a,source,target) {
    const f=effect('ally',source.x,source.y-6,.38,a.skill.color)
    f.kind=a.skill.type;f.icon=a.skill.icon
    f.x2=target.x;f.y2=target.y-6
  }
  function aid(a) {
    if(p.hp<=0 || p.hp>=p.maxHp)return false
    const k=a.skill
    let points=k.points
    switch(k.extra){
      case 'snack': if(p.hp*5<p.maxHp)points*=2;break
      case 'charge': s.energy=Math.min(300,s.energy+5);break
      case 'dash': p.cd=Math.max(0,p.cd-1);break
      case 'percent': points+=Math.ceil(p.maxHp*.04);break
      case 'juice': if(s.combo>=20)points+=5;break
      case 'shield': p.inv=Math.max(.6,p.inv);break
      case 'clear': for(const b of s.shots)if(b.type==='orb'&&dist2(b,p)<136*136)b.dead=true;break
      case 'peach': if(p.hp*2<p.maxHp)points+=8;break
    }
    recover(a.name,points)
    ray(a,a,p)
    a.face=p.x>a.x?1:-1
    sound('heal')
    return true
  }
  function engage(a) {
    const k=a.skill, mode=k.pattern, shots=[]
    const center=mode==='front'?{x:p.x+85*Math.cos(heading),y:p.y+85*Math.sin(heading)}:p
    const range=mode==='line'||mode==='chain'||mode==='blast'?292:k.r
    const targets=[]
    for(const e of s.enemies)if(!e.dead && dist2(e,center)<=range*range)targets.push(e)
    if(!targets.length)return false
    function score(e) {
      const d=dist2(e,center)
      if(mode==='runners' && (e.rush||e.chaser||e.type==='runner'))return d-100000
      if(mode==='elite')return d-(e.type==='boss'?300000:e.elite?200000:e.type==='tank'?100000:0)
      return d
    }
    targets.sort((x,y)=>score(x)-score(y))
    const lead=targets[0]
    if(mode==='chain'){
      let last=lead
      shots.push(last)
      while(shots.length<k.n){
        let best=k.r*k.r, next=null
        for(const t of targets){
          const d=dist2(last,t)
          if(d<best && !shots.includes(t)){best=d;next=t}
        }
        if(!next)break
        shots.push(next);last=next
      }
    }else{
      const dx=lead.x-a.x,dy=lead.y-a.y,len=Math.sqrt(dx*dx+dy*dy)||1
      for(const t of targets){
        if(mode==='blast' && dist2(lead,t)>k.r*k.r)continue
        if(mode==='line' && ((t.x-a.x)*dx+(t.y-a.y)*dy<0||Math.abs((t.y-a.y)*dx-(t.x-a.x)*dy)>len*k.r))continue
        shots.push(t)
        if(shots.length===k.n)break
      }
    }
    if(mode==='wave'||mode==='blast'||mode==='front'){
      const o=mode==='blast'?lead:center
      effect('ring',o.x,o.y,.4,k.color,k.r)
    }
    a.face=lead.x>a.x?1:-1
    const action='ally'+(++serial)
    for(let i=0;i<shots.length;i++){
      const e=shots[i]
      ray(a,mode==='chain'&&i?shots[i-1]:a,e)
      if(k.type==='slow'){
        // 首领可被减速，但仍能完成冲锋和大招。重复命中只刷新持续时间。
        e.slowUntil=s.time+k.seconds
        e.slowFactor=e.type==='boss'?Math.max(.78,k.ratio):k.ratio
      }else{
        const power=(14+2*s.stage+s.level*.65)*k.damage
        hit(e,power,'ally',mode==='blast'||mode==='wave'||k.icon==='fist'?180:26,action)
      }
    }
    return true
  }
  function update(dt) {
    if(p.moving && (p.vx||p.vy)){
      const angle=Math.atan2(p.vy,p.vx)-heading
      heading+=bound(Math.atan2(Math.sin(angle),Math.cos(angle)),-5*dt,5*dt)
    }
    for(let i=0;i<members.length;i++){
      const a=members[i]
      a.cast=Math.max(0,a.cast-dt)
      a.cooldown=Math.max(0,a.cooldown-dt)
      follow(a,i,dt)
      if(a.cooldown || s.time<nextCast || s.superTime>.12 || p.hp<=0)continue
      if(a.skill.type==='heal'?aid(a):engage(a)){
        a.cast=.5;a.cooldown=a.skill.cd;a.casts++
        nextCast=s.time+.42
      }else a.cooldown=.22
    }
  }
  function newSupply() {
    // 从附近可步行的位置中选一处，避开校门、桌面、敌群和预警圈。
    const b=s.bounds
    let best=-Infinity,place=null
    const full=s.time>=bigAidAt, gap=full?146:191
    for(let i=0;i<12;i++){
      const angle=heading+i*Math.PI/6
      const pt={x:p.x+gap*Math.cos(angle),y:p.y+gap*Math.sin(angle)}
      if(pt.x<b.left+14 || pt.x>b.right-14 || pt.y<b.top+14 || pt.y>b.bottom-14)continue
      if(s.scene==='class'&&rooms.waypoint(p,pt)!==pt)continue
      if(s.exits.some(d=>dist2(pt,d)<75*75))continue
      let score=-i*.15
      for(const e of s.enemies)if(!e.dead)score-=Math.max(0,90-Math.sqrt(dist2(e,pt)))
      for(const f of s.fx)if(f.type==='circle'&&dist2(f,pt)<(f.r+20)**2)score-=200
      if(score>best){best=score;place=pt}
    }
    if(!place)place=inside({x:(b.left+b.right)/2,y:(b.top+b.bottom)/2})
    emergency={type:'heart',x:place.x,y:place.y,age:0,magnet:false,emergency:true,value:full?Math.max(30,Math.ceil(p.maxHp*.23)):6,full}
    if(s.drops.length>=240)s.drops.shift()
    s.drops.push(emergency)
    effect('ring',place.x,place.y,.56,'#72ffbf',34)
    return emergency
  }
  function guide() {
    s.lowHealth=p.hp>0 && p.hp*5<p.maxHp && (s.state==='playing'||s.state==='choice')
    s.healPoint=s.healTarget=null
    if(!s.lowHealth){
      if(emergency){
        const i=s.drops.indexOf(emergency)
        if(i>=0)s.drops.splice(i,1)
        emergency=null
      }
      return
    }
    let best=Infinity
    for(const d of s.drops){
      if(d.type!=='heart'||d.dead)continue
      const distance=dist2(d,p)
      if(distance<best){best=distance;s.healTarget=d}
    }
    const t=s.healTarget || (s.healTarget=newSupply())
    s.healPoint=s.scene==='class'?rooms.waypoint(p,t):t
  }
  function consume(d) {
    // 冷却从捡起大爱心开始。短时间再次遇险时，仍有可拾取的小爱心。
    if(d.emergency && d.full)bigAidAt=s.time+22
  }
  return {join,expire,update,relocate,guide,consume}
}
module.exports={lineup,createTeam,assistSeconds}
