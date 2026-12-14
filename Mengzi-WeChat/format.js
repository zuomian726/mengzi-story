'use strict'
// 中文模板也用同一套参数序号，译文可以自由调整词序。
function format(pattern,...values){
  if(!values.length)return String(pattern)
  return String(pattern).replace(/\{(\d+)\}/g,(token,i)=>i<values.length?String(values[i]):token)
}
module.exports={format}
