'use strict'
const INK='#201b39',CREAM='#fff6d9',SUN='#ffdc42',WHITE='#fffef6'
const tones={
  sun:['#ffda32','#fff7a8','#ffa11e','#cd4f17',INK],
  sky:['#4ac4ff','#bff5ff','#1887ef','#2752a4',WHITE],
  navy:['#323866','#636e9f','#25294f','#16162d',WHITE],
  red:['#ff5251','#ffb187','#dc2744','#891635',WHITE],
  mint:['#33dea0','#baffcf','#17b683','#13756d',INK],
  cream:['#fffae2','#ffffff','#f1dcaa','#b17653',INK],
  grey:['#9895ac','#c7c2ce','#8d87a1','#514969',WHITE],
  lilac:['#a57aff','#e0beff','#8153ee','#40299f',WHITE]
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
function timeText(n){
  const t=Math.floor(n+1e-8),hours=Math.floor(t/3600)
  return (hours?(hours<10?'0':'')+hours+':':'')+
    ('0'+Math.floor(t/60)%60).slice(-2)+':'+('0'+t%60).slice(-2)
}
const sceneNames={yard:'操场',class:'一班教室',library:'图书室',music:'音乐教室',lab:'实验室',hall:'教学楼走廊'}
const tau=Math.PI*2
const digit={
 '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],
 '4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],'7':[31,1,2,4,4,8,8],
 '8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14],':':[0,0,4,0,4,0,0]
}
function drawKit(a) {
  const c=a.ctx
  function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function line(x,y,x2,y2,w,col){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()}
  function frame(x,y,w,h,col,r){
    r=Math.min(r==null?4:r,w/4,h/4)
    c.fillStyle=col
    c.beginPath()
    c.moveTo(x+2*r,y);c.lineTo(x+w-2*r,y);c.lineTo(x+w-2*r,y+r);c.lineTo(x+w-r,y+r);c.lineTo(x+w-r,y+r*2)
    c.lineTo(x+w,y+r*2);c.lineTo(x+w,y+h-r*2);c.lineTo(x+w-r,y+h-r*2);c.lineTo(x+w-r,y+h-r);c.lineTo(x+w-2*r,y+h-r)
    c.lineTo(x+w-2*r,y+h);c.lineTo(x+r*2,y+h);c.lineTo(x+r*2,y+h-r);c.lineTo(x+r,y+h-r)
    c.lineTo(x+r,y+h-2*r);c.lineTo(x,y+h-2*r);c.lineTo(x,y+2*r);c.lineTo(x+r,y+2*r);c.lineTo(x+r,y+r);c.lineTo(x+2*r,y+r);c.closePath();c.fill()
  }
  function oval(x,y,w,h,col){
    c.save();c.translate(x,y);c.scale(1,h/w);c.beginPath();c.arc(0,0,w/2,0,tau);c.fillStyle=col;c.fill();c.restore()
  }
  function ring(x,y,r,col,width,part){
    if(!(r>0))return
    c.beginPath();c.strokeStyle=col;c.lineWidth=width;c.arc(x,y,r,-Math.PI/2,Math.PI*(part==null?2:part*2)-Math.PI/2);c.stroke()
  }
  // Offscreen mocks and older clients can omit measureText. Bound the cache as timers change.
  const metrics=new Map()
  function width(str,size,weight){
    const text=a.tr(str),font=(weight||'bold')+' '+size+'px sans-serif'
    const key=font+'|'+text
    if(metrics.has(key))return metrics.get(key)
    const prev=c.font
    c.font=font
    const result=c.measureText&&c.measureText(text)
    c.font=prev
    const value=result&&result.width>0?result.width:
      Array.from(text).reduce((w,ch)=>w+size*(ch.charCodeAt(0)>0x2e7f?1:.59),0)
    if(metrics.size>=512)metrics.clear()
    metrics.set(key,value)
    return value
  }
  function txt(str,x,y,size,col,stroke,align,maxw,weight){
    c.textAlign=align||'center';c.textBaseline='middle';c.lineJoin='round'
    const s=a.tr(str)
    if(maxw&&a.lang!=='zh'&&s.length*size>maxw){
      const w=width(s,size,weight)
      if(w>maxw)size=Math.max(size*.76,size*maxw/w)
    }
    c.font=(weight||'bold')+' '+size+'px sans-serif'
    if(stroke){c.lineWidth=stroke;c.strokeStyle=INK;c.strokeText(s,x,y,maxw||2500)}
    c.fillStyle=col||WHITE;c.fillText(s,x,y,maxw||2500)
  }
  function numbers(str,x,y,s,col){
    x-=((str.length*6)-1)*s/2;y-=3.5*s
    for(const ch of str){
      const bits=digit[ch]
      if(bits) for(let j=0;j<7;j++) for(let k=0;k<5;k++) if(bits[j]&(16>>k))rect(x+s*k,y+s*j,s+0.15,s+0.15,col)
      x+=6*s
    }
  }
  function icon(name,x,y,size,angle){a.icon(c,name,x,y,size,angle)}
  function panel(x,y,w,h,colour,thick){
    const t=tones[colour||'cream'],b=thick||3
    frame(x,y+3,w,h+3,'rgba(21,13,42,0.52)',5)
    frame(x,y,w,h+3,INK,5)
    frame(x+b,y+b,w-b*2,h-b*2+3,t[3],4)
    frame(x+b,y+b,w-2*b,h-2*b-1,t[1],4)
    frame(x+b+2,y+b+3,w-2*b-4,h-2*b-7,t[0],3)
  }
  function area(id,x,y,w,h){a.buttons.push({id,x,y,w,h})}
  function hot(id){return (a.pressed && a.pressed.id===id)||a.hover===id}
  function btn(id,x,y,w,h,label,style,pic,sz) {
    const t=tones[style||'navy'],b=h>=45?3.2:2.45,r=h>=45?5:3.5
    const hover=hot(id),down=a.pressed&&a.pressed.id===id
    if(id)area(id,x-w/2-2,y-h/2-2,w+4,h+6)
    const top=y-h/2+(down?2:hover?-1:0),left=x-w/2,base=down?1:h>=45?5:3
    if(!down) frame(left,top+base+3,w,h,'rgba(34,15,44,.48)',r)
    frame(left,top,w,h+base,INK,r)
    frame(left+b,top+b,w-2*b,h-2*b+base,t[3],r-1)
    frame(left+b,top+b,w-2*b,h-2*b,t[1],r-1)
    frame(left+b,top+b+3,w-2*b,h-2*b-3,t[2],r-1)
    frame(left+b+2,top+b+3,w-2*b-4,h-2*b-7,t[0],r-1)
    if(hover)frame(left+b,top+b,w-b*2,h-b*2,'rgba(255,255,255,.13)',r-1)
    if(h>41){rect(left+10,top+6,13,2,'#fffeda');rect(left+8,top+8,3,3,'#fffeda')}
    const scale=sz||Math.floor(h*.45),cy=top+h/2+.5
    // 图标与译文作为整体居中，文字最长时也要给边框留出间距。
    const hero=pic==='hero'
    const imageWidth=hero?h*.57:Math.min(h*.65,scale*(pic==='play'?.85:1.28))
    const gap=Math.min(6,scale*.35)
    const slot=pic&&label?imageWidth+gap:0
    const labelWidth=Math.max(1,w-(pic?14:12)-slot)
    if(pic){
      const ix=label?x-(Math.min(labelWidth,width(label,scale))+gap)/2:x
      if(hero)a.sprites.draw(c,'hero',ix+2,cy+h*.36,h*.79,1,0,0)
      else icon(pic,ix,cy,label?imageWidth:h*.5)
    }
    if(label){
      const xx=x+slot/2
      if(t[4]===WHITE)txt(label,xx,cy+1.25,scale,t[3],1.2,null,labelWidth)
      else txt(label,xx,cy+1.3,scale,t[1],0,null,labelWidth)
      txt(label,xx,cy,scale,t[4],(style==='sun'&&h>44)?0.65:0,null,labelWidth)
    }
  }
  function shadow(x,y,width){
    oval(x,y-1,width*1.1,width*.32,'rgba(34,26,51,.18)')
    oval(x,y,width*.84,width*.22,'rgba(34,18,42,.32)')
  }
  function bar(x,y,w,h,p,main,shade,light){
    frame(x,y,w,h,'#17162b',1.5)
    rect(x+2,y+2,w-4,h-4,'#474566')
    const n=clamp(p,0,1)*(w-4)
    rect(x+2,y+2,n,h-4,shade);rect(x+2,y+2,n,h-6,main);rect(x+2,y+2,n,Math.max(1,h*.17),light)
  }
  function veil(alpha){rect(0,0,a.W,a.H,'rgba(15,13,40,'+alpha+')')}
  return {rect,line,frame,oval,ring,txt,width,icon,numbers,panel,area,hot,btn,shadow,bar,veil}
}
module.exports={drawKit,INK,CREAM,SUN,WHITE,tones,clamp,timeText,sceneNames,tau}
