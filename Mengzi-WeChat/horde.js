'use strict'

// 两段尸潮共用一个出兵节奏。反扑从首领倒下的战斗帧开始，过门和暂停不重置。
const finalSeconds=20, revengeSeconds=10
const epsilon=1e-8, tau=Math.PI*2
function createHorde(s,spawn,effect,banner,sound) {
  const h=s.horde, p=s.player
  let next=0, serial=0, rank=0, lastTick=0

  function strengthen(e,level) {
    if(e.dead || e.type==='boss' || (e.fury||0)===level)return
    // 记录普通状态的属性。交叠时只切换倍率，撤销时保留已经受到的伤害比例。
    if(!e.fury){
      e.baseLife=e.maxHp
      e.baseDamage=e.damage
      e.baseSpeed=e.speed
    }
    const hpScale=[1,1.50,1.60,1.75][level]
    const attackScale=[1,1.28,1.32,1.44][level]
    const speedScale=[1,1.18,1.24,1.30][level]
    const max=Math.round(e.baseLife*hpScale)
    e.hp=Math.min(max, Math.max(1, Math.round(e.hp*max/e.maxHp)))
    e.maxHp=max
    e.damage=Math.round(e.baseDamage*attackScale)
    e.speed=e.baseSpeed*speedScale
    e.fury=level
    e.swarm=level>0
  }

  function burst(opening) {
    const enemies=s.enemies
    // 从视野四周轮流围攻，起点距角色至少一段冲刺距离。人数上限给原有追兵留空间。
    const cap=h.overlap?96:h.final?88:76
    const near=Math.min(200,s.height*.42)
    const wide=Math.min(317,Math.max(212,s.width*.35))
    let visible=0
    for(const e of enemies)if(!e.dead&&Math.abs(e.x-p.x)<s.width*.46&&Math.abs(e.y-p.y)<s.height*.46)visible++
    const initial=(h.final?21:16)+Math.floor(s.stage/2)
    const amount=opening?initial:(h.final?6:5)+(h.overlap?1:0)+(visible<16?4:0)
    const n=Math.max(0,Math.min(cap-enemies.length,amount))
    const angle=serial*2.4+s.stage*.47
    for(let i=0;i<n;i++){
      const a=angle+tau*i/n
      const k=1+((i+serial)%3-1)*.08
      const type=(i+serial)%10===7?'tank':(i+serial)%3===0?'runner':'normal'
      const e=spawn(type,false,p.x+Math.cos(a)*wide*k,p.y+Math.sin(a)*Math.max(162,near)*k)
      // 课桌可能把出生点推回主角脚边，改从另一侧的空道进入。
      if((e.x-p.x)**2+(e.y-p.y)**2<123**2){
        e.x=p.x+(Math.cos(a)>0?wide:-wide)
        e.y=p.y<0?20:-10
      }
      if(opening||i<2)effect('ring',e.x,e.y+8,.32,'#ff673e',20)
    }
    serial++
    next=s.time+(h.overlap?.49:h.final?.56:.70)
  }

  function advance() {
    const t=s.time
    const end=s.duration-t, tail=s.bossDownAt==null?0:s.bossDownAt+revengeSeconds-t
    const final=end<=finalSeconds+epsilon && end>epsilon ? Math.min(end,finalSeconds) : 0
    const revenge=tail>epsilon?Math.min(tail,revengeSeconds):0
    const startFinal=final>0&&!h.final, startRevenge=revenge>0&&!h.revenge
    const wasActive=h.active
    h.final=final
    h.revenge=revenge
    h.active=!!(final||revenge)
    h.overlap=!!(final&&revenge)
    if(!h.active&&!wasActive)return
    rank=h.overlap?3:final?2:revenge?1:0
    const opening=startFinal||startRevenge
    if(opening){
      sound('swarm')
      banner(h.overlap?'双重尸潮！杀出重围':startFinal?'最后 20 秒！撑住尸潮':'首领倒下！反扑 10 秒',1.65)
      s.shake=Math.max(s.shake,3)
    }
    if(h.active&&(opening||t+epsilon>=next))burst(opening)
    for(const e of s.enemies)strengthen(e,rank)
    const tick=Math.ceil((final||revenge)-epsilon)
    if(!opening&&tick>0&&tick<=5&&tick!==lastTick)sound('countdown')
    lastTick=tick
  }
  return {advance}
}
module.exports={createHorde,finalSeconds,revengeSeconds}
