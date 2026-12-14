'use strict'
const script=require('./script-data')
const {clamp,INK,WHITE,CREAM,SUN,tau}=require('./draw')
const labels=['一班语文课','校园广播','老师离开','漫长的等待','走廊探险','操场告急','救援开始']
function makeStory(a,d,host){
  const c=a.ctx,{icon,frame,txt,rect,line,oval,btn,shadow,veil}=d
  const sprite=a.sprites.draw
  let audio=null,track='girl',spans,ended=false,broken=false,seconds=0,quiet=0,prev=0
  function sync(paused){
    if(!audio)return
    try{
      audio.volume=a.store.mute?0:.94
      if(paused){audio.pause();return}
      const p=audio.play()
      if(p&&p.catch)p.catch(()=>{broken=true})
    }catch(_){broken=true}
  }
  function stop(){
    if(!audio)return
    try{if(host.wx){audio.stop();audio.destroy()}else{audio.pause();audio.removeAttribute('src');audio.load()}}catch(_){}
    audio=null
  }
  function start(){
    stop()
    track=a.store.look.gender?'boy':'girl'
    spans=script.tracks[track]
    seconds=quiet=prev=0;ended=broken=false
    try{
      audio=host.wx?host.wx.createInnerAudioContext():new Audio()
      const current=audio
      const end=()=>{if(audio===current)ended=true},fail=()=>{if(audio===current)broken=true}
      if(host.wx){audio.onEnded(end);audio.onError(fail)}
      else{audio.onended=end;audio.onerror=fail}
      const src='audio/intro-'+track+'.mp3'
      audio.src=host.resolve?host.resolve(src):src
      sync(false)
    }catch(_){broken=true}
  }
  function tick(dt){
    const wall=audio&&!broken?Number(audio.currentTime)||0:0
    if(wall>prev){seconds=wall;prev=wall;quiet=0}
    else{quiet+=dt;seconds+=dt}
    if(quiet>1.6&&!broken&&!ended){broken=true;stop()}
    return ended||seconds>=spans[spans.length-1]+.33
  }
  function crop(img,xx,yy,width,h,y){
    const hh=width*h/a.W
    c.drawImage(img,xx-width/2,yy,width,hh,0,y||0,a.W,h)
  }
  function hero(x,y,size,dir,phase,stage,u){
    shadow(x,y,size*.78)
    sprite(c,'hero',x,y,size,dir,phase,0,stage||0,u||0)
  }
  function draw(){
    const W=a.W,H=a.H,x=W/2,t=seconds,base=H*.665
    let n=0;while(n<labels.length-1&&t>=spans[n+1])n++
    const u=clamp((t-spans[n])/(spans[n+1]-spans[n]),0,1),j=t-spans[n]
    const k=Math.min(H/420,W/660),sceneEnd=H-a.B-112
    rect(0,0,W,H,INK)
    function actor(id,px,py,h,face,ph){
      shadow(px,py,h*.74);sprite(c,id,px,py,h,face,ph,0)
    }
    // 课桌挡住脚，书页随朗读节奏轻轻抬起。
    function desk(id,px,py,q,face,read){
      c.save();c.translate(px,py);c.scale(q,q)
      sprite(c,id,0,20,123,face,0,0)
      frame(-72,-16,144,65,'#512640',3)
      rect(-68,-4,136,49,'#b95e3e')
      rect(-62,4,124,34,'#ec9a54')
      rect(-59,8,118,24,'#d77943')
      frame(-78,-19,156,21,INK,2)
      rect(-74,-16,148,14,'#efa850');rect(-73,-15,146,4,'#ffda81')
      const turn=read?Math.sin(6*t+px)*1.7:0
      c.translate(0,-6+turn)
      for(const dir of [-1,1]){
        c.save();c.scale(dir,1);c.rotate(-.07)
        rect(0,-21,34,24,INK);rect(1,-20,30,22,'#3178b4');rect(1,-21,29,20,CREAM)
        for(let r=0;r<3;r++)rect(6,-17+5*r,r===2?13:20,2,'#8a91ac')
        c.restore()
      }
      c.restore()
    }
    if(n===0||n===2||n===3){
      const waiting=n===3
      const sw=waiting?355-u*32:442-u*17
      const focus=waiting?315:347,sy=waiting?15+30*u:0
      crop(a.class,focus,sy,sw,H)
      if(waiting)rect(0,0,W,H,'rgba(59,21,105,'+(.11+u*.24)+')')
      else{
        const walk=n===2?clamp((u-.54)*2.36,0,1):0
        const px=(.5+.004*walk)*W
        const py=H*(.437-.136*walk)
        const h=(107-34*walk)*k
        if(walk>.78)c.globalAlpha=clamp((1-walk)*4.5,0,1)
        actor('teacher0',px,py,h,1,walk>0?14*j:0)
        c.globalAlpha=1
        if(walk===0){
          const tx=px+h*.47,ty=py-h*.84
          for(let i=0;i<3;i++)rect(tx+i*7,ty-6-i*4,3,5+Math.abs(Math.sin(t*10+i))*8,CREAM)
        }
      }
      const py=sceneEnd-36*k
      const size=waiting?1.27:1
      desk('student0',W*.138,py-11,.91*k,1,!waiting)
      desk('student2',W*.862,py-11,.91*k,-1,!waiting)
      desk('hero',W*(waiting?.410:.406),py+16,size*k,waiting&&u>.48?1:-1,!waiting)
      desk('student1',W*.652,py+16,1.03*k,-1,!waiting)
      if(waiting){
        const xx=W*.415,yy=py-147*k
        frame(xx-43,yy-18,86,38,INK,4);frame(xx-40,yy-15,80,32,WHITE,3)
        rect(xx-3,yy+15,9,9,INK);rect(xx-1,yy+12,5,8,WHITE)
        if(u<.5)for(let l=0;l<3;l++)rect(xx-21+l*18,yy+2-Math.sin(t*6-l)*3,6,6,INK)
        else txt('？！',xx+4,yy+2,26,'#d5293f')
        if(u>.58)txt('？',W*.67,py-113*k+Math.sin(j*7)*4,32,SUN,5)
      }
    }else if(n===1){
      const sw=183-27*u
      crop(a.class,222,0,sw,H)
      const xx=x-12*W/sw,yy=22*W/sw
      const radius=14*W/sw
      for(let m=0;m<3;m++){
        const p=(j*1.05+m/3)%1
        c.save();c.globalAlpha=.85*(1-p)
        d.ring(xx,yy,radius+80*p,SUN,5);c.restore()
      }
      desk('student0',W*.72,sceneEnd-29,1.17*k,-1,false)
      desk('hero',W*.233,sceneEnd-29,1.26*k,1,false)
      txt('！',W*.238,sceneEnd-180*k+Math.sin(t*7)*5,32,SUN,5)
    }else if(n===4){
      const run=clamp((u-.09)/.91,0,1)
      crop(a.hall,241+run*206,0,305,H)
      for(let i=0;i<3;i++){
        const px=W*(.055+i*.179+.34*run),py=base-(i%2)*19
        actor('student'+i,px,py,100*k,1,t*16+i)
      }
      const px=W*(.61+.302*run)
      hero(px,base+6,134*k,1,t*17)
      for(let i=0;i<16;i++){
        const x0=W-((t*620+i*117)%(W+130)),yy=H*.23+(i*47.3)%(H*.47)
        rect(x0,yy,32+8*(i%8),2+i%3,'rgba(255,250,190,.48)')
      }
      if(u<.31)txt('出 发 ！',px,base-158*k,23,SUN,4)
    }else if(n===5){
      crop(a.campus,740,82,855-155*u,H)
      if(u>.54)rect(0,0,W,H,'rgba(224,30,53,'+(.06+.035*Math.sin(t*11))+')')
      const tx=x+Math.sin(t*10)*8
      for(let i=0;i<8;i++){
        const side=i%2?-1:1
        const speed=11*t+i
        const px=x+side*(((.46-.32*u)*W+(i-2)*27+Math.sin(speed)*12))
        actor(['normal','normal2','tank','runner'][i%4],px,base-(i%3)*36*k,118*k,-side,speed)
      }
      actor('teacher0',tx,base-7-7*Math.abs(Math.sin(t*7)),149*k,-1,t*13)
      txt('救 命 ！',tx,base-191*k+Math.sin(t*8)*6,32*k,'#fff9ec',6)
      if(u>.58)for(let r=0;r<2;r++)icon('shine',tx+(r?76:-76)*k,base-(r?118:70)*k,26+14*Math.sin(15*j+r*2))
    }else{
      crop(a.campus,740+132*u,60,760,H)
      for(let i=0;i<22;i++){
        const x0=W-((t*820+i*117)%(W+130)),yy=(i*47.3)%base
        rect(x0,yy,32+8*(i%8),2+i%3,'rgba(255,246,173,.58)')
      }
      const px=x+W*(-.14+.17*u+.6*Math.max(0,u-.86)*4)
      hero(px,base,176*k,1,t*15,u>.34&&u<.63?1:0,(u-.34)/.29)
      const dist=clamp((u-.45)*3,0,1)
      icon('plane',px+50+dist*W*.72,base-61*k-dist*90,58*k,-.18)
      if(u>.57)txt('我 来 啦 ！',x+W*.201,base-153*k,34*k,SUN,6,'center',W*.54)
    }
    if(j<.15&&n>0)veil(.67*(1-j/.15))
    const nm=n===1?'校园广播':n===2?'语文老师':a.store.name
    const lines=script.lines[n]
    const bottom=H-a.B-14,bh=79,boxWidth=Math.min(W-a.L-a.R-35,665)
    const l=x-boxWidth/2
    frame(l,bottom-bh,boxWidth,bh,INK,5)
    frame(l+3,bottom-bh+3,boxWidth-6,bh-6,'#fff3d1',4)
    frame(l+6,bottom-bh+6,boxWidth-12,bh-12,'#333361',3)
    const tag=Math.max(92,Math.ceil(d.width(nm,15))+28)
    frame(l+14,bottom-bh-16,tag,29,INK,3)
    frame(l+17,bottom-bh-13,tag-6,23,n===2?'#ff96be':n===1?'#66dfff':SUN,2)
    txt(nm,l+14+tag/2,bottom-bh-1,15,INK)
    lines.forEach((s,i)=>txt(s,x,bottom-bh/2+(i-(lines.length-1)/2)*23+1,18,WHITE,0,'center',boxWidth-55))
    for(let m=0;m<labels.length;m++)rect(l+boxWidth-118+m*14,bottom-12,10,3,m<=n?SUN:'#706c9f')
    frame(a.L+9,a.T+9,132,26,INK,3)
    txt('0'+(n+1)+'   '+a.tr(labels[n]),a.L+75,a.T+23,13,WHITE,0,'center',120)
    if(n===0)txt('AI 配音',W-a.R-56,a.T+(a.capsule?94:53),10.5,WHITE,2.8,'center',94)
    btn('skip',W-a.R-56,a.T+(a.capsule?65:24),87,29,'跳过剧情','navy',null,13)
    btn('sound',a.L+164,a.T+21,30,28,'','navy',a.store.mute?'muted':'audio')
  }
  return {start,stop,sync,tick,draw}
}
module.exports={makeStory}
