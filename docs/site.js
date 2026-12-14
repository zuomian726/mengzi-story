'use strict'
const $ = selector => document.querySelector(selector)
const all = selector => document.querySelectorAll(selector)
const url = new URL(location.href)
let saved
try { saved = JSON.parse(localStorage.getItem('mengzi.school.v1')).language } catch (_) {}
const lang = [url.searchParams.get('lang'), saved, ...(navigator.languages || [navigator.language]), 'en']
  .map(l => String(l || '').split(/[-_]/)[0].toLowerCase())
  .find(code => Object.hasOwn(translations,code))
const t = translations[lang]
const gameUrl = location.protocol === 'file:' ? 'play/index.html' : 'play/'
all('a[href="play/"]').forEach(a => { a.href = gameUrl + '?lang=' + lang })
const el = (tag,text) => {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  return node
}

document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang
document.title = lang === 'zh' ? t.title : 'Mengzi Story · ' + t.title
all('[data-text]').forEach(node => { node.textContent = t[node.dataset.text] })
for (const [code, l] of Object.entries(translations)) {
  const a = el('a',l.language)
  a.href = '?lang=' + code + location.hash
  a.lang = a.hreflang = code
  if (code === lang) a.setAttribute('aria-current','page')
  $('#languages').append(a)
}
for (const [index,n] of [8,24,12].entries()) {
  const stat = el('div')
  stat.className = 'stat'
  stat.append(el('b',n), t.stats[index])
  $('#stats').append(stat)
}
const keys = ['Enter','WASD / ↑←↓→','J × 3','K / Space','L / E','1 / 2 / 3','P / Esc','M']
keys.forEach((key,i) => {
  const row = el('div'), dd = el('dd')
  dd.append(el('kbd',key))
  row.append(el('dt',t.keys[i]),dd)
  $('#keys').append(row)
})

const film = $('#film')
function movie(play) {
  $('#poster').hidden = true
  film.hidden = false
  if (play) film.play().catch(() => { film.controls = true })
}
$('#poster').onclick = () => movie(true)
film.addEventListener('ended', () => {
  film.hidden = true
  $('#poster').hidden = false
})


const viewer = $('#viewer')
const large = $('#large')
let current = 0, group = 0
const pad = n => String(n).padStart(2,'0')
const shot = n => 'media/shots/' + pad(n+1) + '.png'
const label = n => t.albums[Math.floor(n/12)] + ' · ' + pad(n+1) + ' / 48'

function gallery(first) {
  group = (first+48)%48
  $('#counter').textContent = pad(group+1) + '–' + pad(group+6) + ' / 48'
  $('#shots').replaceChildren()
  all('#tabs button').forEach((tab,i) => tab.setAttribute('aria-pressed',String(i===Math.floor(group/12))))
  for (let i=group; i<group+6; i++) {
    const button = el('button'), img = el('img')
    img.src = 'media/thumbs/' + pad(i+1) + '.webp'
    img.loading = 'lazy'
    img.alt = label(i)
    img.width = 1280
    img.height = 720
    button.append(img,el('span',pad(i+1)))
    button.onclick = () => show(i)
    $('#shots').append(button)
  }
}

function show(n) {
  const qr = n === -1
  current = n
  large.alt = $('#caption').textContent = qr ? t.wechat : label(n)
  large.src = qr ? 'media/wechat.jpg' : shot(n)
  all('dialog [data-step]').forEach(b => { b.hidden = qr })
  film.pause()
  if (!viewer.open) viewer.showModal()
}

for (const [i,name] of t.albums.entries()) {
  const button = el('button',name)
  button.onclick = () => gallery(i*12)
  $('#tabs').append(button)
}
function advance(delta) {
  if (!viewer.open) gallery(group+delta*6)
  else if (current !== -1) show((current+48+delta)%48)
}
all('[data-step]').forEach(button => {
  const delta = Number(button.dataset.step)
  button.setAttribute('aria-label',t.nav[delta<0 ? 0 : 1])
  button.onclick = () => advance(delta)
})
$('#close').setAttribute('aria-label',t.nav[2])
$('#close').onclick = () => viewer.close()
viewer.onclick = e => {
  const box = viewer.getBoundingClientRect()
  if (e.target === viewer && (e.clientY < box.top || e.clientX < box.left || e.clientX > box.right || e.clientY > box.bottom)) viewer.close()
}
viewer.onkeydown = e => {
  if (e.key === 'ArrowRight') advance(1)
  if (e.key === 'ArrowLeft') advance(-1)
}
viewer.onclose = () => {
  if (location.hash === '#wechat') history.replaceState(null,'',location.pathname+location.search)
  if (location.hash.startsWith('#shot-')) history.replaceState(null,'',location.pathname+location.search+'#album')
}
all('.code,.zoom,.scanNow').forEach(a => {
  a.setAttribute('aria-label',t.nav[3]+' · '+t.wechat)
  a.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault()
    show(-1)
  }
})
function followLink() {
  const selected = Number(location.hash.match(/^#shot-(\d+)$/)?.[1]) - 1
  if (Number.isInteger(selected) && selected>=0 && selected<48) {
    gallery(Math.floor(selected/6)*6)
    $('#album').scrollIntoView()
    show(selected)
    return
  }
  if (location.hash === '#wechat') show(-1)
  else if (viewer.open) viewer.close()
  if (location.hash === '#movie') movie(false)
}
gallery(0)
followLink()
window.addEventListener('hashchange',followLink)
