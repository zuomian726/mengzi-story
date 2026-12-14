'use strict'
const {INK,CREAM,SUN,WHITE,clamp,timeText,sceneNames,tau}=require('./draw')
const {makeInterior}=require('./interior')
const {emblem}=require('./menu')
const {skills,objective,stages}=require('./sim')
const {assistSeconds}=require('./team')
const {finalSeconds,revengeSeconds}=require('./horde')
const direction={north:0,south:Math.PI,west:-Math.PI/2,east:Math.PI/2}
const sizeOf={normal:41,normal2:41,tank:54,boss:89,runner:38}
const angle=(x,y)=>Math.atan2(y,x)
function makeField(a,d){
  const c=a.ctx
  const {rect,frame,oval,ring,txt,icon,panel,area,hot,btn,shadow,bar,veil,line,numbers}=d
  const sprite=a.sprites.draw
  const measure=d.width
  const cache=[]
  function map(scene){
    if(scene==='yard')return a.campus
    if(a[scene])return a[scene]
    let entry=cache.find(k=>k.id===scene)
    if(!entry){
      entry={id:scene,canvas:makeInterior(a.makeCanvas,scene)}
      cache.push(entry)
      if(cache.length>2)cache.shift()
    }
    return entry.canvas
  }
  function drawExit(door,best,s){
    const {x,y,dir,to}=door,theta=direction[dir],t=s.time
    const pulse=Math.sin(t*5)
    const col=best?SUN:'#8efff5'
    c.save();c.translate(x,y+7)
    oval(0,0,77,24,'rgba(35,30,50,.30)')
    oval(0,0,73,21,best?'rgba(255,194,37,.56)':'rgba(72,221,247,.33)')
    c.save();c.scale(1,.31);ring(0,0,35,col,3);ring(0,0,29+pulse*4,col,1.5);c.restore()
    for(let j=0;j<6;j++){
      const i=(t*1.25+j*.167)%1
      c.globalAlpha=(1-i)*.98
      rect(Math.sin(11*j+1)*30,-6-i*31,3,6,col)
    }
    c.globalAlpha=1
    const h=dir==='south'?28:dir==='north'?-31:-34
    const label=sceneNames[to],wid=Math.min(130,measure(label,12.5)+32)
    frame(-wid/2,h-11,wid,22,INK,2)
    if(best)frame(-wid/2+2,h-9,wid-4,18,'#9a311a',1.5)
    icon('arrow',-wid/2+12,h,12,theta)
    txt(label,8,h+.5,12.5,best?SUN:WHITE,0,'center',wid-30)
    if(dir!=='south')icon('arrow',0,-6+pulse*2,16,theta)
    else icon('arrow',0,2+pulse*2,16,theta)
    c.restore()
  }
  function rescue(t,tm){
    const phase=(tm*1.3)%1
    const x=t.x,y=t.y
    oval(x,y+15,78,28,'rgba(255,226,60,.4)')
    c.save();c.translate(x,y+15);c.scale(1,.41)
    ring(0,0,40,'#fff064',3)
    c.globalAlpha=1-phase;ring(0,0,39+phase*15,WHITE,2)
    c.restore()
    for(let j=0;j<5;j++){
      const k=(tm*1.3+j*.19)%1
      c.globalAlpha=(1-k)*.9
      icon('shine',x+Math.sin(j*7+2)*30,y+10-k*53,4+j)
    }
    c.globalAlpha=1
    shadow(x,y+18,36)
    sprite(c,t.id,x,y+18,t.id[0]==='s'?40:50,1,tm*9,0)
  }
  // 计时条在右上方，给微信胶囊和「选技能」按钮让位。路线和爱心引导共用这块边界。
  function upperRight(s){
    const rx=a.W-a.R-12,right=rx-a.capsule,compact=(right-a.W/2)<244
    const bx=compact?rx:right,by=a.T+(compact?47:10)
    const upgrade=s.pending>0&&!s.superTime&&!a.introFx
    const top=by+(upgrade?84:40)
    return {bx,by,upgrade,top,left:rx-s.allies.length*53,bottom:top+24}
  }
  function timerFloor(s,x){
    if(!s.allies.length)return 0
    const ui=upperRight(s)
    return x>=ui.left?ui.bottom:0
  }
  function assistTimers(s,ui){
    for(let i=0;i<s.allies.length;i++){
      const o=s.allies[i],x=ui.left+i*53,y=ui.top
      const seconds=Math.max(1,Math.ceil(o.remaining-1e-8)),urgent=seconds<=5
      const accent=urgent?'#ffe563':o.skill.color
      frame(x,y,51,24,INK,2)
      frame(x+1.5,y+1.5,48,21,urgent?'#b7352d':'#323457',1.5)
      icon(o.skill.icon,x+10.5,y+10.2,14)
      txt(seconds+a.tr('秒'),x+33,y+10.5,11.8,urgent?accent:WHITE,0,'center',30)
      rect(x+4,y+19,43,2.5,'#191638')
      rect(x+4,y+19,Math.max(1,43*o.remaining/assistSeconds),2.5,accent)
    }
  }
  function visibleTag(x,y,s){
    // 已显示姓名牌时只画路线，不再叠一张同名的屏边提示。
    const nearTop=y<tagThreshold(s)
    const lineY=y+(nearTop?46:-54)
    const right=a.W-a.R, bottom=a.H-a.B
    return x>a.L+54&&x<right-54&&y>a.T+38&&y<bottom-20&&
      lineY>a.T+tagFloor(s)&&lineY<bottom-70&&lineY>timerFloor(s,x+52)+18&&
      !(lineY>bottom-183&&x>right-195)&&!(lineY>bottom-130&&x<a.L+130)
  }
  function tagFloor(s){return s.boss?120:s.horde.revenge>0?91:64}
  function tagThreshold(s){return a.T+tagFloor(s)+(s.boss?43:55)}
  function labelPerson(t,tm,below){
    const lx=t.x,ly=t.y+(below?46:-54)+Math.sin(tm*5)*2
    const width=Math.min(108,measure(t.name,12.5)+32)
    frame(lx-width/2,ly-11,width,22,INK,2)
    frame(lx-width/2+2,ly-9,width-4,18,SUN,1.6)
    frame(lx-width/2+4,ly-8,16,16,'#e53c37',1.5)
    txt('!',lx-width/2+12,ly+.3,15,WHITE)
    txt(t.name,lx+9,ly+1,12.5,INK,0,'center',width-30)
    const side=below?-1:1
    rect(lx-5,ly+11*side,10,3*side,INK);rect(lx-3,ly+14*side,6,3*side,INK);rect(lx-2,ly+11*side,4,2*side,SUN)
  }
  function gem(o,tm){
    const y=o.y+1.7*Math.sin(tm*5+o.x),x=o.x
    if(o.type==='xp'){
      const type=o.value===1?'gem':o.value===3?'amber':'ruby'
      oval(x,o.y+7,10,4,'rgba(36,24,53,.32)')
      icon(type,x,y,o.value===1?14:17)
      if((tm*2+o.x)%3>2.6)icon('shine',x+5,y-5,7)
    }else{
      oval(x,y,28,28,'rgba(255,249,156,.52)')
      ring(x,y,13,WHITE,1.8);icon(o.type==='heart'?'heartLife':'magnet',x,y,19)
    }
  }
  // 伙伴的脚环和图标与助战技能同色，移动时小跑，施法时跃起向前探身。
  function partner(o,tm){
    const {x,skill,face}=o,h=o.id[0]==='s'?37:44,y=o.y+h*.41
    const ph=tm*(o.moving?14:4)+o.id.charCodeAt(o.id.length-1)
    const lift=o.cast>0?Math.sin(clamp(o.cast/.5,0,1)*Math.PI):0
    const rise=lift*7+(o.moving?Math.abs(Math.sin(ph))*3:0)
    shadow(x,y,34)
    c.save();c.translate(x,y);c.scale(1,.37)
    ring(0,0,18,INK,5);ring(0,0,18,skill.color,3)
    c.restore()
    c.save()
    c.translate(x+face*lift*3,y-rise)
    c.rotate(face*lift*.16+(o.moving?.065*Math.sin(ph):0))
    sprite(c,o.id,0,0,h,face,ph,lift*.18)
    c.restore()
    const bx=x-14*face,by=y-h+3-rise
    oval(bx,by,17,17,INK);ring(bx,by,7.4,skill.color,1.5)
    icon(skill.icon,bx,by,11.5+lift*2)
    if(lift>0)icon('shine',x+face*18,y-rise-h*.7,6+lift*9)
  }
  function castLabel(o,s,ox,oy){
    const {x,skill}=o
    const y=o.y-45-(.5-o.cast)*14,sx=x+ox,sy=y+oy
    // 技能名只短暂显示一条，避开主角、首领和上下操作区。
    const width=clamp(measure(skill.name,11.5)+28,68,110)
    if(sy<a.T+125||sy>a.H-a.B-95||sx<a.L+width/2+6||sx>a.W-a.R-width/2-6)return false
    if(sy<timerFloor(s,sx+width/2+2)+12||sy>a.H-a.B-207&&sx>a.W-a.R-150)return false
    if(Math.abs(x-s.player.x)<50&&Math.abs(y-s.player.y)<37)return false
    if(s.boss&&Math.abs(x-s.boss.x)<89&&Math.abs(y-s.boss.y)<92)return false
    c.save();c.globalAlpha=clamp(o.cast*8,0,1)
    frame(x-width/2,y-10,width,20,INK,2)
    rect(x-width/2+5,y+8,width-10,2,skill.color)
    icon(skill.icon,x-width/2+11,y,14)
    txt(skill.name,x+8,y+.5,11.5,WHITE,0,'center',width-24)
    c.restore()
    return true
  }
  function foe(e,tm){
    const id=e.model||e.type
    const giant=e.type==='boss'
    const height=giant?(e.final?134:105):sizeOf[id]*(e.elite?1.23:e.chaser||e.rush?1.12:1)
    const x=e.x,y=e.y+height*.43
    const phase=tm*(e.type==='runner'?13:8)+e.id*1.7
    shadow(x,y,height*.95)
    if(giant){
      const pulse=2*Math.sin(tm*8)
      c.save(); c.translate(x,y-3); c.scale(1,.36)
      ring(0,0,height*.49+pulse,INK,6)
      ring(0,0,height*.49+pulse,e.cast?'#ffed72':'#ff385d',3.5)
      c.restore()
      if(e.cast>0){
        for(let k=0;k<6;k++)icon('shine',x+Math.sin(k*1.047+tm*5)*height*.5,e.y+Math.cos(k*1.047+tm*5)*height*.5,12)
      }
    }
    if(e.elite&&!giant)oval(x,y,height*.97,height*.3,'rgba(239,47,123,.42)')
    if(e.chaser){
      c.save();c.translate(x,y);c.scale(1,.42)
      ring(0,0,23,INK,6);ring(0,0,23,'#ff375b',3.5)
      c.restore()
    }
    if(e.rush){
      const r=24+Math.sin(tm*16)*1.5
      oval(x,e.y,r*2,r*2,'rgba(255,80,40,.23)')
      ring(x,e.y,r,'#ff3a44',4);ring(x,e.y,r-2,'#fff8b4',2)
    }
    if(e.charge){
      c.globalAlpha=.37
      sprite(c,id,x-Math.cos(e.angle)*18,y-Math.sin(e.angle)*18,height,e.face,phase,.5)
      c.globalAlpha=1
    }
    sprite(c,id,x,y,height*(e.flash>0?1.12:1),e.face,phase,e.flash*2.3,0,0,e.flash>0?'ouch':null)
    // 尸潮怪肩后的像素火苗不占用血条和重砸提示的位置。
    if(e.swarm&&!giant){
      const fx=Math.round(x-e.face*height*.28),fy=Math.round(y-height*.61)
      const flicker=(Math.floor(tm*6)+e.id)%3
      rect(fx-4,fy-6,8,9,'#7d2142')
      rect(fx-2,fy-10-flicker,4,12+flicker,'#ff3a2e')
      rect(fx-3,fy-4,6,6,'#ff7f21')
      rect(fx-1,fy-5+flicker,3,7-flicker,'#ffef65')
    }
    if(e.slowUntil>tm){
      // 冰晶和双下箭头位于脚边，头顶留给血条和攻击预警。
      const sx=x+height*.31,sy=y-6
      oval(x,y-1,height*.76,8,'rgba(63,218,255,.44)')
      oval(sx,sy,16,16,'#203969')
      for(let j=-3;j<=1;j+=4){
        line(sx-4,sy+j,sx,sy+j+3,2,'#88ffff')
        line(sx+4,sy+j,sx,sy+j+3,2,'#88ffff')
      }
      icon('shine',x-height*.25,y-5,8+Math.sin(tm*8)*2)
    }
    if(giant){
      const ly=y-height-9
      bar(x-35,ly,70,9,e.hp/e.maxHp,'#ff3353','#a21c49','#ffb496')
      icon('star',x,ly-7,17)
      if(e.warn)txt('!',x+19,ly-8,22,SUN,4)
      return
    }
    if(e.elite||e.chaser||e.rush||e.hp<e.maxHp)bar(x-16,y-height-7,32,7,e.hp/e.maxHp,'#fc4d52','#be2e41','#ffb481')
    if(e.elite)icon('star',x,y-height-14,14)
    if(e.warn>0)txt('!',x,y-height-16,22,'#ffeb50',4)
  }
  function hero(p,tm){
    const x=p.x,y=p.y+21,h=51
    const ph=p.moving?tm*17:0
    const stage=p.attack>0?p.stage:0
    const prog=stage?clamp(1-p.attack/[1,.16,.2,.28][stage],0,1):0
    const facing=stage?(Math.cos(p.aim)>0?1:-1):p.face
    shadow(x,y,44)
    c.save();c.translate(x,y);c.scale(1,.39);ring(0,0,23,'rgba(50,22,56,.6)',4);ring(0,0,23,SUN,2.4);c.restore()
    if(p.dash>0){
      for(let i=4;i>0;i--){
        c.globalAlpha=(5-i)*.14
        sprite(c,'hero',x-p.vx*i*.02,y-p.vy*i*.02,h,p.face,ph,.6)
      }
      c.globalAlpha=1
    }
    if(p.inv>0){
      ring(x,p.y,29,'rgba(95,248,255,.63)',1.5)
      ring(x,p.y,31,'rgba(255,255,212,.4)',1)
    }
    sprite(c,'hero',x,y+(p.moving?0:Math.sin(tm*4)),h,facing,ph,p.hurt>0?p.hurt*2.2:0,stage,prog)
    const shift=p.y-41+Math.sin(tm*5)*1.8
    rect(x-7,shift-1,14,6,INK);rect(x-5,shift+5,10,3,INK);rect(x-2,shift+8,4,2,INK)
    rect(x-5,shift+1,10,3,SUN);rect(x-3,shift+4,6,2,SUN);rect(x-1,shift+6,2,1,SUN)
  }
  function projectile(q){
    const {x,y,type}=q
    if(type==='orb'){
      oval(x,y,22,22,'rgba(201,4,139,.38)');icon('orb',x,y,16)
      return
    }
    if(type==='star'){
      oval(x,y,27,27,'rgba(255,221,58,.37)')
      icon('star',x,y,q.r*1.9,q.angle)
      return
    }
    const len=Math.sqrt(q.vx*q.vx+q.vy*q.vy)||1,nx=q.vx/len,ny=q.vy/len
    line(x,y,x-nx*23,y-ny*23,5,'rgba(255,234,108,.39)')
    line(x,y,x-nx*16,y-ny*16,2,'rgba(255,255,240,.95)')
    if(type==='ball')icon('ball',x,y,19,q.angle)
    else icon('plane',x,y,23,q.angle+.54)
  }
  function assistFx(f,z,col){
    const dx=f.x2-f.x,dy=f.y2-f.y,heal=f.kind==='heal',slow=f.kind==='slow'
    const k=Math.min(1,z/.66),arc=heal?18:slow?8:0
    const x=f.x+dx*k,y=f.y+dy*k-arc*4*k*(1-k)
    for(let i=1;i<=3;i++){
      const u=Math.max(0,k-i*.085)
      const px=f.x+dx*u,py=f.y+dy*u-arc*4*u*(1-u)
      line(px,py,x,y,8-i*2,col)
      if(i===3)line(px,py,x,y,1.5,WHITE)
    }
    if(k<1){
      oval(x,y,20,20,'rgba(255,255,255,.5)')
      icon(f.icon,x,y,18,f.icon==='plane'?angle(dx,dy)+.54:0)
    }else{
      const r=7+(z-.66)*47
      ring(x,y,r,col,2.5)
      for(let i=0;i<4;i++){
        const bx=x+Math.cos(i*tau/4+.5)*r,by=y+Math.sin(i*tau/4+.5)*r
        if(heal){
          rect(bx-4,by-1.5,8,3,col);rect(bx-1.5,by-4,3,8,col)
        }else icon('shine',bx,by,slow?11:8)
      }
    }
  }
  function effect(f,layer){
    const z=clamp(f.t/f.life,0,1),x=f.x,y=f.y,type=f.type,col=f.color||WHITE
    const ground=type==='warn'||type==='circle'||type==='ring'
    if(ground!==layer)return
    c.save()
    c.globalAlpha=Math.min(1,(1-z)*2)
    if(type==='ally'){
      assistFx(f,z,col)
    }else if(type==='spark'){
      rect(x-f.r,y-f.r,f.r*2,f.r*2,col)
    }else if(type==='ring'){
      const r=f.r*(1-(1-z)*(1-z))
      c.globalAlpha=(1-z)*.45
      ring(x,y,r,col,10);c.globalAlpha=1-z;ring(x,y,r,col,3)
      ring(x,y,r*.93,WHITE,1.5)
    }else if(type==='text'){
      if(f.text.length<5||f.text[0]==='-')txt(f.text,x,y-Math.sin(z*3)*7,12+(1-z)*3,col,2.6)
      else txt(f.text,x,y-10,16,col,3,'center',155)
    }else if(type==='warn'){
      c.globalAlpha=.34+z*.38;line(x,y,f.x2,f.y2,21,'#f80031');line(x,y,f.x2,f.y2,2.5,'#fff18c')
      c.translate(x,y);c.rotate(angle(f.x2-x,f.y2-y))
      const len=Math.sqrt((f.x2-x)**2+(f.y2-y)**2)
      for(let i=20+z*36%36;i<len-6;i+=36){
        line(i-6,-6,i,0,3,WHITE);line(i-6,6,i,0,3,WHITE)
      }
    }else if(type==='circle'){
      c.globalAlpha=.27+z*.35;oval(x,y,f.r*2,f.r*2,'#fa2347');ring(x,y,f.r,WHITE,3);ring(x,y,z*f.r,'#ffdb4f',4)
      if(f.finisher){
        c.globalAlpha=.88;ring(x,y,f.r-4,'#9d1436',3);ring(x,y,f.r-9,'#ffdf62',2)
        txt('!',x,y,26,WHITE,4)
      }
      if(f.slam){
        c.globalAlpha=1
        txt('重砸！',x,y-f.r-10,14,'#ffe781',3)
      }
      if(f.mark){
        c.globalAlpha=.94
        for(let i=0;i<4;i++){
          const theta=i*Math.PI/2,dx=Math.cos(theta),dy=Math.sin(theta)
          line(x+dx*(f.r-10),y+dy*(f.r-10),x+dx*(f.r+5),y+dy*(f.r+5),4,WHITE)
        }
        txt(a.tr('点名 ×{0}',f.mark),x,y-f.r-10,13,SUN,3)
      }
    }else if(type==='bolt'){
      const nx=(f.x2-x)/6,ny=(f.y2-y)/6
      c.beginPath();c.moveTo(x,y)
      for(let i=1;i<6;i++)c.lineTo(x+i*nx+Math.sin(i*3.3)*8,y+i*ny+(i%2?6:-5))
      c.lineTo(f.x2,f.y2)
      for(const style of [[7,'rgba(50,67,247,.68)'],[4,'#58eaff'],[2,WHITE]]){
        c.lineWidth=style[0];c.strokeStyle=style[1];c.stroke()
      }
    }else if(type==='ko'){
      const m=f.model||'normal',h=sizeOf[m]||40
      c.translate(x+z*46*f.side,y-z*16-32*Math.sin(z*3))
      c.rotate(f.side*z*z*2.8)
      sprite(c,m,0,h*.41,h*(1.29-z*.56),-f.side,z*8,Math.max(0,.2-3*z),0,0,'ouch')
    }else if(type==='slash'){
      c.translate(x,y);c.rotate(f.angle||0)
      if(f.stage===3)c.scale(1,.69)
      const r=Math.max(15,f.r||50)*(.63+.37*z)
      const span=f.stage===3?tau:f.stage===2?3.6:1.86
      const rot=f.stage===3?0:(z-.48)*1.26
      for(let i=0;i<3;i++){
        c.beginPath()
        c.strokeStyle=[f.stage===3?'#ee4148':'#ee7325',SUN,WHITE][i]
        c.lineWidth=[12,8,4][i]*(1-z*.6)
        c.arc(0,0,r-i*1.75,-span*.5+rot+i*.06,span*.5+rot-i*.06)
        c.stroke()
      }
      for(let i=0;i<7;i++){
        const th=(i/6-.5)*span+rot,l=r*(1.1+z*.21)
        line(Math.cos(th)*l,Math.sin(th)*l,Math.cos(th)*(l-8),Math.sin(th)*(l-8),2,WHITE)
      }
    }else if(type==='impact'){
      c.translate(x,y);c.rotate(x+y)
      const r=(f.r||17)*(.7+z*.45)
      for(let k=0;k<3;k++){
        c.fillStyle=['#ff6722',SUN,WHITE][k]
        c.beginPath()
        for(let i=0;i<20;i++){
          const rad=(i%2?.32:i%4===0?1.2:.82)*r*(1-.21*k)
          c.lineTo(Math.cos(i*tau/20)*rad,Math.sin(i*tau/20)*rad)
        }
        c.closePath();c.fill()
      }
    }
    c.restore()
  }
  function pulseBorder(s){
    const {W,H}=a
    const pulse=.5-.5*Math.cos(s.time*2.8)
    c.save()
    for(let i=0;i<7;i++){
      const d=i*4
      c.globalAlpha=(.19+.22*pulse)*(1-i/7)**2
      rect(d,d,W-2*d,4,'#ef1749');rect(d,H-d-4,W-2*d,4,'#ef1749')
      rect(d,d+4,4,H-2*d-8,'#ef1749');rect(W-d-4,d+4,4,H-2*d-8,'#ef1749')
    }
    c.restore()
  }
  const mint='#54ffb4'
  function healArrow(x,y,theta,size){
    c.save()
    c.translate(x,y);c.rotate(theta);c.scale(size,size)
    for(const [w,col] of [[9,INK],[5,mint]]){
      line(-5,-8,4,0,w,col);line(-5,8,4,0,w,col)
    }
    c.restore()
  }
  function detour(s){
    return s.healPoint&&(Math.abs(s.healPoint.x-s.healTarget.x)>1||Math.abs(s.healPoint.y-s.healTarget.y)>1)
  }
  function healing(s,ox,oy){
    const goal=s.healTarget,point=s.healPoint||goal
    const px=s.player.x+ox,py=s.player.y+oy,x=goal.x+ox,y=goal.y+oy
    const dx=point.x-s.player.x,dy=point.y-s.player.y,theta=angle(dx,dy)
    const dist=Math.sqrt(dx*dx+dy*dy),nx=Math.cos(theta),ny=Math.sin(theta)
    const right=a.W-a.R,bottom=a.H-a.B,wave=Math.sin(s.time*4)
    const clear=(x,y)=>x>a.L+26&&x<right-26&&y>a.T+104&&y<bottom-77&&y>timerFloor(s,x+36)+24&&
      !(x>right-185&&y>bottom-217)&&!(x<a.L+139&&y>bottom-138)&&
      !(s.pending&&y<a.T+145&&x>right-154)&&!(a.thanksTime>0&&y>bottom-155) &&
      !(s.boss&&Math.abs(x-a.W/2)<120&&y<a.T+133)
    const nearBoss=s.boss&&Math.abs(x-s.boss.x-ox)<55&&Math.abs(y-s.boss.y-oy)<77
    const visible=clear(x,y)&&!nearBoss
    if(visible){
      // 实际爱心用粉底与绿色光环突出，即使周围有拾取物也容易看见。
      const r=19+wave*2
      ring(x,y,r,INK,5);ring(x,y,r,mint,3)
      oval(x,y,29,29,'#ffb3cf');icon('heartLife',x,y,23)
      if(clear(x,y-31)){
        const n=Math.min(goal.value,Math.ceil(s.player.maxHp-s.player.hp))
        frame(x-35,y-42,70,19,INK,2)
        txt(a.tr('回血')+' +'+n,x,y-32,12.5,mint,0,'center',63)
      }
    }
    if(dist<16)return
    // 只沿下一个可走的路点铺设绿色箭头，爱心本身始终标在实际掉落处。
    const cap=Math.min(dist-(visible&&!detour(s)?26:5),135)
    for(let i=0;i<4;i++){
      const step=42+i*23+wave*3
      const ax=px+step*nx,ay=py+step*ny
      if(step<cap&&clear(ax,ay))healArrow(ax,ay,theta,.7)
    }
    if(visible&&!detour(s)&&clear(x,y-31))return
    // 爱心在屏外或藏在按键下时，把指示牌留在战斗安全区内。
    const mx=clamp(px+nx*Math.min(dist,185),a.L+67,right-67)
    const my=clamp(py+ny*Math.min(dist,143),Math.max(a.T+149,timerFloor(s,mx+60)+37),bottom-(a.thanksTime>0?167:104))
    let cx=mx
    if(my>bottom-217)cx=Math.min(cx,right-195)
    if(my>bottom-153)cx=Math.max(cx,a.L+151)
    if(s.boss&&Math.abs(cx-(s.boss.x+ox))<93&&Math.abs(my-(s.boss.y+oy))<86){
      cx=clamp(s.boss.x+ox+(cx<a.W/2?98:-98),a.L+90,right-(my>bottom-217?195:75))
    }
    frame(cx-38,my-12,76,24,INK,3)
    frame(cx-36,my-10,72,20,'#126352',2)
    icon('heartLife',cx-25,my,17)
    txt(detour(s)?'绕桌回血':'拾取爱心',cx+9,my+.5,11.5,WHITE,0,'center',49)
    const fx=cx+nx*48,fy=my+ny*24
    oval(fx,fy,22,22,INK);healArrow(fx,fy,theta,.9)
  }
  function guidance(s,ox,oy,q){
    if(s.lowHealth&&s.healTarget){healing(s,ox,oy);return}
    const dest=q.waypoint
    if(!dest)return
    const px=s.player.x+ox,py=s.player.y+oy,x=dest.x+ox,y=dest.y+oy
    const theta=angle(x-px,y-py),dx=Math.cos(theta),dy=Math.sin(theta)
    const dist=Math.sqrt((x-px)*(x-px)+(y-py)*(y-py))
    const boss=q.kind==='boss'
    const isPerson=dest===q.person
    // 箭头指向当前可走的下一段。首领就在屏内时不画冲向敌人的路线。
    const nameVisible=isPerson&&visibleTag(x,y,s)
    if(!boss&&dist>74){
      for(let i=0;i<5;i++){
        const step=45+(s.time*36+i*19)%95
        if(step>dist-(nameVisible?72:22))continue
        const sx=px+step*dx,sy=py+step*dy
        c.globalAlpha=Math.max(.36,1-(step-45)/135)
        oval(sx,sy,16,16,'#36233a')
        icon('arrow',sx,sy,13,theta+Math.PI/2)
      }
      c.globalAlpha=1
    }
    const right=a.W-a.R,bottom=a.H-a.B
    const behind=y<timerFloor(s,x+55)+42||(x>right-184&&y>bottom-189)||(x<a.L+124&&y>bottom-122)||
      (y>bottom-69&&Math.abs(x-a.W/2)<170)
    if(nameVisible)return
    if(!isPerson&&!behind&&x>a.L+48&&x<right-48&&y>a.T+(s.boss?108:90)&&y<bottom-45)return
    const tx=(dx>0?right-68-px:a.L+68-px)/(dx||.0001),ty=(dy>0?bottom-96-py:a.T+113-py)/(dy||.0001)
    const step=Math.min(tx>0?tx:Infinity,ty>0?ty:Infinity,dist)
    let sx=clamp(px+dx*step,a.L+69,right-69)
    const head=s.endless&&s.boss&&s.boss.cast?148:112
    const sy=clamp(py+dy*step,Math.max(a.T+head,timerFloor(s,sx+67)+35),bottom-94)
    if(sy>bottom-200)sx=Math.min(sx,right-198)
    if(sy>bottom-146)sx=Math.max(sx,a.L+166)
    if(sy<a.T+144&&sx<a.L+138)sx=a.L+148
    if(sy<a.T+155&&s.pending&&sx>right-143)sx=right-154
    const text=boss?s.bossName:dest.to?sceneNames[dest.to]:isPerson?dest.name:q.dest===s.entryLocked?'离开门口':'绕过课桌'
    const width=Math.min(96,16+measure(text,12.5))
    frame(sx-width/2,sy-12,width,24,INK,2)
    frame(sx-width/2+2,sy-10,width-4,20,boss?'#b61d41':'#a64817',1.5)
    txt(text,sx,sy+1,12.5,WHITE,0,'center',width-12)
    const fx=sx+dx*(width*.5+10),fy=sy+dy*22
    oval(fx,fy,22,22,INK);icon('arrow',fx,fy,16,theta+Math.PI/2)
  }
  function mission(q,tx,y,w){
    const s=a.sim
    const danger=q.kind==='boss'
    const accent=danger?'#ff7359':q.person?SUN:'#75f8c9'
    const badge=danger?'#a42b4a':q.person?'#984120':'#146454'
    const left=tx-w/2,loc=sceneNames[s.scene],side=clamp(measure(loc,11.8)+12,62,82)
    frame(left,y-25,w,50,INK,3)
    frame(left+2,y-23,w-4,46,'#3b3a62',2)
    frame(left+4,y-21,w-8,42,'#24213f',2)
    frame(left+4,y-21,side,42,badge,2)
    if(q.person){
      sprite(c,q.person.id,left+4+side*.5,y+4,24,1,0,0)
    }else icon(danger?'skull':'heartLife',left+4+side*.5,y-8,20)
    txt(loc,left+4+side/2,y+12.5,11.8,WHITE,0,'center',side-6)
    const cx=tx+side/2
    txt(q.title,cx,y-8.3,15.3,accent,0,'center',w-side-20)
    txt(q.detail,cx,y+10,12.6,WHITE,0,'center',w-side-18)
  }
  function scene(){
    const {sim:s,W,H}=a,p=s.player
    const t=s.time,open=s.scene==='yard'
    const world=map(s.scene),w=open?1920:1400,h=open?1280:900
    const top=open?-380:-450
    const camX=clamp(p.x,(W-w)/2,(w-W)/2)
    // 从上门进走廊时，让出任务栏的高度，避免新场景的老师站在任务栏后面。
    const local=s.teachers[0]
    const lookDown=local?clamp(local.y-(p.y-16)-(H/2-a.B-85),0,80):0
    const camY=clamp(p.y-16+lookDown,top+H/2,top+h-H/2)
    const shake=Math.min(6,s.shake+(a.punch||0)*20)
    const ox=Math.round(W/2-camX+Math.sin(t*126+1)*shake)
    const oy=Math.round(H/2-camY+Math.cos(t*119)*shake)
    const seen=(o,r)=>o.x+ox>-r&&o.x+ox<W+r&&o.y+oy>-r&&o.y+oy<H+r
    c.save();c.translate(ox,oy)
    rect(-ox,-oy,W,H,INK)
    c.drawImage(world,-w/2,top,w,h)
    rect(-ox,-oy,W,H,'rgba(30,24,55,.075)')
    for(const door of s.exits)if(seen(door,60))drawExit(door,door===s.route,s)
    if(s.lowHealth&&s.healTarget){
      const target=s.healTarget,phase=t%1
      c.globalAlpha=.66*(1-phase)
      ring(target.x,target.y,24+phase*14,mint,4)
      c.globalAlpha=1
    }
    for(const f of s.fx)effect(f,true)
    if(s.pulse>0||s.time<2.8){
      const radius=s.pickupRadius+(s.pulse?32:0)
      c.globalAlpha=s.pulse ? .52 : .36
      ring(p.x,p.y,radius,'#36d7ff',3);ring(p.x,p.y,radius-1,WHITE,1)
      c.globalAlpha=1
    }
    for(const o of s.drops)if(seen(o,23))gem(o,t)
    const actors=[]
    for(const enemy of s.enemies)if(seen(enemy,72))actors.push(enemy)
    actors.sort((e,f)=>e.y-f.y)
    for(const e of actors)foe(e,t)
    const allies=s.allies||[]
    for(const o of allies)if(o.scene===s.scene&&seen(o,60))partner(o,t)
    // 让救援角色始终露在围拢的敌群前面。
    for(const tr of s.teachers)if(seen(tr,80))rescue(tr,t)
    hero(p,t)
    for(const q of s.shots)if(seen(q,30))projectile(q)
    for(const f of s.fx)if(seen(f,80)||f.type==='bolt'||f.type==='ally')effect(f,false)
    if(!s.lowHealth&&!s.superTime)for(const o of allies){
      if(o.cast>0&&o.scene===s.scene&&castLabel(o,s,ox,oy))break
    }
    for(const tr of s.teachers)if(visibleTag(tr.x+ox,tr.y+oy,s))labelPerson(tr,t,tr.y+oy<tagThreshold(s))
    c.restore()
    if(s.lowHealth&&a.page==='battle')pulseBorder(s)
    if(p.hurt>.15){
      c.globalAlpha=(p.hurt-.15)*2.4
      rect(0,0,W,7,'#ff3356');rect(0,H-7,W,7,'#ff3356');rect(0,0,7,H,'#ff3356');rect(W-7,0,7,H,'#ff3356');c.globalAlpha=1
    }
    if(a.ultimateFx>0){
      const f=a.ultimateFx/.58
      c.save();c.globalAlpha=Math.min(1,f*2.5)
      for(let i=0;i<46;i++){
        const theta=i/46*tau
        const dx=Math.cos(theta)*W*.73,dy=Math.sin(theta)*H*.73
        const k=.44+.35*Math.sin(i*1.73+f*6)*f
        line(W/2+dx,H/2+dy,W/2+dx*k,H/2+dy*k,i%2?2:4,i%3?WHITE:SUN)
      }
      c.translate(W/2,H*.29);c.rotate(-.1)
      txt('全 校 出 击 ！',0,2,32,'#fe4544',6);txt('全 校 出 击 ！',0,-2,32,SUN,4)
      c.restore()
    }
    if(s.transitions&&s.sceneTime<.28){
      const u=s.sceneTime/.28
      for(let i=0;i<10;i++)rect(-W*(u*1.55-i%3*.12),i*H/10,W,H/10+1,INK)
    }
    if(a.page==='battle'){
      const q=objective(s,a.tr)
      guidance(s,ox,oy,q)
      hud(q,ox,oy)
    }
  }
  function gauge(x,y,id,pct,name){
    const special=id==='special',s=a.sim,z=special?28:30
    const charges=Math.floor(s.energy/100),full=charges===3
    const ready=special?charges>0&&!s.superTime:pct>=1
    const color=special?'#fc4350':'#299fff'
    if(special&&ready)ring(x,y,z+4+2*Math.sin(a.t*8),SUN,2.5)
    oval(x,y+2,z*2+4,z*2+4,INK)
    oval(x,y,z*2,z*2,ready?color:'#393859')
    ring(x,y,z-2,ready?'#fff3bb':'#83829e',2)
    if(special?!full:!ready)ring(x,y,z-2,special?SUN:'#33edff',3.3,pct)
    oval(x,y+1,z*2-9,z*2-10,ready?(special?'#d82552':'#1361cd'):'#242444')
    oval(x,y-2,z*2-12,z*2-16,ready?color:'#434164')
    if(special){
      icon('bolt',x-13,y-10,15)
      txt(charges+'/3',x+6,y-9,14,WHITE,2.5)
      txt(full?'已满':s.energy%100+'%',x,y+6,11.5,full?SUN:WHITE,2,'center',43)
      frame(x-31,y-43,62,11,INK,2)
      for(let i=0;i<3;i++){
        const left=x-28+i*19,n=clamp(s.energy-i*100,0,100)*.17
        rect(left,y-40,17,5,'#555577')
        if(n){rect(left,y-40,n,5,i<charges?SUN:'#33edff');rect(left,y-40,n,1.5,WHITE)}
      }
    }else if(ready)icon('wings',x,y-4,23)
    else txt((4-pct*4).toFixed(1),x,y-3,15,WHITE,2.5)
    const label=(a.touch?'':special?'L ':'K ')+a.tr(name)
    txt(label,x,y+z-6,13,special&&ready?SUN:WHITE,3,'center',66)
    area(id,x-z-3,y-z-3,2*z+6,2*z+8)
  }
  function attackButton(x,y,s){
    const next=s.nextStrike||1,ready=!(s.strikeCD>0)
    const held=a.attackHeld,active=next===3
    const teaching=!s.endless&&!s.strikes&&s.stage===1&&s.time<9
    const k=.5+.5*Math.sin(a.t*9)
    area('attack',x-44,y-44,88,92)
    c.save()
    c.translate(x,y+(held?3:0))
    if(held)c.scale(.96,.96)
    if(teaching||active){
      c.globalAlpha=.8-.55*k
      ring(0,0,45+k*3,SUN,2.5)
      c.globalAlpha=1
    }
    oval(0,3,86,86,INK)
    oval(0,1,84,84,INK)
    oval(0,2,79,79,active?'#a41b43':'#ce4214')
    oval(0,-1,79,79,'#fff5a2')
    oval(0,0,74,74,active?'#e42c39':'#ff9021')
    oval(0,-3,70,67,active?'#ff5c2c':held?'#ffad22':'#ffcb29')
    if(!ready)ring(0,-1,38,'#8d4a32',3,Math.min(1,s.strikeCD/(next===1?.55:.28)))
    else if(next>1)ring(0,-1,38,WHITE,3,clamp(s.chainLeft/.95,0,1))
    const scale=held?31:active?37:34
    icon('fist',0,-11,scale,-.19)
    if(ready&&(active||teaching))icon('shine',23,-15,7+k*5)
    txt((a.touch?'':'J ')+a.tr('出招'),0,15,16,WHITE,3.5,'center',58)
    // 数字点亮下一段，第三段红色按钮提示震地可打断重砸。
    for(let i=1;i<=3;i++){
      const bx=(i-2)*19,by=i===next?32:34
      frame(bx-9,by-9,18,18,INK,2)
      frame(bx-7,by-7,14,14,i===next?SUN:i<next?'#096384':'#3f405d',1.5)
      txt(i,bx,by+1,12,i===next?INK:i<next?'#92f8ff':'#c4c6df')
    }
    c.restore()
  }
  function entrance(){
    const {W,H,sim:s}=a,u=1-a.introFx/1.52
    const st=s.endless?stages.find(k=>k.bossName===s.bossName):stages[s.stage-1]
    const off=Math.pow(Math.max(0,1-u*6,(u-.83)/.17),2)
    c.save()
    veil((1-off)*.55)
    c.translate(W/2+(u<.5?-1:1)*W*off,H*.5)
    c.rotate(-.062)
    rect(-W,-67,W*2,134,INK)
    rect(-W,-61,W*2,122,'#d22646')
    rect(-W,-50,W*2,100,'#811536')
    for(let i=0;i<24;i++){
      const px=W*.8-(a.t*530+i*317)%(W*1.8)
      rect(px,(i*37)%93-47,14+17*(i%6),1+i%3,'#b32443')
    }
    rect(-W,-62,W*2,3,SUN);rect(-W,59,W*2,3,SUN)
    sprite(c,s.endless?s.boss.model:st.bossModel,-148,96,202,1,a.t*7,0)
    const heading=s.endless?a.tr('无尽  ·  第 {0} 波  ·  首领来袭',s.wave):
      st.stage===8?'最 终 首 领':a.tr('第 {0} 关  ·  首领来袭',st.stage)
    const name=a.tr(s.endless?s.bossName:st.bossName)
    txt(heading,82,-39,17,WHITE,3,'center',278)
    txt(a.lang==='zh'?name.split('').join(' '):name,82,0,42,SUN,7,'center',272)
    txt(a.tr(s.endless?s.boss.ultimate:st.ultimate)+'   ·   '+a.tr(st?st.evade:'避开红圈'),82,39,15,WHITE,3,'center',288)
    icon('shine',-234,-55,17);icon('shine',231,23,24)
    c.restore()
  }
  function hordeClock(s,ui){
    // 主表始终优先显示关底倒计时。击退首领后才会出现副表，正好让出首领血条的位置。
    const wave=s.horde,last=wave.final>0
    const remaining=last?wave.final:wave.revenge
    const seconds=Math.max(1,Math.ceil(remaining-1e-8))
    const urgent=seconds<=5
    const pop=Math.pow(clamp(1-(seconds-remaining)*3.4,0,1),2)
    const accent=urgent?'#fff158':last?'#ff9a42':'#ff6682'
    const left=a.L+193,right=Math.min(ui.bx-164,a.W-a.R-a.capsule-14)
    const half=Math.min(108,(right-left)/2)
    const cx=clamp(a.W/2,left+half,right-half)
    c.save()
    c.translate(cx,a.T)
    c.scale(half/108,1)
    frame(-108,3,216,50,INK,4)
    frame(-105,6,210,44,accent,3)
    frame(-103,8,206,40,urgent?'#84132d':'#40192e',3)
    frame(-100,10,84,32,urgent?'#d6283d':last?'#a83326':'#a12352',2)
    for(let j=0;j<3;j++){
      const off=29+j*5
      rect(-58-off,13,3,5,accent)
      rect(-58+off-3,13,3,5,accent)
    }
    txt(a.tr('第 {0} 关',s.stage),-58,16.5,11.5,'#ffe6ac',0,'center',55)
    txt(last?'最后尸潮':'反扑尸潮',-58,32,17,WHITE,2.5,'center',78)
    // 数字仅在每秒切换时短暂放大。最后五秒换色，避免整屏反复闪烁。
    const counter=last?timeText(seconds):('0'+seconds).slice(-2)
    const size=last?(urgent?3.56:3.32)+.32*pop:4.1+.43*pop
    const x=last?43:31,y=26-pop
    numbers(counter,x,y+2,size,'#9a193d')
    numbers(counter,x,y,size,urgent?SUN:WHITE)
    if(!last)txt('秒',74,29,19,'#ffdf65',2)
    rect(-96,44,192,2.5,'#240f29')
    rect(-96,44,192*remaining/(last?finalSeconds:revengeSeconds),2.5,accent)
    if(wave.revenge>0){
      frame(-78,52,156,26,INK,2.5)
      frame(-75,53,150,22,wave.overlap?'#992144':'#393151',2)
      if(wave.overlap){
        const n=Math.max(1,Math.ceil(wave.revenge-1e-8))
        txt('反扑尸潮',-29,64.5,14,WHITE,0,'center',77)
        numbers(('0'+n).slice(-2),28,64,2.3,n<=5?SUN:WHITE)
        txt('秒',54,64.5,13.5,WHITE)
      }else if(s.overtime){
        txt(s.saved<3?'加时救援':'加时反扑',0,64.5,14,SUN,0,'center',140)
      }else{
        txt('关卡剩余',-38,64.5,13,'#ffe4af',0,'center',65)
        numbers(timeText(Math.ceil(s.duration-s.time)),33,64,2.05,WHITE)
      }
    }
    c.restore()
  }
  // 上方固定显示总生存时间，单波与反扑各自计时。反扑条占用已击退首领的血条位置。
  function endlessClock(s,ui){
    const left=a.L+193,right=Math.min(ui.bx-164,a.W-a.R-a.capsule-14)
    const half=Math.min(118,(right-left)/2)
    const cx=clamp(a.W/2,left+half,right-half)
    const elapsed=timeText(Math.floor(s.time+1e-8))
    const seconds=Math.max(1,Math.ceil(s.waveLeft-1e-8)),urgent=seconds<=5
    const pulse=urgent?Math.pow(clamp(1-(seconds-s.waveLeft)*3,0,1),2):0
    const accent=urgent?'#ffb041':'#6bffdf'
    c.save()
    c.translate(cx,a.T)
    c.scale(half/118,1)
    frame(-118,3,236,50,INK,4)
    frame(-115,6,230,44,urgent?'#ff9552':'#7f94ff',3)
    frame(-113,8,226,40,'#272551',2)
    frame(-110,10,80,32,'#263876',2)
    emblem(d,-89,17,.76)
    txt('无尽',-57,17.5,12.5,'#98ffeb',0,'center',44)
    numbers(elapsed,-70,33,Math.min(2.33,74/(elapsed.length*6-1)),WHITE)
    frame(-26,10,75,15,'#5c43af',2)
    txt(a.tr('第 {0} 波',s.wave),11.5,17.8,12.3,WHITE,0,'center',70)
    txt(s.waveName,11.5,34,14.5,SUN,0,'center',76)
    frame(53,10,57,32,urgent?'#b02945':'#164865',2)
    txt('剩余',81.5,17.5,11.8,urgent?'#fff2b0':accent,0,'center',50)
    numbers(('0'+seconds).slice(-2),74,33,2.25+.32*pulse,urgent?SUN:WHITE)
    txt('秒',97,34,11.5,WHITE)
    rect(-106,44,212,2.5,INK)
    rect(-106,44,212*clamp(s.waveLeft/30,0,1),2.5,accent)
    for(let i=1;i<6;i++)rect(-107+i*212/6,44,2,2.5,INK)
    if(s.horde.revenge>0){
      const t=s.horde.revenge,n=Math.max(1,Math.ceil(t-1e-8))
      frame(-82,52,164,32,INK,3)
      frame(-79,54,158,27,n<=5?'#bc1e3c':'#982047',2)
      icon('skull',-63,66,19)
      txt('反扑尸潮',-19,66,14,WHITE,0,'center',66)
      numbers(('0'+n).slice(-2),30,66,2.4,n<=5?SUN:WHITE)
      txt('秒',56,66,13,SUN)
      rect(-72,77,144,2,INK)
      rect(-72,77,144*t/revengeSeconds,2,'#ffdc42')
    }
    c.restore()
  }
  function hud(q,ox,oy){
    const {W,H,sim:s,T,L,R,B}=a,p=s.player,t=s.time
    const tx=W/2,py=T+10,lx=L+11,rx=W-R-12
    const bezel='#282743',back='rgba(32,27,57,.91)'
    frame(lx+15,py+1,163,43,INK,3)
    frame(lx+15,py+3,161,38,'#464875',2)
    bar(lx+41,py+6,131,16,p.hp/p.maxHp,'#fa435d','#af1b49','#ff9b83')
    bar(lx+42,py+25,130,11,s.xp/s.need,'#29ceff','#2177ec','#95ffff')
    txt(a.tr('击败 {0} / {1} 升级',s.xp,s.need),lx+108,py+30.9,10,WHITE,2,'center',120)
    txt(s.lowHealth?'生命告急':a.store.name,lx+61,py+15,10.4,s.lowHealth?'#fff186':WHITE,2,'left',49)
    txt(Math.ceil(p.hp)+'/'+p.maxHp,lx+166,py+15,10,WHITE,2,'right',51)
    icon('heartLife',lx+50,py+14,s.lowHealth?18+1.6*Math.sin(t*2.8):16)
    frame(lx,py,45,45,INK,3);frame(lx+2.5,py+2.5,40,40,'#ffcb47',2)
    frame(lx+5,py+5,35,35,'#86ddfa',2)
    c.save();c.beginPath();c.rect(lx+3,py+3,39,38);c.clip()
    sprite(c,'hero',lx+23,py+52,46,1,0,0);c.restore()
    frame(lx-1,py+35,47,16,INK,2)
    txt('Lv.'+s.level,lx+22,py+43.7,12,SUN)
    if(s.nextTimeUpgrade){
      const seconds=Math.ceil(s.nextTimeUpgrade-t)
      frame(lx+48,py+42,128,15,back,2)
      txt(a.tr('再存活 {0} 秒升级',seconds),lx+112,py+50,11,seconds<=3?SUN:'#9cffe1',0,'center',121)
    }
    const ui=upperRight(s),{bx,by}=ui
    if(s.endless)endlessClock(s,ui)
    else if(s.horde.active)hordeClock(s,ui)
    else{
      frame(tx-61,T+5,122,45,INK,4)
      frame(tx-58,T+8,116,39,bezel,3)
      const secs=Math.ceil(Math.max(0,s.duration-t))
      if(s.overtime)txt(s.saved<3?'加 时 救 援':'加 时 决 战',tx,T+22,15,'#ff917d',0,'center',107)
      else numbers(timeText(secs),tx,T+22,2.72,secs<=15?'#ff796c':WHITE)
      txt(a.tr('第 {0} 关  ·  {1}/{2} 波',s.stage,s.wave,s.waves),tx,T+41,11.5,SUN,0,'center',110)
    }
    frame(bx-159,by,116,36,back,3)
    icon('skull',bx-144,by+17.5,20)
    txt(s.kills,bx-117,by+19,14,WHITE,0,null,32)
    rect(bx-98,by+8,1,20,'#757697')
    icon(s.endless?'trophy':'cap',bx-87,by+18,17)
    txt(s.endless?s.endlessBossKills:s.saved+'/3',bx-62,by+19,13.5,SUN,0,'center',s.endless?32:undefined)
    btn('pause',bx-18,by+16,33,32,'','navy','pause')
    assistTimers(s,ui)
    if(ui.upgrade){
      const text=(a.touch?'':'U ')+a.tr('选技能 ×{0}',s.pending)
      btn('upgrade',rx-61,by+60,117,32,text,'sun',null,14)
    }
    if(s.boss){
      const boss=s.boss
      const bw=Math.min(295,2*(rx-166-tx),2*(tx-lx-182)),w=Math.max(160,bw),bx=tx-w/2
      const ty=T+56
      frame(bx,ty,w,30,INK,3)
      frame(bx+2,ty+2,w-4,26,boss.cast?'#9a254d':'#4a2548',2)
      txt(s.bossName,bx+37,ty+16,13,'#ffe44c',0,'center',62)
      bar(bx+71,ty+6,w-79,18,boss.hp/boss.maxHp,'#ef3d5f','#aa2c53','#ff8b71')
      txt(Math.ceil(boss.hp)+' / '+boss.maxHp,bx+32+w/2,ty+16,11.5,WHITE,2)
      if(boss.cast>0){
        frame(tx-91,ty+30,182,24,INK,2)
        frame(tx-89,ty+31,178,20,'#b22247',2)
        rect(tx-87,ty+50,174*(1-boss.cast/boss.castMax),3,SUN)
        txt(a.tr('大招 · {0}',boss.ultimate),tx,ty+41,14,WHITE,2,'center',170)
      }
    }
    if(s.combo>=3&&s.comboTime>0){
      const n=s.combo
      c.save();c.translate(lx+45,py+101);c.rotate(-.125)
      const push=Math.max(0,s.comboTime-2.02)*1.2
      c.scale(1+push,1+push)
      c.globalAlpha=Math.min(1,s.comboTime*3)
      const label=n+'',adj=Math.max(1,label.length)*8.2
      txt(label,0,2,31,'#f24230',5)
      txt(label,-1,-1,31,n>49?'#ffae26':SUN,3)
      const comboWidth=clamp(measure('连击',16)+6,38,66)
      txt('连击',adj+comboWidth/2,0,16,WHITE,3.6,'center',comboWidth-6)
      frame(-adj-2,16,adj*2+comboWidth+2,5,INK,1)
      rect(-adj-1,17,(adj*2+comboWidth)*s.comboTime/2.2,2.7,'#ffa827')
      c.restore()
    }
    const selected=skills.filter(k=>s.ranks[k.id]>0)
    const step=Math.min(20,178/selected.length),listY=py+69
    selected.forEach((sk,i)=>{
      const px=lx+step*(i+.5),rank=s.ranks[sk.id],tier=s.mastery[sk.id]
      frame(px-step/2,listY-9,step-1,19,back,1.8)
      icon(sk.id,px,listY,Math.min(step-1,15))
      if(rank>1)txt(tier?'+'+tier:rank,px+step/2-1,listY+6,8,tier?SUN:WHITE,2,'right',step-1)
    })
    const available=rx-168-lx-108
    const width=Math.min(a.lang==='zh'?313:366,available)
    const messageX=Math.min(tx,rx-168-width/2)
    mission(q,messageX,H-B-30,width)
    const joy=a.joy,xx=joy?joy.x:lx+52,yy=joy?joy.y:H-B-62
    if(joy||!a.keysUsed){
      c.globalAlpha=joy?.85:.5
      oval(xx,yy,85,85,'rgba(27,24,54,.61)')
      ring(xx,yy,41,WHITE,2)
      for(let j=0;j<4;j++) icon('arrow',xx+Math.sin(j*1.57)*31,yy-Math.cos(j*1.57)*31,9,j*1.57)
      const nx=xx+(joy?joy.dx*29:0),ny=yy+(joy?joy.dy*29:0)
      oval(nx,ny,33,33,WHITE);ring(nx,ny,15.8,bezel,1.5)
      c.globalAlpha=1
    }
    gauge(rx-126,H-B-48,'dash',1-p.cd/4,'冲刺')
    gauge(rx-53,H-B-150,'special',s.energy%100/100,'必杀')
    attackButton(rx-43,H-B-63,s)
    const teaching=!s.endless&&t<9&&s.stage===1&&s.strikes<3
    const lesson=a.touch?'左手拖动走位，右手连点「出招」三次':'方向键走位，连按三次 J 使出震地'
    // 连续进门时，上一人的感谢对话不能挡住下一位师生的救援圈。
    const local=q.person&&q.person.scene===s.scene
    const avoid=local&&q.person.y+oy>H-B-169&&Math.abs(q.person.x+ox-messageX)<width/2+60
    const toastY=avoid?T+82:H-B-96
    if(a.thanksTime>0&&a.thanks&&!(avoid&&s.boss)){
      const npc=a.thanks
      const phrases={teacher0:'{0}，老师太感动了！',student0:'呜哇！你救了我！',teacher1:'谢谢你！满分，满分！',
        student1:'{0}，你是我的英雄！',teacher2:'好样的！谢谢你！',teacher3:'谢谢你！我要画下这一幕！',
        teacher4:'太棒了！谢谢你救了我！',teacher5:'{0}，谢谢你！',student2:'得救啦！抱一个！'}
      const rise=2.55-a.thanksTime,progress=clamp(rise*6.5,0,1)
      c.save()
      c.globalAlpha=Math.min(1,a.thanksTime*3.5)
      c.translate(messageX-(1-progress)*(messageX+130),toastY)
      const scale=Math.min(avoid ? 0.8 : 1,available/302);c.scale(scale,scale)
      const wobble=Math.sin(rise*9)
      const friend=(s.allies||[]).find(o=>o.id===npc.id)
      const skill=npc.skill||(friend&&friend.skill)
      frame(-75,-33,206,66,INK,4)
      frame(-72,-30,200,60,'#fff4cf',3)
      txt(a.tr(phrases[npc.id],a.store.name),28,-17,14.5,INK,0,'center',184)
      txt(a.tr(npc.name)+'  ·  '+a.tr(npc.bonus),28,1,11.8,'#ac2846',0,'center',184)
      if(skill){
        frame(-43,10,142,18,'#253559',2)
        icon(skill.icon,-30,19,14)
        txt(a.tr('助战 {0} 秒 · {1}',assistSeconds,skill.name),35,19.5,12,WHITE,0,'center',119)
      }
      oval(-105,1,78,78,INK);oval(-105,1,72,72,'#ff9c90')
      sprite(c,npc.id,-105,43+wobble*3,85+Math.sin(Math.PI*progress)*22,1,12*a.t,0,0,0,'thanks')
      for(let i=0;i<3;i++){
        const z=(rise*1.2+i*.34)%1
        icon('heartLife',-135+Math.sin(5*z+2*i)*15+i*28,-22-z*38,17-z*7,Math.sin(i+z)*.34)
      }
      c.restore()
    }else if(teaching&&!s.bannerTime&&!avoid){
      const w=Math.min(width,270)
      frame(messageX-w/2,H-B-92,w,28,back,3)
      txt(lesson,messageX,H-B-77,13.5,WHITE,0,'center',w-10)
    }else if(s.endless&&s.waveLeft<=5+1e-8){
      const y=H-B-73,w=Math.min(width,188),left=messageX-w/2
      frame(left,y-14,w,28,INK,3)
      frame(left+2.5,y-11.5,w-5,23,'#9e3427',2)
      const shift=1.6*Math.sin(s.time*9)
      for(const sign of [-1,1]){
        const x=messageX+sign*(w/2-13-shift)
        line(x+3*sign,y-5,x-2*sign,y,3,SUN)
        line(x+3*sign,y+5,x-2*sign,y,3,SUN)
      }
      txt(a.tr('下波 · {0}',s.nextWaveName),messageX,y+.5,14.5,'#ffed94',0,'center',w-42)
    }else if(!avoid&&s.bannerTime>0&&s.banner&&!(s.boss&&s.boss.cast)){
      const ww=Math.min(360,measure(s.banner,15)+38,available)
      const mx=Math.min(tx,rx-168-ww/2)
      const y=H-B-78
      c.globalAlpha=clamp(s.bannerTime*3,0,1)
      frame(mx-ww/2,y-15,ww,30,back,3)
      txt(s.banner,mx,y+.5,15,SUN,0,'center',ww-16)
      c.globalAlpha=1
    }
    if(a.introFx>0)entrance()
    if(a.noteTime>0)txt(a.note,tx,H*.32,16,SUN,4,'center',W-88)
  }
  return scene
}
module.exports={makeField}
