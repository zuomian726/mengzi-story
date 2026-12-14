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
const url=new URL(location.href)
const keys={
  zh:'回车开始，G 语言，C 捏脸，方向键移动，J 出招，K 冲刺，L 必杀，P 暂停',
  en:'Enter to start, G language, C style, arrows to move, J hit, K dash, L special, P pause',
  ja:'Enter 開始、G 言語、C 着せ替え、矢印で移動、J 攻撃、K ダッシュ、L 必殺技、P 一時停止',
  ko:'Enter 시작, G 언어, C 꾸미기, 방향키 이동, J 공격, K 돌진, L 필살기, P 일시 정지',
  de:'Enter Start, G Sprache, C Stil, Pfeile bewegen, J Hit, K Sprint, L Spezial, P Pause',
  fr:'Entrée pour jouer, G langue, C style, flèches pour bouger, J frappe, K ruée, L spécial, P pause',
  es:'Intro para jugar, G idioma, C estilo, flechas para moverte, J golpe, K impulso, L especial, P pausa',
  pt:'Enter para jogar, G idioma, C estilo, setas para mover, J golpe, K avanço, L especial, P pausa',
  ru:'Enter начать, G язык, C стиль, стрелки для движения, J удар, K рывок, L суперудар, P пауза'
}
function languageChanged(lang,tr){
  document.documentElement.lang=lang==='zh'?'zh-CN':lang
  document.title=lang==='zh'?'萌子物语之一来丧尸了':'Mengzi Story · '+tr('来丧尸了')
  canvas.setAttribute('aria-label',document.title+' · '+keys[lang])
}
function languageSelected(language){
  // 手动切换后刷新页面，避免旧的直达链接覆盖刚选好的语言。
  if(!url.searchParams.has('lang'))return
  if(language)url.searchParams.set('lang',language)
  else url.searchParams.delete('lang')
  try{history.replaceState(null,'',url)}catch(_){}
}
const host={preferredLanguage:url.searchParams.get('lang'),languages:navigator.languages||[navigator.language],
  languageChanged,languageSelected,canvas,makeCanvas,bind,touch,frame:f=>requestAnimationFrame(f),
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
