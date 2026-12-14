const fs=require('fs'),path=require('path')
const dir=path.join(__dirname,'../Mengzi-WeChat')
const ids=['story','script-data','rooms','team','horde','endless','sim','sprites','sound','icons','draw','interior','field','menu','app']
const files={},read=name=>fs.readFileSync(path.join(name==='web.js'?__dirname:dir,name),'utf8')
for(const folder of ['images','audio']){
  for (const n of fs.readdirSync(path.join(dir,folder)).sort()){
    if(!/\.(mp3|png|wav)$/.test(n))continue
    const rel=folder+'/'+n
    const data=fs.readFileSync(path.join(dir,rel))
    files[rel]='data:'+({'.png':'image/png','.mp3':'audio/mpeg','.wav':'audio/wav'})[path.extname(n)]+';base64,'+data.toString('base64')
  }
}
let scripts=''
for (const id of ids){
  let code=read(id+'.js')
  if(id==='sound')code=code.replace("audio.src = file","audio.src = files[file]").replace("fetch(file)","fetch(files[file])").replace('/^https?:$/.test(window.location.protocol)','/^(https?|file):$/.test(window.location.protocol)')
  scripts+="modules['./"+id+"']=function(module,require){\n"+code+'\n}\n'
}
// Keep the loading message behind the transparent canvas during the initial download.
const loading = `<div class="loading" role="status"><strong>萌子物语</strong>正在集合 · Loading…</div>`
const splashCSS = `.loading{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;gap:12px;flex-direction:column;color:#fff;font:700 16px system-ui,sans-serif}.loading strong{font-size:clamp(32px,7vw,64px);color:#ffe144;text-shadow:0 4px #b13d26}.loading:after{content:"";margin-top:4px;width:12px;height:12px;background:#ffe144;box-shadow:22px 0 #f47160,-22px 0 #86dcff;animation:pulse 1s alternate infinite}@keyframes pulse{to{transform:translateY(5px)}}@media(prefers-reduced-motion:reduce){.loading:after{animation:none}}`
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="theme-color" content="#201b39"><link rel="icon" href="data:,"><title>萌子物语之一来丧尸了</title><style>*{box-sizing:border-box}html,body{background:#201b39;overflow:hidden;margin:0;width:100%;height:100%;touch-action:none;overscroll-behavior:none}body{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}canvas{position:fixed;inset:0;display:block;width:100%;height:100%;outline:none;user-select:none;touch-action:none;-webkit-touch-callout:none}'+splashCSS+'</style>'+loading+'<canvas aria-label="萌子物语之一来丧尸了，按回车开始，C 捏脸，方向键移动，J 手动出招，连续按三次震地，K 或空格冲刺，L 或 E 必杀，P 暂停" id="game" tabindex="0"></canvas><script>\n;(()=>{const files='+JSON.stringify(files)+';const modules={},cache={};function require(id){if(!cache[id]){const m=cache[id]={exports:{}};modules[id](m,require)}return cache[id].exports}\n'+scripts+read('web.js')+'\ndocument.querySelector(".loading").remove()\n})();</script></html>'
fs.writeFileSync(path.join(__dirname,'../docs/play/index.html'),html)
console.log('offline HTML',html.length)
