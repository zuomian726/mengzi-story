'use strict'
const {INK,CREAM,SUN,WHITE,tones,clamp,timeText,sceneNames,tau}=require('./draw')
const {languages}=require('./i18n')
const {lookOptions}=require('./sprites')
const {skills,stages,objective}=require('./sim')
const {assistSeconds}=require('./team')
const {finalSeconds,revengeSeconds}=require('./horde')

// 在模式入口、战报与战斗计时器上共用同一枚像素徽章。
const loops=['..###...###..','.#####.#####.','##...###...##','##....#....##','##...###...##','.#####.#####.','..###...###..']
function emblem(d,x,y,k=1,open=true){
  const px=(u,v,w,h,col)=>d.rect(x+u*k,y+v*k,w*k,h*k,col)
  if(open){
    loops.forEach((r,j)=>{
      for(let i=0;i<r.length;i++)if(r[i]==='#')px(i*2-13,j*2-7,2.1,2.1,j<2?WHITE:j<5?'#6bffdf':'#3acbf4')
    })
  }else{
    px(-5,-8,10,3,'#cad3fe');px(-7,-6,3,6,'#cad3fe');px(4,-6,3,6,'#cad3fe')
    d.frame(x-9*k,y-k,18*k,12*k,'#939bcb',1.4*k);px(-7,-1,14,2,WHITE)
    px(-2,2,4,4,INK);px(-1,5,2,3,INK)
  }
}

function menus(a,d){
  const {rect,frame,oval,ring,txt,icon,panel,area,hot,btn,shadow,bar,veil,line}=d
  const c=a.ctx
  const unlocked=()=>a.store.run.cleared[stages.length-1]===true
  const best=()=>a.store.endlessBest||{seconds:0,wave:0,kills:0}
  function recordText(){
    const b=best()
    return b.wave?a.tr('最长存活 {0}   ·   第 {1} 波',timeText(b.seconds),b.wave):'首次挑战，创下你的生存纪录！'
  }
  const advice=[
    '抵制不良游戏，拒绝盗版游戏。','注意自我保护，谨防受骗上当。',
    '适度游戏益脑，沉迷游戏伤身。','合理安排时间，享受健康生活。'
  ]
  function healthyPlay(menuRight){
    // 只占用首页右下方的空地。窄屏逐句换行，仍完整展示四句忠告。
    const right=a.W-a.R-11
    const w=Math.min(right-menuRight-12,398),cx=right-w/2
    const wide=w>=354&&a.lang==='zh'
    const lines=wide?[advice[0]+advice[1],advice[2]+advice[3]]:advice
    const font=Math.min(wide?13.2:13.5,(w-18)/(wide?28:14))
    const row=Math.ceil(font+4),h=row*lines.length+35,top=a.H-a.B-h-10
    const left=right-w
    frame(left,top,w,h,'rgba(22,19,52,.94)',4)
    frame(left+2,top+2,w-4,h-4,'#72639c',3)
    frame(left+3.5,top+3.5,w-7,h-7,'#292746',2)
    icon('star',cx-59,top+16,12)
    icon('star',cx+59,top+16,12)
    txt('健康游戏忠告',cx,top+16,15,SUN,0,'center',99)
    lines.forEach((l,i)=>txt(l,cx+font*.25,top+27+row*(i+.5),font,WHITE,0,'center',w-13,'normal'))
  }
  function front(active){
    const {W,H,t}=a
    const w=Math.max(W,H*1.58),x=(W-w)*.09,h=Math.max(H,w/2.17),y=(H-h)*.38
    c.imageSmoothingEnabled=true
    c.drawImage(a.cover,x,y,w,h)
    c.imageSmoothingEnabled=false
    if(!active)return
    const cx=x+w*.269
    const sc=Math.min(1.19,w/805,H/405)
    // 标题下沿接副标题。为不同的横屏比例保留完整的主角和菜单。
    c.save();c.translate(cx,y+.551*h);c.rotate(-.123);c.scale(sc,sc)
    frame(-125,-16,250,41,INK,4)
    frame(-121,-14,242,35,'#54405b',2)
    frame(-121,-12,242,31,'#272140',2)
    rect(-133,1,8,5,INK);rect(125,1,8,5,INK)
    if(a.lang!=='zh'){
      frame(-102,-30,126,20,'#251732',3)
      frame(-99,-28,120,16,'#db2438',2)
      txt('MENGZI STORY',-39,-19,12.4,WHITE,1.6)
      txt('来丧尸了',0,8,21,'#ab3f23',1.5,'center',225)
      txt('来丧尸了',0,6,21,SUN,0,'center',225)
    }else{
      frame(-118,-12,61,32,'#ad1627',2)
      frame(-118,-12,61,29,'#e63035',2)
      txt('之一',-88,4,23,WHITE,1)
      const sub='来丧尸了'
      for(let i=0;i<sub.length;i++){
        const pos=-31+i*39
        txt(sub[i],pos,6,27,'#9f3c19',2)
        txt(sub[i],pos,4,27,SUN,0)
      }
    }
    c.restore()
    for(const [u,v,n,j] of [[.062,.211,22,0],[.375,.117,16,1.7],[.467,.389,20,2.9],[.203,.222,9,4.1],[.909,.383,14,2],[.045,.495,13,2.3]]){
      const size=Math.max(0,Math.sin(t*2.9+j))*n
      if(size>2)icon('shine',x+u*w,y+v*h,size*sc)
    }
    const cy=H*.737, base=H*.891
    const m=Math.min(sc,1.1)
    const open=unlocked(),mx=Math.max(cx,a.L+136*m+3)
    const side=mx+80*m,ey=cy+(open&&hot('endless')?(a.pressed?2:-1):0)
    btn('play',mx-60*m,cy,152*m,53*m,a.store.run.current>1?'继续闯关':'开始游戏','sun','play',23*m)
    btn(open?'endless':'',side,cy,112*m,53*m,'',open?'lilac':'navy')
    emblem(d,side-35*m,ey-7*m,open?.78*m:.73*m,open)
    txt('无尽模式',side+11*m,ey-6*m,17*m,open?WHITE:'#e3e4fb',2,'center',72*m)
    frame(side-48*m,ey+5*m,96*m,16*m,open?'#472695':'#222040',2)
    txt(!open?'通关第 8 关解锁':best().wave?a.tr('纪录 {0}',timeText(best().seconds)):'挑战生存纪录',side,ey+13*m,11.5*m,open?SUN:'#d3dcff',0,'center',92*m)
    const z=Math.round(Math.sin(t*4)*2)
    icon('shine',mx-128*m,cy-14*m+z,14*m)
    icon('shine',mx+9*m,cy+16*m-z,9*m)
    if(open)icon('shine',side+47*m,cy-21*m-z,14*m)
    const row=Math.min(base,H-a.B-17.5*m-5)
    btn('look',mx-93*m,row,86*m,35*m,'捏脸','sky','hero',16*m)
    btn('help',mx,row,84*m,35*m,'手册','navy','book',16*m)
    btn('record',mx+93*m,row,86*m,35*m,'选关','navy','trophy',16*m)
    healthyPlay(mx+136*m)
    // 竖屏宿主旋转画布后，微信胶囊位于游戏左上角。
    const toolbar=a.L+(!a.capsule&&a.L>0&&a.touch?48:0)
    btn('sound',toolbar+24,26+a.T,34,34,'','navy',a.store.mute?'muted':'audio')
    const current=languages.find(([code])=>code===a.lang)
    btn('language',toolbar+99,a.T+26,102,34,current[1],'navy','globe',14)
    if(a.store.look.gender){
      frame(toolbar+157,a.T+12,95,30,INK,3)
      a.sprites.draw(c,'hero',toolbar+172,a.T+41,28,1,0,0)
      txt(a.store.name,toolbar+215,a.T+28,12,WHITE,0,null,66)
    }
    if(a.canExpand) btn('full',W-a.R-25,a.T+26,34,34,'','navy','full')
  }
  function languagePicker(){
    const [x,y,top]=popup('语言',494,298)
    languages.forEach(([code,name],i)=>{
      const bx=x+(i%3-1)*150,by=top+83+Math.floor(i/3)*55
      const active=code===a.lang,focused=i===a.languageCursor
      if(!a.touch&&focused)frame(bx-71,by-25,142,53,'#ff8f28',4)
      btn('lang-'+code,bx,by,134,43,name,active?'sun':'navy',active?'check':'',16.5)
    })
    btn('lang-auto',x,top+255,278,38,'跟随系统','sky','globe',15)
  }
  const surgeTip=()=>a.tr('最后 {0} 秒爆发尸潮，首领倒下后丧尸反扑 {1} 秒',finalSeconds,revengeSeconds)
  const waveTitle=s=>a.tr('第 {0} 波  ·  {1}',s.wave,s.waveName)
  function popup(title,width,height,colour){
    const x=a.W/2, y=a.H/2,top=y-height/2
    panel(x-width/2,top,width,height,'cream')
    frame(x-width/2+4,top+4,width-8,40,INK,3)
    rect(x-width/2+4,top+31,width-8,13,INK)
    frame(x-width/2+6,top+5,width-12,34,colour||'#354382',3)
    const right=a.capsule&&top<54?Math.min(x+width/2-27,a.W-a.R-a.capsule-20):x+width/2-27
    const limit=Math.max(100,Math.min(width-138,2*(right-x-45)))
    const offset=Math.min(limit,d.width(title,21))/2+16
    txt(title,x,top+23,21,SUN,3,'center',limit)
    icon('star',x-offset,top+22,15);icon('star',x+offset,top+22,15)
    btn('close',right,top+21,31,29,'','red','close')
    return [x,y,top]
  }
  function dresser(){
    const [x,y,top]=popup('萌子捏脸屋',562,363)
    const left=x-169
    // 姓名只作展示，与可交互的造型选项分开。
    rect(left-90,top+71,32,2,'#d7aa70')
    rect(left+58,top+71,32,2,'#d7aa70')
    icon('star',left-46,top+72,15)
    icon('star',left+46,top+72,15)
    txt(a.store.name,left,top+72,21,INK,0,'center',73)
    frame(left-95,top+95,190,149,INK,3)
    frame(left-92,top+98,184,143,'#85daf6',2)
    for(let i=0;i<6;i++)rect(left-92,top+99+i*19,184,10,'#96e3f8')
    for(let i=0;i<4;i++)rect(left-92,top+206+i*8,184,8,['#8fe896','#64ce97','#4eb89f','#49ad99'][i])
    shadow(left,top+225,110)
    a.sprites.draw(c,'hero',left+7,top+225,120,1,a.tryRun?a.t*11:0,0)
    icon('shine',left+62,top+159,14+4*Math.sin(a.t*3));icon('shine',left-64,top+181,13)
    frame(left+37,top+103,51,20,'#174785',2)
    txt(a.tryRun?'看站姿':'试跑 ▶',left+62,top+113,11,WHITE,0,'center',46)
    area('tryrun',left-92,top+98,184,143)
    btn('gender0',left-48,top+265,89,29,'女生',a.edit.gender===0?'sky':'cream',null,14)
    btn('gender1',left+48,top+265,89,29,'男生',a.edit.gender===1?'sky':'cream',null,14)
    for(let i=0;i<lookOptions.length;i++){
      const op=lookOptions[i],sel=a.edit[op.id]||0,ly=top+72+i*38,xx=x+113
      txt(op.name,x-49,ly,15,'#694564',0,'center',47)
      if(!op.items[0].color){
        const each=273/op.items.length
        op.items.forEach((el,n)=>{
          const id='sel'+i+'_'+n,bx=xx-136.5+each*(n+.5)
          btn(id,bx,ly-1,each-5,28,el.name,n===sel?'sky':'cream',null,13.5)
        })
      }else{
        op.items.forEach((el,n)=>{
          const bx=xx+((n+.5)/op.items.length-.5)*270
          const id='sel'+i+'_'+n
          frame(bx-18,ly-15,36,31,n===sel?INK:'#c69a78',3)
          frame(bx-16,ly-13,32,27,n===sel?SUN:WHITE,2)
          frame(bx-13,ly-10,26,21,el.color,2)
          if(n===sel)icon('star',bx+12,ly+8,13)
          area(id,bx-20,ly-17,40,35)
        })
      }
    }
    btn('random',x-169,top+318,147,38,'随机搭配','lilac','die',17)
    btn('reset',x-2,top+318,122,38,'还原造型','navy',null,17)
    btn('save',x+160,top+318,164,40,'保存造型','sun',null,19)
  }
  function guide(){
    const [x,y,top]=popup('校园手册',576,364)
    txt('v1.19',x-263,top+23,13,WHITE,0,'left')
    ;['怎么玩','救援路线','技能图鉴','伙伴图鉴'].forEach((l,i)=>btn('tab'+i,x+(i-1.5)*134,top+68,122,29,l,Math.min(a.tab,3)===i?'sky':'cream',null,15))
    if(a.tab===0){
      const pages=[
        ['fist',a.touch?'拖动走位，连点「出招」打出三连招':'方向键走位，J 出招，K 冲刺，L 必杀','一按一招，长按不连发。连按三次打出冲拳、回旋踢和震地。'],
        ['teacher0',a.tr('救齐三人、存活 {0} 分钟、击退首领',stages[0].duration/60),a.tr('跟黄箭头救人，每人助战 {0} 秒。倒计时结束还有任务就进入加时。',assistSeconds)],
        ['skull',surgeTip(),'红焰丧尸更强，撑住就行。两波重叠时同时倒数，反扑还没结束就加时。'],
        ['gem','存活 10 秒首次升级，之后每 20 秒升一级','每关有 9 次存活奖励。每击败 60 只另升一级，两种奖励都能三选一。'],
        ['bolt','连击蓄气，必杀最多攒 3 次','每次消耗一格。必杀期间升级先存卡，点「选技能」或过关时再选。'],
        ['heartLife','生命低于 20%，跟绿箭头找爱心','屏幕边缘闪红、心跳加快时，靠近粉色爱心回血。没有爱心时会出现急救爱心。']
      ]
      pages.forEach(([id,label,desc],i)=>{
        const ly=top+105+i*40
        if(i)rect(x-253,ly-20,506,1.3,'#e6c38a')
        if(id==='teacher0')a.sprites.draw(c,id,x-221,ly+17,36,1,a.t*7,0)
        else icon(id,x-221,ly,id==='fist'?32:27)
        txt(label,x-179,ly-8,15.5,id==='skull'?'#ac2846':INK,0,'left',425)
        txt(desc,x-179,ly+9.5,12.7,'#644765',0,'left',425,'normal')
      })
      txt('通关第 8 关解锁无尽模式，每 30 秒一波。',x-254,top+336,12.5,'#563385',0,'left',339)
      txt('AI 生成插画及配音',x+254,top+336,12,'#795568',0,'right',157)
    }else if(a.tab===1){
      for(let i=0;i<stages.length;i++){
        const st=stages[i],yy=top+109+i*27
        frame(x-262,yy-12,524,25,i%2?'#f6e5c2':'#fffdf2',2)
        txt('0'+(i+1)+'  '+a.tr(st.name),x-254,yy+1,13,'#294586',0,'left',100)
        st.targets.forEach((p,j)=>{
          const px=x-139+j*139
          a.sprites.draw(c,p.id,px,yy+11,22,1,0,0)
          if(a.lang==='zh'){
            txt(p.name,px+11,yy+1,12,INK,0,'left',59)
            txt(sceneNames[p.scene],px+119,yy+1,11.5,'#af462f',0,'right',49)
          }else{
            txt(p.name,px+13,yy-5,11.6,INK,0,'left',106)
            txt(sceneNames[p.scene],px+13,yy+6.5,10.4,'#af462f',0,'left',106)
          }
        })
      }
      txt('三位师生开局就位，进黄圈直接救人，先救谁都行。剩 1 分钟时首领登场。',x,top+335,13,'#714953',0,'center',516)
    }else if(a.tab>=3){
      const stage=stages[a.tab-3]
      for(let i=0;i<8;i++){
        btn('tab'+(i+3),x+(i-3.5)*66,top+106,58,28,a.tr('第 {0} 关',i+1),a.tab===i+3?'sun':'cream',null,13)
      }
      stage.targets.forEach((npc,i)=>{
        const y=top+155+i*62,k=npc.skill
        const [bg,accent,type]=k.type==='heal'?['#def9d7','#166445','治疗']:k.type==='attack'?['#fff2c3','#943933','攻击']:['#daf4ff','#225b97','减速']
        frame(x-263,y-28,526,58,accent,3)
        frame(x-261,y-26,522,54,bg,2)
        shadow(x-234,y+18,32)
        a.sprites.draw(c,npc.id,x-234,y+19,42,1,a.t*6,0)
        txt(npc.name,x-203,y-8,15.5,INK,0,'left',89)
        txt(sceneNames[npc.scene],x-203,y+12,11.8,accent,0,'left',89)
        rect(x-118,y-18,2,37,'#c2b495')
        icon(k.icon,x-92,y,26)
        txt(k.name,x-70,y-8,15,accent,0,'left',77)
        txt(a.tr(type)+' · '+k.cd+' '+a.tr('秒'),x-70,y+12,11.6,INK,0,'left',77)
        txt(k.desc,x+11,y-8,13.6,INK,0,'left',240)
        txt(a.tr('随队加成  {0}',npc.bonus),x+11,y+12,11.8,accent,0,'left',238)
      })
      txt(a.tr('每人助战 {0} 秒，穿门不重置。撤离后加成结束，仍计入获救人数。',assistSeconds),x,top+331,13,'#714953',0,'center',515)
    }else{
      skills.forEach((sk,i)=>{
        const xx=x+(i%3-1)*177,yy=top+122+Math.floor(i/3)*64
        const sustain=['regen','leech','guard'].includes(sk.id)
        frame(xx-83,yy-29,166,59,sustain?'#6bb599':'#ebd0a0',3)
        frame(xx-81,yy-28,162,55,sustain?'#e0ffec':'#fffef2',2)
        icon(sk.id,xx-57,yy-9,29)
        txt(sk.name,xx-35,yy-16,14.5,INK,0,'left',112)
        txt(a.tr(sustain?'基础 {0} 级 · 进阶 5 级':'基础 {0} 级',sk.max),xx-35,yy,11,sustain?'#196951':'#995441',0,'left',112)
        txt(sk.desc,xx,yy+16,11.4,'#5f425b',0,'center',153,'normal')
      })
    }
  }
  function stats(){
    const [x,y,top]=popup('校园闯关',572,366),s=a.store,run=s.run
    const n=run.cleared.filter(Boolean).length
    txt(a.tr('已救出 {0} / 24 人',n*3),x-168,top+68,15,'#284580',0,'center',161)
    txt(a.tr('最高连击')+'  '+(s.combo||0),x+2,top+68,14,'#924528',0,'center',154)
    txt(a.tr('单关最多击败')+'  '+(s.best||0),x+163,top+68,14,'#924528',0,'center',154)
    stages.forEach((st,i)=>{
      const bx=x+((i%4)-1.5)*133,by=top+144+Math.floor(i/4)*110
      const open=i<run.slots.length,won=run.cleared[i],id='stage'+st.stage
      const y0=by-(open&&hot(id)?3:0)
      panel(bx-61,y0-49,122,97,open?won?'mint':'sun':'navy')
      const fc=open?INK:WHITE
      frame(bx-53,y0-42,106,42,open?'#fffbdd':'#545980',3)
      if(!open)c.globalAlpha=.7
      a.sprites.draw(c,st.bossModel,bx+25,y0-1,40,-1,a.t*7,0)
      c.globalAlpha=1
      txt('0'+st.stage,bx-28,y0-21,22,fc)
      if(won)icon('star',bx+44,y0-35,15)
      txt(st.name,bx,y0+14,15,fc,0,'center',109)
      txt(open?a.tr('血量 ×{0}   Lv.{1}',st.hp,(run.slots[i]||{}).level||1):a.tr('待解锁  ·  ×{0}',st.hp),bx,y0+34,11.5,open?'#55364c':'#e6e5ff',0,'center',109)
      if(open)area(id,bx-61,by-49,122,99)
    })
    const open=unlocked()
    if(open)btn('endless',x+175,top+333,168,36,'无尽模式','lilac','trophy',17)
    const tip=open?recordText():'通关第 8 关解锁无尽模式。重试时保留进关配装。'
    txt(a.saveError||tip,open?x-85:x,top+334,14,a.saveError?'#b72138':'#593675',0,'center',open?340:510)
  }
  // 在完整译文上折行，西文按词、日文按字，避免把数字与百分号拆开。
  const wraps=new Map()
  function cardLines(desc){
    const text=a.tr(desc)
    if(wraps.has(text))return wraps.get(text)
    let lines=[text]
    if(d.width(text,13.3)>149){
      let widest=Infinity
      for(let i=1;i<text.length;i++){
        if(!/\s/.test(text[i])&&!/[\u3040-\u30ff\u3400-\u9fff，]/.test(text[i-1]))continue
        if(/^\s*[。！、，％%]/.test(text.slice(i)))continue
        const left=text.slice(0,i).trim(),right=text.slice(i).trim()
        const w=Math.max(d.width(left,13.3),d.width(right,13.3))
        if(w<widest){widest=w;lines=[left,right]}
      }
    }
    wraps.set(text,lines)
    return lines
  }
  function cards(){
    const s=a.sim,x=a.W/2,y=a.H/2,options=s.choices
    const reward=s.choiceKind==='item'
    veil(.68)
    const up=Math.min(1,a.age*6)
    c.save();c.translate(0,(1-up)*15)
    const timed=s.choiceSource==='time'
    const medal=reward?'trophy':timed?'star':'skull'
    const title=reward?'道具升级':'技能升级'
    const offset=Math.min(d.width(title,32),396)/2+29
    txt(title,x,y-151,32,reward?'#80ffe3':SUN,5,'center',396)
    icon(medal,x-offset,y-154,28,-.16);icon(medal,x+offset,y-154,28,.16)
    const source=timed?a.tr('存活 {0} 秒奖励',s.choiceAt):a.tr('击败 {0} 只丧尸奖励',s.need)
    txt(reward?'第一关通过！选一件道具升 1 级':'Lv.'+(s.level-s.pending)+'   ·   '+source+'   ·   '+a.tr('任选一项强化'),x,y-119,15,timed?'#98ffe7':WHITE,3,'center',538)
    options.forEach((opt,i)=>{
      const id='skill'+i,bx=x+(i-(options.length-1)/2)*183,sel=hot(id)
      const yy=y+9+(sel?-5:0)
      if(sel||reward)frame(bx-87,yy-108,174,224,sel?(reward?'#78fff2':'#ffdf51'):'#edac39',5)
      panel(bx-83,yy-104,166,212,'cream')
      if(reward){
        const tone=opt.id==='magnet'?'#2f62b8':opt.id==='heart'?'#db4975':'#137d79'
        frame(bx-76,yy-97,152,93,tone,3)
        for(let j=0;j<3;j++)ring(bx,yy-50,26+j*7,'rgba(255,255,255,.2)',2)
        oval(bx,yy-50,60,60,CREAM)
        ring(bx,yy-50,31,SUN,3)
        icon('shine',bx+48,yy-31,6+3*Math.sin(a.t*5+i))
        icon('shine',bx-51,yy-64,6+3*Math.cos(a.t*5+i))
      }else{
        frame(bx-76,yy-97,152,93,opt.max===5?'#96dfff':'#b4efcc',3)
        for(let k=0;k<7;k++)rect(bx-73,yy-91+k*12,146,5,'rgba(255,255,255,.17)')
        oval(bx,yy-50,68,68,'rgba(255,255,245,.46)')
      }
      icon('shine',bx-40,yy-40,11);icon('shine',bx+36,yy-75,15)
      icon(opt.id,bx,yy-50,reward?44:52,Math.sin(a.t*2+i)*.07)
      frame(bx-73,yy-94,39,18,reward?SUN:opt.level===1?'#da3144':'#194588',2)
      const tag=reward?(opt.id==='magnet'?'拾取':opt.id==='heart'?'生命':'移速'):opt.advanced?'进阶':opt.level===1?'新技能':'强化'
      txt(tag,bx-53,yy-85,10.5,reward?INK:WHITE,0,'center',35)
      txt(opt.name,bx,yy+13,19.5,INK,0,'center',148)
      if(reward){
        frame(bx-49,yy+26,98,20,'#26335e',2)
        txt('Lv.'+(opt.level-1),bx-26,yy+36.5,12,WHITE)
        icon('arrow',bx,yy+36,12,Math.PI/2)
        txt('Lv.'+opt.level,bx+26,yy+36.5,12,SUN)
      }else for(let j=0;j<opt.max;j++){
        const sx=bx+(j-(opt.max-1)/2)*15
        if(j<opt.level)icon('star',sx,yy+36,14)
        else frame(sx-5,yy+32,10,9,'#d9c69e',1.5)
      }
      const parts=cardLines(opt.desc)
      parts.forEach((p,n)=>txt(p,bx,yy+60+n*16+(parts.length===1?7:0),13.3,'#553855',0,'center',149))
      if(!a.touch)txt(a.tr('按 {0} 选择',i+1),bx,yy+93,10.5,'#93725d')
      area(id,bx-83,yy-104,166,212)
    })
    if(reward)txt('道具和技能将一起带入下一关',x,y+150,15,WHITE,3,'center',530)
    else btn(s.rerolls?'reroll':'',x,y+153,164,34,s.rerolls?'换一组  ×1':'已换一组',s.rerolls?'sky':'grey',s.rerolls?'die':'',15)
    c.restore()
  }
  function endlessHeader(x,top,w,title){
    frame(x-w/2+5,top+5,w-10,45,INK,3)
    frame(x-w/2+7,top+7,w-14,40,'#373774',3)
    rect(x-w/2+13,top+8,w-26,2,'#737bd9')
    emblem(d,x-w/2+33,top+27,1.18,true)
    txt('无尽模式',x-w/2+57,top+28,17,'#89ffdc',2,'left',w*.35)
    txt(title,x+w/2-22,top+28,18,SUN,2,'right',w*.65-94)
  }
  function endlessIntro(){
    const s=a.sim,x=(a.W+a.L-a.R)/2,w=Math.min(552,a.W-a.L-a.R-12)
    const top=(a.H+a.T-a.B)/2-169
    veil(.68)
    panel(x-w/2,top,w,338,'cream')
    endlessHeader(x,top,w,'你能坚持多久？')
    const b=best(),left=x-w/2+17,sw=Math.floor(w*.32)
    frame(left,top+61,sw,153,INK,4)
    frame(left+2,top+63,sw-4,149,'#263367',3)
    const bx=left+sw/2
    for(let i=0;i<6;i++)rect(left+4,top+76+i*18,sw-8,8,'#2f4178')
    shadow(bx,top+144,76)
    a.sprites.draw(c,'hero',bx,top+143,72,1,a.t*6,0)
    icon('shine',bx-47,top+104,9+Math.sin(a.t*4)*3)
    icon('shine',bx+44,top+121,12)
    txt('最长存活',bx,top+161,13.5,'#89ffdc',0,'center',sw-14)
    if(b.wave)d.numbers(timeText(b.seconds),bx,top+188,Math.min(3.3,(sw-20)/(timeText(b.seconds).length*6)),SUN)
    else txt('等待首个纪录',bx,top+188,17,SUN,0,'center',sw-14)
    const rules=[
      ['speed','每 30 秒进入下一波','冲锋、夹击和落点攻击会逐步叠加。'],
      ['skull','每 3 波迎战首领','首领会跨波追击，击退后有 10 秒反扑。'],
      ['star','每击败 60 只升级，存活也能升级','第 3 波起点「选技能」随时领取强化。']
    ]
    const xx=left+sw+32,tw=x+w/2-xx-37
    rules.forEach(([pic,label,detail],i)=>{
      const y=top+83+i*54
      if(i)rect(xx-16,y-28,tw+34,1.5,'#e9c690')
      icon(pic,xx,y,27)
      txt(label,xx+24,y-8,16.5,i===1?'#b42c4b':'#294780',0,'left',tw)
      txt(detail,xx+24,y+12,13,'#59445e',0,'left',tw)
    })
    frame(left,top+224,w-34,43,'#f5deaa',3)
    txt('从操场出发，自由穿门。全员已获救，尽力活下去！',x,top+236,14.5,INK,0,'center',w-47)
    txt(a.tr('每局以 Lv.{0} 的固定配装开场，闯关进度独立保存。',s.level),x,top+256,13,'#744662',0,'center',w-47)
    btn('home',x-129,top+298,119,37,'返回首页','navy',null,16)
    btn('deploy',x+70,top+297,222,45,'开始挑战','sun','play',21)
  }
  function endlessResult(){
    const s=a.sim,x=(a.W+a.L-a.R)/2,w=Math.min(482,a.W-a.L-a.R-14),top=(a.H+a.T-a.B)/2-164
    const left=x-w/2+15,span=w-30
    veil(.68)
    panel(x-w/2,top,w,328,'cream')
    endlessHeader(x,top,w,a.newRecord?'刷新个人纪录！':'挑战结束')
    frame(left,top+60,span,104,INK,4)
    frame(left+3,top+63,span-6,98,'#293569',3)
    for(let i=0;i<5;i++)rect(left+4,top+71+i*18,span-8,8,'#2d4077')
    const bx=x-span*.31
    shadow(bx,top+150,80)
    a.sprites.draw(c,'hero',bx,top+150,81,1,a.t*5,0)
    icon(a.newRecord?'trophy':'star',bx+42,top+88,24)
    icon('shine',bx-40,top+106,12+Math.sin(a.t*4)*3)
    const tx=x+span*.135,clock=timeText(s.time)
    txt('本局存活',tx,top+80,14,'#9affeb',2)
    d.numbers(clock,tx,top+112,Math.min(5.3,(span*.62)/(clock.length*6)),SUN)
    txt(waveTitle(s),tx,top+146,15.5,WHITE,2,'center',span*.6)
    ;[['击败丧尸',s.kills],['击退首领',s.endlessBossKills],['最高连击',s.maxCombo],['最终等级',s.level]].forEach(([title,v],i)=>{
      const gap=span/4,mid=x+(i-1.5)*gap
      frame(mid-gap/2+2,top+173,gap-4,55,'#f3daa5',2.5)
      txt(title,mid,top+189,13,'#835063',0,'center',gap-12)
      txt(v,mid,top+211,19,INK,0,'center',gap-12)
    })
    txt(a.saveError||recordText(),x,top+247,15,a.saveError?'#b72138':'#533a88',0,'center',span)
    btn('home',x-93,top+286,143,40,'返回首页','navy',null,17)
    btn('play',x+77,top+286,172,40,'再来一局','sun','play',18)
  }
  function settlement(){
    if(a.sim.endless)return endlessResult()
    const s=a.sim,win=s.state==='won',finale=win&&s.stage===stages.length
    const x=a.W/2,y=a.H/2
    veil(.65)
    panel(x-226,y-145,452,304,'cream')
    frame(x-194,y-165,388,57,INK,4)
    frame(x-191,y-162,382,51,win?'#d82b4d':'#375193',4)
    txt(!win?a.tr('第 {0} 关挑战失败',s.stage):finale?'全 校 获 救 ！':a.tr('第 {0} 关通过！',s.stage),x,y-136,26,SUN,4,'center',245)
    icon(win?'trophy':'star',x-144,y-137,31)
    icon(win?'trophy':'star',x+144,y-137,31)
    const tip=s.horde.active?'尸潮中用冲刺脱围，留一格必杀开路':s.strikes<3?(a.touch?'连点三次「出招」使出震地':'连按三次 J 使出震地'):s.boss?'侧移躲红线，留必杀清弹幕':s.stage>=3?'第三招震地可打断重砸':s.kills<s.need?a.tr('每击败 {0} 只丧尸升一级',s.need):'冲刺撞破发光护甲能回血'
    const after=win?(finale?'校长恢复了清醒，24 位师生都平安回来了！':a.tr('Lv.{0}  技能已保存    下一关 · {1}',s.level,stages[s.stage].name)):a.tr('恢复本关入场配装。{0}。',tip)
    const item=win&&s.stage===1&&s.itemReward&&skills.find(k=>k.id===s.itemReward)
    if(item&&!a.saveError){
      icon(item.id,x-181,y-82,24)
      txt(a.tr('{0}已升至 Lv.{1}',item.name,s.ranks[item.id]),x-88,y-81,15,'#136e69',0,'center',150)
      txt(a.tr('下一关 · {0}',stages[s.stage].name),x+95,y-81,15,INK,0,'center',190)
    }else txt(a.saveError||after,x,y-81,15,a.saveError?'#b72138':INK,0,'center',411)
    const info=[['生存时间',timeText(s.time)],['击败丧尸',s.kills],['救出师生',s.saved+' / 3'],['最高连击',s.maxCombo]]
    info.forEach(([label,val],i)=>{
      const bx=x+(i-1.5)*101
      frame(bx-47,y-57,94,59,'#f3daa5',3)
      txt(label,bx,y-40,13,'#835063',0,'center',87)
      txt(val,bx,y-17,19,INK)
    })
    s.allTeachers.forEach((t,i)=>{
      const bx=x+(i-1)*106
      c.globalAlpha=t.saved?1:.35
      a.sprites.draw(c,t.id,bx,y+61,42,1,t.saved?a.t*5:0,0,0,0,t.saved?'thanks':null)
      c.globalAlpha=1
      txt(t.saved?t.name:a.tr('{0}未救',t.name),bx,y+74,11.5,t.saved?'#247357':'#a47b71',0,'center',100)
    })
    if(finale&&unlocked()){
      btn('home',x-155,y+117,101,38,'返回首页','navy',null,15)
      btn('play',x-39,y+117,113,38,'自由选关','sky',null,15)
      btn('endless',x+117,y+117,177,42,'无尽模式','lilac','trophy',19)
      if(!best().wave){
        frame(x+134,y+85,65,19,INK,2)
        txt('已解锁',x+166,y+95,12,SUN,0,'center',59)
      }
    }else{
      btn('home',x-94,y+117,143,40,'返回首页','navy',null,17)
      btn('play',x+76,y+117,172,40,win?'进入下一关':'重试本关','sun','play',18)
    }
  }
  // 三位师生随时可以救援。只有首领按倒计时登场。
  function routeStrip(x,y,w,live){
    const s=a.sim,stage=stages[s.stage-1],q=objective(s,a.tr)
    const step=w/4,cw=step-13,h=live?74:111
    for(let i=0;i<4;i++){
      const npc=s.allTeachers[i],boss=!npc,done=boss?s.bossDefeated:npc.saved
      const first=!done&&(boss?q.kind==='boss':q.person===npc)
      const label=boss?stage.bossName:npc.name
      const where=boss?'首领来袭':sceneNames[npc.scene]
      const id=boss?stage.bossModel:npc.id
      const bx=x+(i-1.5)*step
      const ally=live&&done&&!boss&&s.allies.find(o=>o.id===id)
      const seconds=ally&&Math.max(1,Math.ceil(ally.remaining-1e-8))
      const urgent=ally&&seconds<=5
      const time=done?(boss?'已击退':ally?a.tr('助战剩 {0} 秒',seconds):'已撤离'):
        boss?(s.boss?'迎战中':a.tr('剩 {0}',timeText(s.duration-stage.bossAt))):
        live?'待救援':first?'先救这位':'已在现场'
      const strong=urgent?'#b7451e':done?'#278063':boss?'#b4314d':first?'#a84919':'#335996'
      const edge=done?'#22806e':boss?'#922e4e':first?'#d07621':'#50618a'
      const fill=done?'#d8fadd':boss?'#ffe0d6':first?'#ffec9b':'#e2eeff'
      frame(bx-cw/2,y+3,cw,h,'#bf985e',3)
      frame(bx-cw/2,y,cw,h,edge,3)
      frame(bx-cw/2+2,y+2,cw-4,h-4,fill,2)
      frame(bx-cw/2+2,y+2,cw-4,live?18:21,strong,2)
      txt(time,bx,y+(live?11:13),live?11.8:13,WHITE,0,'center',cw-8)
      if(live){
        a.sprites.draw(c,id,bx-cw*.31,y+65,36,1,0,0,0,0,done&&!boss?'thanks':null)
        txt(label,bx+cw*.14,y+37,14,INK,0,'center',cw*.65)
        txt(done?(boss?'完成':ally?npc.skill.name:'已获救'):where,bx+cw*.14,y+56,12,strong,0,'center',cw*.65)
      }else{
        const sy=y+71
        shadow(bx,sy,cw*.44)
        a.sprites.draw(c,id,bx,sy,45,boss?-1:1,a.t*5,0)
        if(first){icon('shine',bx-27,y+39,12+Math.sin(a.t*5)*2);icon('shine',bx+27,y+54,9)}
        txt(label,bx,y+81,15.5,INK,0,'center',cw-8)
        txt(where,bx,y+99,13.3,strong,0,'center',cw-8)
        if(!boss){
          const k=npc.skill,xx=bx+cw*.29
          oval(xx,y+46,23,23,INK);oval(xx,y+46,19,19,k.color)
          icon(k.icon,xx,y+46,15)
        }
      }
      if(i<3)icon('arrow',bx+step/2,y+h*.55,12,Math.PI/2)
    }
  }
  function briefing(){
    if(a.sim.endless)return endlessIntro()
    const s=a.sim,st=stages[s.stage-1],x=(a.W+a.L-a.R)/2
    const w=Math.min(564,a.W-a.L-a.R-12),y=(a.H+a.T-a.B)/2-169
    veil(.68)
    panel(x-w/2,y,w,338,'cream')
    frame(x-w/2+5,y+5,w-10,47,INK,3)
    frame(x-w/2+7,y+7,w-14,42,'#294679',3)
    rect(x-w/2+14,y+8,w-28,2,'#5495bc')
    const left=x-w/2+20
    frame(left,y+15,73,26,SUN,2)
    txt(a.tr('第 {0} 关',st.stage),left+36,y+29,16,INK,0,'center',67)
    const offset=Math.min(d.width(st.name,24),w-260)/2+19
    txt(st.name,x,y+29,24,WHITE,3,'center',w-260)
    icon('star',x-offset,y+28,17);icon('star',x+offset,y+28,17)
    txt('过关目标',x+w/2-21,y+29,14,'#b6ebff',0,'right',77)
    const goals=[['cap','救出 3 位师生'],['heartLife',a.tr('存活 {0} 分钟',st.duration/60)],['skull',a.tr('击退{0}',st.bossName)]]
    goals.forEach(([pic,l],i)=>{
      const xx=x+(i-1)*(w-23)/3
      icon(pic,xx-Math.min(d.width(l,16.4),(w-23)/3-34)/2-6,y+74,21)
      txt(l,xx+11,y+75,16.4,INK,0,'center',(w-23)/3-34)
    })
    routeStrip(x,y+91,w-26,false)
    const q=objective(s,a.tr),tip=a.touch?'左手拖动，右手连点「出招」':'方向键移动，连按 J 出招'
    txt(a.tr('先救{0}，{1}',q.person.name,q.detail),x,y+220,16.5,'#a43427',0,'center',w-30)
    txt(a.tr('{0}。每人助战 {1} 秒，撤离后加成结束。',tip,assistSeconds),x,y+240,13,'#57435b',0,'center',w-32)
    txt(a.tr('{0}。撑过两波！',surgeTip()),x,y+260,13.5,'#aa2041',0,'center',w-32)
    btn('home',x-129,y+298,119,37,'返回首页','navy',null,16)
    btn('deploy',x+70,y+297,222,45,'开始行动','sun','play',21)
  }
  function pause(){
    const x=a.W/2,y=a.H/2,s=a.sim
    veil(.68)
    const w=Math.min(552,a.W-a.L-a.R-10)
    const top=y-176
    if(s.endless){
      popup('无尽模式  ·  暂停',w,352,'#373774')
      const left=x-w/2+18,span=w-36
      frame(left,top+56,span,83,INK,3)
      frame(left+2,top+58,span-4,79,'#293569',2)
      const tx=x-span*.28,clock=timeText(s.time),remain=Math.max(0,Math.ceil(s.waveLeft-1e-8))
      txt('已存活',tx,top+78,14,'#89ffdc')
      d.numbers(clock,tx,top+108,Math.min(4,(span*.35)/(clock.length*6)),SUN)
      rect(x-span*.075,top+68,2,58,'#536098')
      const wx=x+span*.21
      txt(waveTitle(s),wx,top+79,17.5,WHITE,1.5,'center',span*.51)
      bar(wx-span*.226,top+93,span*.452,11,s.waveLeft/30,'#29ddb9','#129d8c','#a4ffdc')
      txt(a.tr('{0} 秒后  ·  {1}',remain,s.nextWaveName),wx,top+120,13.5,'#a3ebff',0,'center',span*.51)
      const activity=s.horde.revenge?a.tr('反扑剩 {0} 秒',Math.ceil(s.horde.revenge-1e-8)):s.boss?a.tr('{0}来袭',s.bossName):a.tr('击退首领 {0} 次',s.endlessBossKills)
      txt(a.tr(sceneNames[s.scene])+'   ·   '+activity+'   ·   '+a.tr('最高连击')+' '+s.maxCombo,x,top+161,15,s.horde.active||s.boss?'#ac2543':'#28467a',0,'center',span)
      txt(recordText(),x,top+189,14,'#724382',0,'center',span)
    }else{
      const q=objective(s,a.tr)
      popup(a.tr('第 {0} 关  ·  任务进度',s.stage),w,352)
      txt(q.title,x,top+65,18,'#ae3528',0,'center',w-30)
      txt(q.detail,x,top+87,14,INK,0,'center',w-30)
      routeStrip(x,top+105,w-22,true)
      const remain=Math.max(0,Math.ceil(s.duration-s.time))
      const wave=s.horde
      const status=[]
      if(wave.final>0)status.push(a.tr('最后尸潮 {0} 秒',Math.ceil(wave.final-1e-8)))
      if(wave.revenge>0)status.push(a.tr('反扑尸潮 {0} 秒',Math.ceil(wave.revenge-1e-8)))
      if(!wave.active)status.push(a.tr(s.bossDefeated?'首领已击退':s.boss?'首领战':'等待首领'))
      const timer=remain?a.tr('剩余 {0}',timeText(remain)):a.tr('已存活 {0} 分钟',s.duration/60)
      txt([a.tr(sceneNames[s.scene]),timer,a.tr('救出 {0}/3 人',s.saved),...status].join('   ·   '),x,top+201,wave.overlap?13:14,wave.active?'#a52a44':'#28467a',0,'center',w-30)
    }
    const learned=skills.filter(k=>s.ranks[k.id])
    learned.forEach((k,i)=>{
      const step=Math.min(46,(w-30)/learned.length),xx=x+(i-(learned.length-1)/2)*step
      frame(xx-step/2+2,top+216,step-4,39,'#efcf99',3)
      icon(k.id,xx,top+230,24)
      txt(s.mastery[k.id]?a.tr('进阶')+' '+s.mastery[k.id]:'Lv.'+s.ranks[k.id],xx,top+250,11,WHITE,2.5,'center',step-4)
    })
    const next=s.nextTimeUpgrade?a.tr('再存活 {0} 秒升级',Math.ceil(s.nextTimeUpgrade-s.time)):a.tr('存活奖励已领齐')
    const earned=a.tr(s.endless?'存活奖励 {0} 次':'存活奖励 {0}/9',s.timeUpgrades)
    txt([earned,next,a.tr('再击败 {0} 只升级',s.need-s.xp)].join('   ·   '),x,top+269,13.5,'#28467a',0,'center',w-30)
    const charge=s.energy===300?a.tr('蓄能已满'):a.tr('下一格 {0}%',s.energy%100)
    txt([a.tr('必杀')+' '+Math.floor(s.energy/100)+'/3',charge,a.tr('已击败 {0} 只',s.kills),
      a.tr('拾取半径 {0}',s.pickupRadius)+(s.pulse?' + 32':'')].join('   ·   '),x,top+286,12,'#795363',0,'center',w-30)
    btn('resume',x,top+317,174,38,'继续游戏','sun','play',18)
    btn('sound',x-159,top+318,106,33,a.store.mute?'静音':'声音','navy',a.store.mute?'muted':'audio',14)
    btn('quit',x+159,top+318,106,33,s.endless?'结束挑战':'返回首页','red',null,14)
  }
  return function drawMenus(){
    const page=a.page
    if(page==='start'){front(true);return}
    if(page==='language'){front(false);veil(.65);languagePicker();return}
    if(['help','look','record'].includes(page)){
      front(false);veil(.65)
      if(page==='look')dresser()
      if(page==='help')guide()
      if(page==='record')stats()
    }
    if(page==='briefing')briefing()
    if(page==='choice')cards()
    if(page==='result')settlement()
    if(page==='pause')pause()
    if(page==='quit'){
      veil(.66)
      const x=a.W/2,y=a.H/2
      if(a.sim.endless){
        popup('结束挑战',390,198,'#543574')
        txt(a.tr('第 {0} 波',a.sim.wave)+'   ·   '+a.tr('已存活')+' '+timeText(a.sim.time),x,y-26,18,'#573a86',0,'center',361)
        txt('记录本次成绩并返回首页，下次从第 1 波开始。',x,y+3,14,INK,0,'center',359)
      }else{
        popup('退出本局',370,184)
        txt('返回首页后，下次从本关开头继续。',x,y-7,16,INK,0,'center',339)
      }
      btn('home',x-79,y+48,128,36,'返回首页','red',null,16)
      btn('resume',x+79,y+48,128,36,'继续游戏','sun',null,16)
    }
  }
}
module.exports={menus,emblem}
