'use strict'
// 微信小游戏原生入口。首个 Canvas 上屏，后续 Canvas 用作离屏图集。
const {createApp}=require('./app')
const canvas=wx.createCanvas()
function makeCanvas(w,h){
  const screen=wx.createCanvas()
  screen.width=w;screen.height=h
  return screen
}
function size(){
  const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync()
  const w=info.windowWidth,h=info.windowHeight,safe=info.safeArea||{}
  let cap=108
  try{
    const menu=wx.getMenuButtonBoundingClientRect()
    if(menu.left>0&&menu.left<w)cap=w-menu.left+6
  }catch(_){}
  return {w,h,ratio:info.pixelRatio||2,cap,top:safe.top||0,left:safe.left||0,
    right:Math.max(0,w-(safe.right||w)),bottom:Math.max(0,h-(safe.bottom||h))}
}
function bind(input){
  function touch(kind){
    return e=>{
      const list=e.changedTouches||e.touches||[]
      for(let i=0;i<list.length;i++){
        const t=list[i]
        input.pointer(kind,t.identifier==null?i:t.identifier,t.clientX==null?t.pageX:t.clientX,t.clientY==null?t.pageY:t.clientY)
      }
    }
  }
  wx.onTouchStart(touch('down'));wx.onTouchMove(touch('move'));wx.onTouchEnd(touch('up'));wx.onTouchCancel(touch('cancel'))
  wx.onHide(()=>input.visibility(true));wx.onShow(()=>{input.resize();input.visibility(false)})
  if(wx.onWindowResize)wx.onWindowResize(input.resize)
  if(wx.onAudioInterruptionBegin)wx.onAudioInterruptionBegin(()=>input.visibility(true))
  if(wx.onAudioInterruptionEnd)wx.onAudioInterruptionEnd(()=>input.visibility(false))
}
function systemLanguage(){
  for(const method of ['getAppBaseInfo','getSystemInfoSync']){
    try{
      const info=wx[method]&&wx[method]()
      if(info&&info.language)return info.language
    }catch(_){}
  }
  return ''
}
createApp({
  languages:[systemLanguage()],
  wx,canvas,makeCanvas,size,bind,touch:true,
  frame:fn=>requestAnimationFrame(fn),
  read:key=>wx.getStorageSync(key),
  write:(key,value)=>wx.setStorageSync(key,value),
  image:(path,done)=>{
    const im=wx.createImage()
    im.onload=()=>done(im)
    im.onerror=()=>done(null)
    im.src=path
  }
})
