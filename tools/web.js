const canvas=document.getElementById('game')
const touch=!!navigator.maxTouchPoints
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function bind(input){
  const pointer=(kind,e)=>{
    if(kind==='down'){try{canvas.setPointerCapture(e.pointerId)}catch(_){}}
    const r=canvas.getBoundingClientRect()
    input.pointer(kind,e.pointerId,e.clientX-r.left,e.clientY-r.top)
    if(e.cancelable)e.preventDefault()
  }
  for(const type of ['down','move','up','cancel'])canvas.addEventListener('pointer'+type,e=>pointer(type,e))
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  window.addEventListener('resize',input.resize)
  window.addEventListener('blur',()=>input.visibility(true))
  window.addEventListener('focus',()=>input.visibility(false))
  document.addEventListener('visibilitychange',()=>input.visibility(document.hidden))
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(/^(Space|Arrow|Enter|Escape)/.test(e.code))e.preventDefault()
    input.key(e.code,type==='keydown',e.repeat)
  })
}
const host={canvas,makeCanvas,bind,touch,frame:f=>requestAnimationFrame(f),
  resolve:src=>files[src],
  read:key=>localStorage.getItem(key),write:(key,v)=>localStorage.setItem(key,v),
  cursor:b=>canvas.style.cursor=b?'pointer':'default',
  image:(src,done)=>{const img=new Image();img.onload=()=>done(img);img.onerror=()=>done(null);img.src=files[src]},
  size:()=>{
    const r=canvas.getBoundingClientRect(),cs=getComputedStyle(document.body)
    return {w:r.width,h:r.height,ratio:devicePixelRatio||1,
      left:parseFloat(cs.paddingLeft),right:parseFloat(cs.paddingRight),top:parseFloat(cs.paddingTop),bottom:parseFloat(cs.paddingBottom)}
  }
}
if(document.fullscreenEnabled&&canvas.requestFullscreen)host.fullscreen=()=>{
  const action=document.fullscreenElement?document.exitFullscreen():canvas.requestFullscreen()
  if(action&&action.catch)action.catch(()=>{})
}
require('./app').createApp(host)
