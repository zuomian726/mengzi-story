const fs=require('fs'),path=require('path')
const dir=path.join(__dirname,'../Mengzi-WeChat')
const ids=['format','lang-home','lang-story','lang-data','lang-menu','lang-field','i18n','story','script-data','rooms','team','horde','endless','sim','sprites','sound','icons','draw','interior','field','menu','app']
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
const {languages,translator} = require('../Mengzi-WeChat/i18n')
const loading = `<div class="loading" role="status"><strong>Mengzi Story</strong><span>…</span></div>
<script>
;(()=>{
  const codes=${JSON.stringify(languages.map(([code])=>code))}
  let saved
  try{saved=JSON.parse(localStorage.getItem('mengzi.school.v1')).language}catch(_){}
  const prefs=[new URLSearchParams(location.search).get('lang'),saved,...(navigator.languages||[navigator.language])]
  const lang=prefs.map(v=>String(v||'').split(/[-_]/)[0].toLowerCase()).find(v=>codes.includes(v))||'en'
  document.documentElement.lang=lang==='zh'?'zh-CN':lang
  if(lang==='zh')document.querySelector('.loading strong').textContent='萌子物语'
  document.querySelector('.loading span').textContent=${JSON.stringify(languages.map(([code])=>translator(code)('正在集合…')))}[codes.indexOf(lang)]
})()
</script>`
const splashCSS = `.loading{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;gap:12px;flex-direction:column;color:#fff;font:700 16px system-ui,sans-serif}.loading strong{font-size:clamp(32px,7vw,64px);color:#ffe144;text-shadow:0 4px #b13d26}.loading:after{content:"";margin-top:4px;width:12px;height:12px;background:#ffe144;box-shadow:22px 0 #f47160,-22px 0 #86dcff;animation:pulse 1s alternate infinite}@keyframes pulse{to{transform:translateY(5px)}}@media(prefers-reduced-motion:reduce){.loading:after{animation:none}}`
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="theme-color" content="#201b39"><link rel="icon" href="data:,"><title>萌子物语之一来丧尸了</title><style>*{box-sizing:border-box}html,body{background:#201b39;overflow:hidden;margin:0;width:100%;height:100%;touch-action:none;overscroll-behavior:none}body{padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}canvas{position:fixed;inset:0;display:block;width:100%;height:100%;outline:none;user-select:none;touch-action:none;-webkit-touch-callout:none}'+splashCSS+'</style>'+loading+'<canvas aria-label="Mengzi Story" id="game" tabindex="0"></canvas><script>\n;(()=>{const files='+JSON.stringify(files)+';const modules={},cache={};function require(id){if(!cache[id]){const m=cache[id]={exports:{}};modules[id](m,require)}return cache[id].exports}\n'+scripts+read('web.js')+'\ndocument.querySelector(".loading").remove()\n})();</script></html>'
fs.writeFileSync(path.join(__dirname,'../docs/play/index.html'),html)
console.log('offline HTML',html.length)
