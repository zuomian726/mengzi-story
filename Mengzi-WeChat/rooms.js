'use strict'

const names = { yard: '操场', class: '一班教室', hall: '教学楼走廊', library: '图书室', lab: '实验室', music: '音乐教室' }
const indoor = { left: -480, right: 480, top: -250, bottom: 250 }
const yard = { left: -720, right: 720, top: -110, bottom: 650 }
const direction = { north: [0, -1], east: [1, 0], south: [0, 1], west: [-1, 0] }

function length(x, y) { return Math.sqrt(x * x + y * y) }
function distance(a, b) { return length(a.x - b.x, a.y - b.y) }

function createRooms(bounds) {
  const map = {}
  for (const key in names) {
    const b = key === 'yard' ? bounds || yard : indoor
    const cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2
    const exits = []
    function door(x, y, to, dir) {
      exits.push({ x: x, y: y, to: to, dir: dir, r: 42 })
    }
    if (key === 'yard' || key === 'hall') {
      door(cx, b.top, 'class', 'north')
      door(b.right, cy, 'library', 'east')
      door(cx, b.bottom, 'lab', 'south')
      door(b.left, cy, 'music', 'west')
    } else {
      door(cx, b.top, 'hall', 'north')
      door(cx, b.bottom, 'yard', 'south')
    }
    map[key] = { bounds: b, exits: exits }
  }
  // 把落点放在配对出口的内侧，避免落地时立刻触发回程。
  for (const key in map) {
    for (const d of map[key].exits) {
      const back = map[d.to].exits.find(e => e.to === key)
      d.arrival = {
        x: back.x - 96 * direction[back.dir][0],
        y: back.y - 96 * direction[back.dir][1]
      }
    }
  }
  return map
}

// 校园有操场、走廊两个枢纽，任意两处最多过两扇门。比较实际步行距离。
function route(map, from, actor, target) {
  if (from === target.scene) return { exit: null, cost: distance(actor, target) }
  let best = Infinity, exit = null
  for (const a of map[from].exits) {
    const cost = distance(actor, a) + 58
    if (a.to === target.scene) {
      const total = cost + distance(a.arrival, target)
      if (total < best) { best = total; exit = a }
    } else {
      for (const b of map[a.to].exits) {
        if (b.to !== target.scene) continue
        const total = cost + distance(a.arrival, b) + 58 + distance(b.arrival, target)
        if (total < best) { best = total; exit = a }
      }
    }
  }
  return { exit: exit, cost: best }
}

// 桌面 116 × 48。用脚底的 16 × 10 小矩形判断，脚底中心比角色中心低 17。
const desks = []
const corners = []
for (let x = -240; x <= 240; x += 480) {
  for (let y = -100; y <= 100; y += 200) {
    const box = { x: x, y: y, left: x - 66, right: x + 66, top: y - 46, bottom: y + 12 }
    desks.push(box)
    for (const px of [box.left - 7, box.right + 7]) {
      for (const py of [box.top - 7, box.bottom + 7]) corners.push({ x: px, y: py })
    }
  }
}

function resolveDesk(actor) {
  for (let i = 0; i < desks.length; i++) {
    const b = desks[i]
    if (actor.x <= b.left || actor.x >= b.right || actor.y <= b.top || actor.y >= b.bottom) continue
    const left = actor.x - b.left, right = b.right - actor.x
    const top = actor.y - b.top, bottom = b.bottom - actor.y
    const m = Math.min(left, right, top, bottom)
    if (m === left) actor.x = b.left
    else if (m === right) actor.x = b.right
    else if (m === top) actor.y = b.top
    else actor.y = b.bottom
  }
}

function clear(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y
  for (let i = 0; i < desks.length; i++) {
    const r = desks[i]
    if ((a.x <= r.left && b.x <= r.left) || (a.x >= r.right && b.x >= r.right) ||
        (a.y <= r.top && b.y <= r.top) || (a.y >= r.bottom && b.y >= r.bottom)) continue
    if (!dx || !dy) return false
    const x0 = (r.left - a.x) / dx, x1 = (r.right - a.x) / dx
    const y0 = (r.top - a.y) / dy, y1 = (r.bottom - a.y) / dy
    if (Math.max(0, Math.min(x0, x1), Math.min(y0, y1)) < Math.min(1, Math.max(x0, x1), Math.max(y0, y1))) return false
  }
  return true
}

// 预计算桌角之间的最短路。只有视线被桌子挡住时才查找绕行拐点。
const paths = corners.map(a => corners.map(b => clear(a, b) ? distance(a, b) : Infinity))
for (let k = 0; k < corners.length; k++) {
  for (let i = 0; i < corners.length; i++) {
    for (let j = 0; j < corners.length; j++) paths[i][j] = Math.min(paths[i][j], paths[i][k] + paths[k][j])
  }
}
const remaining = []
function waypoint(origin, target) {
  if (clear(origin, target)) return target
  let best = Infinity, next = target
  for (let j = 0; j < corners.length; j++) {
    remaining[j] = clear(corners[j], target) ? distance(corners[j], target) : Infinity
  }
  for (let i = 0; i < corners.length; i++) {
    if (!clear(origin, corners[i])) continue
    const start = distance(origin, corners[i])
    if (start < 4) continue
    for (let j = 0; j < corners.length; j++) {
      const cost = start + paths[i][j] + remaining[j]
      if (cost < best) { best = cost; next = corners[i] }
    }
  }
  return next
}
module.exports = { names: names, createRooms: createRooms, route: route, resolveDesk: resolveDesk, waypoint: waypoint, desks: desks }
