'use strict'

/* 所有音频来自随包文件。微信端每个声音最多建一个实例，浏览器在
 * HTTP(S) 下把短音效解码缓存，直接双击 index.html 时用本地 Audio。 */
const interval = {
  start: 300, click: 72, hit: 128, shoot: 174, pickup: 122, choose: 146,
  swarm: 650, countdown: 350,
  level: 356, dash: 178, heal: 248, special: 300, hurt: 246, boss: 480,
  win: 720, lose: 580, punch: 144, kick: 240, smash: 405, super: 742
}
const soft = { hit: true, shoot: true, pickup: true, special: true }
// 短暂让出命中瞬间，避免击中一群敌人时连招和普通命中叠响。
const impact = { punch: 76, kick: 106, smash: 165, super: 340 }

function createSound(wxOrNull) {
  const wx = wxOrNull && typeof wxOrNull.createInnerAudioContext === 'function' ? wxOrNull : null
  const clips = Object.create(null)
  const songs = Object.create(null)
  const last = Object.create(null)
  let enabled = true, paused = false, wanted = false, destroyed = false
  let track = 'recess', song = null, playing = false, quietUntil = 0, attackUntil = 0
  let web, bus

  function ignore() {}
  function safe(fn) {
    try {
      const result = fn()
      if (result && result.catch) result.catch(ignore)
    } catch (_) { /* 音频设备不可用时仍可继续游戏 */ }
  }

  function unlock() {
    if (wx || destroyed) return
    if (web === undefined) {
      web = null
      if (typeof window !== 'undefined' && window.location &&
          /^https?:$/.test(window.location.protocol) && typeof fetch === 'function') {
        const Context = window.AudioContext || window.webkitAudioContext
        if (Context) safe(() => {
          const ctx = new Context()
          bus = ctx.createGain()
          bus.gain.value = 0.75
          bus.connect(ctx.destination)
          web = ctx
        })
      }
    }
    if (web && (web.state === 'suspended' || web.state === 'interrupted')) {
      safe(() => web.resume())
    }
  }

  function nativeClip(file, loop) {
    let audio
    if (wx) {
      try {
        audio = loop ? wx.createInnerAudioContext() : wx.createInnerAudioContext({ useWebAudioImplement: true })
      } catch (_) {
        audio = wx.createInnerAudioContext()
      }
    } else if (typeof Audio === 'function') {
      audio = new Audio()
      audio.preload = 'auto'
    } else return null
    audio.loop = loop
    audio.volume = loop ? 0.45 : 0.75
    // 旧曲暂停时可能异步收到播放失败。只允许当前曲目的本次播放改变标记。
    let ticket = 0
    const failed = () => { if (loop && song === clip) playing = false }
    const clip = {
      play() {
        const current = ++ticket
        if (!loop) {
          if (wx) { if (audio.paused === false) audio.stop() }
          else if (audio.currentTime > 0) audio.currentTime = 0
        }
        const result = audio.play()
        if (result && result.catch) result.catch(() => { if (ticket === current) failed() })
      },
      pause() { ticket++; audio.pause() },
      stop() {
        ticket++
        if (wx) audio.stop()
        else { audio.pause(); audio.currentTime = 0 }
      },
      release() {
        ticket++
        if (wx) audio.destroy()
        else { audio.pause(); audio.removeAttribute('src'); audio.load() }
      }
    }
    if (wx && audio.onError) audio.onError(failed)
    audio.src = file
    return clip
  }

  function webClip(file) {
    let buffer = null, active = null, fallback = null
    let queued = 0, released = false
    function stop() {
      queued = 0
      if (fallback) safe(() => fallback.stop())
      if (active) {
        const node = active
        active = null
        safe(() => node.stop())
        safe(() => node.disconnect())
      }
    }
    function fire() {
      if (released || !enabled || paused || destroyed) return
      if (fallback) return fallback.play()
      if (!buffer) { queued = Date.now(); return }
      stop()
      const source = web.createBufferSource()
      source.buffer = buffer
      source.connect(bus)
      source.onended = () => {
        if (active === source) active = null
        safe(() => source.disconnect())
      }
      active = source
      source.start()
    }
    function ready(decoded) {
      if (released || destroyed) return
      if (decoded) buffer = decoded
      else safe(() => { fallback = nativeClip(file, false) })
      if (queued && Date.now() - queued < 280) safe(fire)
      queued = 0
    }
    fetch(file).then(response => response.arrayBuffer())
      .then(bytes => web.decodeAudioData(bytes))
      .then(ready, () => ready(null))
    return {
      play: fire,
      stop,
      release() {
        released = true
        stop()
        buffer = null
        if (fallback) fallback.release()
      }
    }
  }

  function syncMusic() {
    if (destroyed) return
    if (wanted && enabled && !paused) {
      if (!playing) safe(() => {
        if (!song) {
          if (!songs[track]) songs[track] = nativeClip('audio/'+track+'.mp3', true)
          song = songs[track]
        }
        if (song) { song.play(); playing = true }
      })
    } else if (song && playing) {
      safe(() => song.pause())
      playing = false
    }
  }

  function releaseMusic() {
    wanted = playing = false
    song = null
    for (const id in songs) {
      const loop = songs[id]
      if (loop) {
        safe(() => loop.stop())
        safe(() => loop.release())
      }
      delete songs[id]
    }
  }

  function silenceEffects() {
    for (const key in clips) {
      if (clips[key]) safe(() => clips[key].stop())
      delete last[key]
    }
    quietUntil = 0
    attackUntil = 0
  }

  function getClip(name) {
    if (!clips[name]) {
      const file = 'audio/' + name + '.wav'
      clips[name] = web ? webClip(file) : nativeClip(file, false)
    }
    return clips[name]
  }

  function play(name) {
    if (!enabled || paused || destroyed) return
    if (name === 'shot') name = 'shoot'
    if (!Object.prototype.hasOwnProperty.call(interval, name)) return
    const now = Date.now()
    if (last[name] != null && now >= last[name] && now - last[name] < interval[name]) return
    if (soft[name] && now < quietUntil && quietUntil - now < 1000) return
    if (impact[name] && name !== 'super' && now < attackUntil && attackUntil - now < 1000) return
    if (name === 'win' || name === 'lose') silenceEffects()
    if (soft[name]) quietUntil = now + 30
    if (impact[name]) {
      attackUntil = now + (name === 'super' ? 286 : 72)
      quietUntil = Math.max(quietUntil, now + impact[name])
    }
    if (name === 'level' || name === 'boss' || name === 'win' || name === 'lose') quietUntil = now + 290
    last[name] = now
    unlock()
    safe(() => {
      const clip = getClip(name)
      if (clip) clip.play()
      // 第一次出招前提前读取约 50 KB 短音效，后续每种只保留一个实例。
      if (name === 'start') for (const key of Object.keys(impact)) getClip(key)
    })
  }

  return {
    play,
    music(on, next='recess') {
      if (destroyed) return
      if (!on) return releaseMusic()
      if (wanted && track === next) return
      // 切低血量曲时保留原曲进度，恢复后从暂停处继续。心跳每次从第一拍开始。
      if (song) {
        if (track === 'pulse') safe(() => song.stop())
        else safe(() => song.pause())
      }
      song = null
      playing = false
      track = next
      wanted = true
      if (enabled && !paused) unlock()
      syncMusic()
    },
    enable(on) {
      if (destroyed) return
      enabled = !!on
      if (!enabled) silenceEffects()
      else if (!paused && (wanted || web)) unlock()
      syncMusic()
    },
    pause(on) {
      if (destroyed) return
      paused = !!on
      if (paused) silenceEffects()
      else if (enabled && (wanted || web)) unlock()
      syncMusic()
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      for (const key in clips) if (clips[key]) safe(() => clips[key].release())
      releaseMusic()
      if (web) safe(() => web.close())
    }
  }
}

module.exports = { createSound }
