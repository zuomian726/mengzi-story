'use strict'
const {format}=require('./format')
const languages=[
  ['zh','简体中文'],['en','English'],['ja','日本語'],['ko','한국어'],['de','Deutsch'],
  ['fr','Français'],['es','Español'],['pt','Português'],['ru','Русский']
]
const codes=languages.map(item=>item[0])
// 词条以中文原文为键。每行依次为英语、日语、韩语、德语、法语、西语、葡语、俄语。
const strings=Object.assign(Object.create(null),require('./lang-home'),require('./lang-story'),
  require('./lang-data'),require('./lang-menu'),require('./lang-field'))
function matchLanguage(value){
  const lang=String(value||'').trim().toLowerCase().split(/[-_]/)[0]
  return codes.includes(lang)?lang:''
}
function localeOf(preferences){
  // 无系统信息的旧宿主沿用中文。未提供译文的系统语言与介绍页一样回退到英文。
  const list=Array.isArray(preferences)?preferences:[preferences]
  return list.map(matchLanguage).find(Boolean)||(list.some(Boolean)?'en':'zh')
}
function translator(lang){
  const index=codes.indexOf(lang)-1
  if(index<0)return format
  const lookup=key=>typeof key==='string'&&strings[key]?strings[key][index]:key
  return function translate(key,...args){
    const text=lookup(key)
    return args.length?format(text,...args.map(lookup)):String(text)
  }
}
module.exports={languages,matchLanguage,localeOf,translator}
