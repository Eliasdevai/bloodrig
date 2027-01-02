// A floor, somebody you play and somebody against you. Everything about how they move comes from the engine (`rig.live`): this file only
// reads the stick, keeps bodies apart, draws, and acts when a blade is really there.
import { load } from './bloodrig.js'
import { warmUp, createArtist } from './artist.js'
import { createFire } from './fire.js'

const $ = (id) => document.getElementById(id)
const { min, max, hypot, sin, cos, PI, random, abs, atan2 } = Math
const ask = new URLSearchParams(location.search)
const PITCH = +(ask.get('pitch') || 30), SP = sin(PITCH * PI / 180), CP = cos(PITCH * PI / 180)
const floor = $('floor').getContext('2d'), sparks = $('sparks').getContext('2d')

const canvas = $('figures')
const [rig, warm, list] = await Promise.all([load(), warmUp(canvas, new URL('./surfaces.webp', import.meta.url)), fetch('./arena.json').then((r) => r.json())])
const artist = createArtist(canvas, warm)
if (!artist) { $('load').textContent = 'This browser has no WebGL 2, which the figures need.'; throw new Error('no WebGL 2') }

const fire = createFire($('fire'))

for (const [id, first] of [['me', 0], ['foe', 1]]) {
  for (const [i, r] of list.entries()) $(id).add(new Option(r.name, i))
  const wanted = list.findIndex((r) => r.id === ask.get(id))
  $(id).value = wanted < 0 ? first : wanted
}

// ---- somebody ----
function somebody(entry, x, z, yaw) {
  const live = rig.live(entry.recipe), drawn = artist.load(live.figure), h = live.figure.index.height
  const foot = drawn.reach(0, 1).floor, wide = foot ? min(0.34 * h, max(0.15 * h, foot * 0.6)) : 0.34 * h
  live.place(x, z, yaw)
  return { live, drawn, h, wide, blows: live.facts.blows, life: 1, seen: 1, down: 0, wait: 1, still: 0, struck: new Set(), flash: 0, turn: 0, burn: 0, bow: entry.recipe.look?.weapon_r === 'bow', fiery: /dragon|drake|wyvern/.test(entry.id) }
}
let me, foe, zoom = 100, scale = 1
const body = (b) => ({ x: b.live.x, z: b.live.z, wide: b.wide, high: b.h })
async function build() {
  $('load').hidden = false
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
  for (const b of [me, foe]) { b?.live.drop(); b?.drawn.drop() }
  me = foe = undefined
  const a = list[$('me').value], b = list[$('foe').value]
  const one = somebody(a, 0, 0.1, PI / 2), two = somebody(b, 0, -0.1, -PI / 2)
  const gap = (one.h + two.h) * 0.42 + one.wide + two.wide
  one.live.place(-gap / 2, 0.1); two.live.place(gap / 2, -0.1)
  foe = two; me = one
  shots.length = flames.length = 0
  size()
  eye = { x: 0, z: 0 }
  $('load').hidden = true
}
for (const id of ['me', 'foe']) $(id).onchange = () => { build(); $(id).blur() }

// ---- the screen ----
let wide = 0, high = 0, eye = { x: 0, z: 0 }, shake = 0
function size() {
  wide = innerWidth; high = innerHeight
  scale = min(devicePixelRatio || 1, wide * high > 1.2e6 ? 1 : 1.6)
  for (const c of [$('floor'), canvas, $('fire'), $('sparks')]) { c.width = Math.round(wide * scale); c.height = Math.round(high * scale) }
  const tall = max(me?.h ?? 1.75, foe?.h ?? 1.75)
  zoom = min(high * 0.40, wide * (wide < 600 ? 0.40 : 0.50)) / tall * scale * (+ask.get('near') || 1)
}
addEventListener('resize', size)
const onScreen = (x, y, z) => [canvas.width / 2 + (x - eye.x) * zoom, canvas.height * 0.58 - y * CP * zoom + (z - eye.z) * SP * zoom]

// flagstones, drawn once and repeated: laid at an angle, none quite like the other
const TILE = 1024, TURN = Math.SQRT1_2
const stones = (() => {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = c.height = TILE
  let seed = 11
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  g.fillStyle = '#15130f'; g.fillRect(0, 0, TILE, TILE)
  const stone = (x, y, w, h, hue, light, grain) => {
    for (const at of [x, x - TILE]) {
      g.save()
      g.beginPath(); g.roundRect(at + 3, y + 3, w - 6, h - 6, 9); g.clip()
      const f = g.createLinearGradient(at, y, at + w * 0.4, y + h)
      f.addColorStop(0, `hsl(${hue} 10% ${light + 4}%)`); f.addColorStop(1, `hsl(${hue} 9% ${light - 3}%)`)
      g.fillStyle = f; g.fillRect(at, y, w, h)
      for (const [dx, dy, big, tone] of grain) { g.fillStyle = tone; g.beginPath(); g.ellipse(at + dx * w, y + dy * h, big, big * 0.7, dx * 3, 0, 7); g.fill() }
      g.strokeStyle = '#ffffff1c'; g.lineWidth = 3; g.beginPath(); g.moveTo(at + 5, y + h - 9); g.lineTo(at + 5, y + 5); g.lineTo(at + w - 9, y + 5); g.stroke()
      g.strokeStyle = '#00000066'; g.beginPath(); g.moveTo(at + 9, y + h - 5); g.lineTo(at + w - 5, y + h - 5); g.lineTo(at + w - 5, y + 9); g.stroke()
      g.restore()
    }
  }
  for (let y = 0; y < TILE; y += 256) for (let x = 0; x < TILE; x += 256) {
    const grain = Array.from({ length: 260 }, () => [r(), r(), 1 + r() ** 3 * 22, r() > 0.45 ? `rgba(255,240,215,${r() * 0.05})` : `rgba(0,0,0,${r() * 0.14})`])
    const light = 17 + r() * 7, hue = 26 + r() * 16
    // now and then a flag is two halves
    if (r() < 0.22) { stone(x, y, 256, 128, hue, light, grain); stone(x, y + 128, 256, 128, hue, light + 3, grain) } else stone(x, y, 256, 256, hue, light, grain)
  }
  return c
})()
const pattern = floor.createPattern(stones, 'repeat')
const dim = document.createElement('canvas'), dark = dim.getContext('2d')

function ground() {
  const w = canvas.width, h = canvas.height, [ox, oy] = onScreen(0, 0, 0), k = zoom * 4.4 / TILE
  pattern.setTransform(new DOMMatrix([k * TURN, k * TURN * SP, -k * TURN, k * TURN * SP, ox, oy]))
  floor.fillStyle = pattern
  floor.fillRect(0, 0, w, h)
  // a pool of warm light where they are
  const [lx, ly] = [w / 2, h * 0.56], l = floor.createRadialGradient(lx, ly / SP, 0, lx, ly / SP, zoom * 4)
  l.addColorStop(0, '#ffb36a38'); l.addColorStop(1, '#ffb36a00')
  floor.save(); floor.scale(1, SP); floor.globalCompositeOperation = 'lighter'; floor.fillStyle = l; floor.fillRect(0, 0, w, h / SP); floor.restore()
  if (flames.length) {
    const n = flames.length, x = flames.reduce((t, f) => t + f.x, 0) / n, z = flames.reduce((t, f) => t + f.z, 0) / n, [fx, fy] = onScreen(x, 0, z)
    const q = floor.createRadialGradient(fx, fy / SP, 0, fx, fy / SP, zoom * 2.6), a = min(1, n / 60) * (0.5 + random() * 0.1)
    q.addColorStop(0, `rgba(255,120,30,${a})`); q.addColorStop(1, 'rgba(255,90,10,0)')
    floor.save(); floor.scale(1, SP); floor.globalCompositeOperation = 'lighter'; floor.fillStyle = q; floor.fillRect(0, 0, w, h / SP); floor.restore()
  }
  // shadows: every outermost point laid on the floor, away from the lamp; drawn small, so that they are soft
  const s = 4, sw = Math.ceil(w / s), sh = Math.ceil(h / s)
  if (dim.width !== sw || dim.height !== sh) { dim.width = sw; dim.height = sh }
  dark.clearRect(0, 0, sw, sh)
  dark.fillStyle = '#000'
  for (const b of [me, foe]) {
    const { x, z, yaw } = b.live, f = b.drawn.index.light.from, c = cos(yaw), q = sin(yaw)
    dark.beginPath()
    for (const part of b.drawn.outline()) {
      const pts = part.map(([px, py, pz]) => {
        const d = max(0, py) / max(0.5, f[1]) * 0.8, [sx, sy] = onScreen(x + px * c + pz * q - f[0] * d, 0, z - px * q + pz * c - f[2] * d)
        return [sx / s, sy / s]
      })
      for (const [i, p] of around(pts).entries()) i ? dark.lineTo(...p) : dark.moveTo(...p)
      dark.closePath()
    }
    dark.fill()
  }
  floor.globalAlpha = 0.6
  floor.imageSmoothingQuality = 'high'
  floor.drawImage(dim, 0, 0, sw * s, sh * s)
  floor.globalAlpha = 1
  const v = floor.createRadialGradient(w / 2, h * 0.55, min(w, h) * 0.25, w / 2, h * 0.55, hypot(w, h) * 0.6)
  v.addColorStop(0, '#14110e00'); v.addColorStop(1, '#14110ef5')
  floor.fillStyle = v
  floor.fillRect(0, 0, w, h)
}
function around(p) {
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list) => { const o = []; for (const q of list) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (q[1] - o.at(-2)[1]) <= (o.at(-1)[1] - o.at(-2)[1]) * (q[0] - o.at(-2)[0])) o.pop(); o.push(q) } o.pop(); return o }
  return [...half(p), ...half(p.reverse())]
}

// ---- hands ----
const keys = new Set(), KEY = { w: 'up', z: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', q: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', shift: 'run' }
const touch = matchMedia('(pointer: coarse)').matches
$('hint').textContent = touch ? 'Drag to walk, further to run. Steps, turns and blows work at the same time.' : 'WASD or arrows to walk, Shift to run, Space to attack, K to cast.'
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase()
  if (e.target.matches('select')) return
  if (KEY[k]) { keys.add(KEY[k]); e.preventDefault() }
  if (!e.repeat && (k === ' ' || k === 'j')) { e.preventDefault(); wish('attack') }
  if (!e.repeat && k === 'k') wish('cast')
  sound.wake()
})
addEventListener('keyup', (e) => keys.delete(KEY[e.key.toLowerCase()]))
addEventListener('blur', () => keys.clear())
let stick = null
$('floor').addEventListener('pointerdown', (e) => {
  sound.wake()
  if (e.pointerType === 'mouse') return wish('attack')
  if (stick) return
  stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }
  $('floor').setPointerCapture(e.pointerId)
  $('stick').style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`
  $('stick').firstElementChild.style.transform = ''
  $('hint').style.opacity = 0
})
$('floor').addEventListener('pointermove', (e) => {
  if (stick?.id !== e.pointerId) return
  const dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = max(1, hypot(dx, dy) / 56)
  stick.dx = dx / 56 / l; stick.dy = dy / 56 / l
  $('stick').firstElementChild.style.transform = `translate(${stick.dx * 56}px,${stick.dy * 56}px)`
})
for (const n of ['pointerup', 'pointercancel']) $('floor').addEventListener(n, (e) => { if (stick?.id === e.pointerId) { stick = null; $('stick').style.display = 'none' } })
for (const [id, clip] of [['hit', 'attack'], ['cast', 'cast']]) $(id).addEventListener('pointerdown', (e) => { e.preventDefault(); sound.wake(); wish(clip) })
for (const id of ['hit', 'cast']) $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') wish(id === 'hit' ? 'attack' : 'cast') })
for (const id of ['slow', 'calm']) $(id).onclick = () => { $(id).ariaPressed = String($(id).ariaPressed !== 'true'); $(id).blur() }
const on = (id) => $(id).ariaPressed === 'true'
function steer() {
  let x = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0), z = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0)
  const l = hypot(x, z)
  if (l) return { x: x / l, z: z / l, run: keys.has('run') }
  if (!stick) return {}
  const much = hypot(stick.dx, stick.dy)
  if (much < 0.15) return {}
  return { x: stick.dx / much * min(1, much * 1.25), z: stick.dy / much * min(1, much * 1.25), run: much > 0.92 }
}
// a press just before the last blow is over counts
let asked = null
const wish = (clip) => { asked = { clip, left: 0.35 } }

// ---- sounds, made here ----
const sound = (() => {
  let ctx, hiss
  const puff = (from, to, long, loud, kind = 'bandpass') => {
    if (!ctx || ctx.state !== 'running') return
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = hiss; f.type = kind; f.Q.value = 1.2
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + long * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + long)
    s.connect(f).connect(g).connect(ctx.destination); s.start(t, random()); s.stop(t + long)
  }
  const thump = (f, long, loud) => {
    if (!ctx || ctx.state !== 'running') return
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.35, t + long)
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long)
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + long)
  }
  return {
    wake() {
      if (!ctx) {
        ctx = new AudioContext()
        hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
        const d = hiss.getChannelData(0)
        for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1
      }
      if (ctx.state === 'suspended') ctx.resume()
    },
    step: (h) => puff(260 / h, 90 / h, 0.07, 0.10, 'lowpass'),
    swing: (h) => puff(700 / h ** 0.5, 2200 / h ** 0.5, 0.17, 0.16),
    hit: (h) => { thump(150 / h ** 0.5, 0.20, 0.5); puff(3200, 500, 0.11, 0.35) },
    roar: (h) => puff(500 / h ** 0.4, 160 / h ** 0.4, 0.45, 0.22, 'lowpass'),
    string: () => { thump(310, 0.09, 0.22); puff(2600, 900, 0.16, 0.16) },
    bolt: () => puff(900, 3200, 0.3, 0.12),
  }
})()

// ---- blows ----
const bits = [], words = [], shots = [], flames = []
function lands(by, to, at, power) {
  const dead = (to.life -= power) <= 0
  const dx = to.live.x - by.live.x, dz = to.live.z - by.live.z
  to.live.struck(dx, dz, power * 2.6, dead)
  if (dead) { to.life = 0; to.down = 2.6 }
  // for a moment everything holds its breath: that is what makes a blow heavy
  by.still = to.still = dead ? 0.12 : 0.07
  to.flash = 1
  shake = max(shake, dead ? 1 : 0.55)
  sound.hit(to.h)
  const l = hypot(dx, dz) || 1
  for (let i = 0; i < 22; i++) {
    const a = atan2(dz / l, dx / l) + (random() - 0.5) * 2.4, v = (1.2 + random() * 3.4) * to.h
    bits.push({ x: at[0], y: at[1], z: at[2], vx: cos(a) * v, vz: sin(a) * v, vy: (0.4 + random() * 2.2) * to.h, left: 0.25 + random() * 0.35, big: 1 + random() * 2 })
  }
  words.push({ x: at[0], y: at[1] + 0.25 * to.h, z: at[2], text: Math.round(power * 100), left: 0.8 })
}
function fights(b, to, dt) {
  const clip = b.doing
  if (!clip || !b.live.busy) { b.doing = null; return }
  if (b.blows[clip] && !b.blows[clip].far && !b.struck.has(to) && to.life > 0) {
    const at = b.live.touches(body(to))
    if (at) { b.struck.add(to); lands(b, to, at, clip === 'attack' ? 0.17 : 0.26) }
  }
}
function begins(b, to, clip) {
  if (clip === 'cast' && b.fiery) {
    const { x, z, yaw } = b.live, there = to.life > 0 ? [to.live.x, to.h * 0.6, to.live.z] : [x + sin(yaw) * b.h * 1.6, 0.3 * b.h, z + cos(yaw) * b.h * 1.6]
    if (!b.live.breathe(there, 1.3)) return false
    b.doing = 'breath'
    return true
  }
  if (!b.blows[clip]) clip = 'attack'
  const fact = b.blows[clip]
  if (!fact) return false
  const dx = to.live.x - b.live.x, dz = to.live.z - b.live.z, far = hypot(dx, dz)
  const off = abs(((atan2(dx, dz) - b.live.yaw + PI * 5) % (PI * 2)) - PI)
  const near = fact.far ? far < 9 * b.h : far < fact.reach * 2.1 + to.wide
  if (!b.live.does(clip, to.life > 0 && near && (off < 2.1 || far < fact.reach) ? body(to) : undefined)) return false
  b.doing = clip
  b.struck.clear()
  return true
}
function looses(b, to) {
  if (b.doing === 'breath') return
  const { yaw, mouth } = b.live, v = 5.5 * b.h ** 0.5
  // it flies to whom it was meant for, if that is more or less ahead
  const to_ = atan2(to.live.x - b.live.x, to.live.z - b.live.z), off = ((to_ - yaw + PI * 5) % (PI * 2)) - PI, way = abs(off) < 0.6 ? to_ : yaw
  if (b.bow) {
    // aimed at the chest, a little up for the way it falls
    let from = b.tip ?? mouth
    // somebody right before the bow is not behind the arrow
    const room = hypot(to.live.x - b.live.x, to.live.z - b.live.z) - to.wide, reach = hypot(from[0] - b.live.x, from[2] - b.live.z)
    if (abs(off) < 0.6 && reach > room) { const k = max(0.1, room / reach) * 0.95; from = [b.live.x + (from[0] - b.live.x) * k, from[1], b.live.z + (from[2] - b.live.z) * k] }
    const goal = [to.live.x, to.h * 0.58, to.live.z], far = max(0.05, hypot(goal[0] - from[0], goal[2] - from[2]) - to.wide * 0.5), fast = 13 * b.h ** 0.5, t = far / fast
    const aim = abs(off) < 0.6 ? atan2(goal[0] - from[0], goal[2] - from[2]) : way
    const rise = abs(off) < 0.6 ? max(-0.35 * fast, min(0.35 * fast, (goal[1] - from[1]) / t + 4.9 * t)) : 0.6
    shots.push({ by: b, to, arrow: true, long: 0.42 * b.h, x: from[0], y: from[1], z: from[2], vx: sin(aim) * fast, vy: rise, vz: cos(aim) * fast, left: 2.5 })
    return sound.string()
  }
  shots.push({ by: b, to, x: mouth[0], y: min(mouth[1], to.h * 0.8), z: mouth[2], vy: 0, vx: sin(way) * v, vz: cos(way) * v, left: 1.6 })
  sound.bolt()
}

// fire: it leaves the mouth fast and narrow, is slowed down by the air, swells, rises and cools to smoke
function breathes(b, to, dt) {
  const [x, y, z] = b.live.mouth, a = b.live.ahead, h = b.h
  b.flow = (b.flow ?? 0) + dt * 95
  for (; b.flow > 1; b.flow--) {
    const v = (3.6 + random() * 2.2) * h ** 0.75, s = 0.17, back = random() * dt
    const vx = (a[0] + (random() - 0.5) * s) * v, vy = (a[1] + (random() - 0.5) * s) * v, vz = (a[2] + (random() - 0.5) * s) * v
    flames.push({ x: x + vx * back, y: y + vy * back, z: z + vz * back, vx, vy, vz, age: 0, long: 0.45 + random() * 0.45, big: (0.03 + random() * 0.025) * h, grows: (0.20 + random() * 0.20) * h, seed: random(), hot: random() * 0.2 })
  }
  if (random() < dt * 30) bits.push({ x, y, z, vx: a[0] * 4 * h ** 0.7 + random() - 0.5, vy: a[1] * 4 * h ** 0.7 + random() * 2, vz: a[2] * 4 * h ** 0.7 + random() - 0.5, left: 0.5 + random() * 0.5, big: 1 + random() })
  // who stands in it burns
  const dx = to.live.x - x, dz = to.live.z - z, far = hypot(dx, dz), off = far > 0.01 ? (dx * a[0] + dz * a[2]) / far / (hypot(a[0], a[2]) || 1) : 1
  b.burn -= dt
  if (to.life > 0 && b.burn <= 0 && far < 2.2 * h && (off > 0.93 || far < to.wide * 2)) {
    b.burn = 0.34
    const dead = (to.life -= 0.07) <= 0
    to.live.struck(dx, dz, 0.15, dead)
    if (dead) { to.life = 0; to.down = 2.6 }
    words.push({ x: to.live.x, y: to.h, z: to.live.z, text: 7, left: 0.7 })
  }
}
const burning = () => fire?.draw(flames.map((f) => {
  const t = f.age / f.long, [x, y] = onScreen(f.x, f.y, f.z), k = 0.55 / f.grows
  return [x, y, (f.big + f.grows * t ** 0.75) * zoom, t, f.vx * k * 0.12, (-f.vy * CP + f.vz * SP) * k * 0.12, f.seed, f.hot]
}), clock)

// ---- time ----
function think(dt) {
  if (on('calm') || me.life <= 0 || foe.live.busy) return {}
  const dx = me.live.x - foe.live.x, dz = me.live.z - foe.live.z, far = hypot(dx, dz), blow = foe.blows.attack
  const want = (blow?.far ? 3.2 * foe.h : (blow?.reach ?? 1) * 1.05) + me.wide
  foe.wait -= dt
  if (foe.fiery && far > want * 0.9 && far < 1.9 * foe.h && foe.wait <= 0 && random() < 0.6) { if (begins(foe, me, 'cast')) foe.wait = 2 + random() * 1.5; return {} }
  if (far < want * 1.25 && foe.wait <= 0) { if (begins(foe, me, 'attack')) foe.wait = 1.1 + random() * 1.3; return {} }
  if (far > want * 1.1) return { x: dx / far * 0.9, z: dz / far * 0.9, run: far > want * 4 }
  // around you, while it waits for its chance
  if (random() < dt * 0.7) foe.turn = [-1, 0, 1][Math.floor(random() * 3)]
  return { x: (-dz / far * foe.turn + dx / far * 0.15) * 0.55, z: (dx / far * foe.turn + dz / far * 0.15) * 0.55 }
}
function lives(b, to, go, dt) {
  if (b.still > 0) { b.still -= dt; dt *= 0.04 }
  const told = b.live.tick(dt, b.life > 0 ? go : {})
  b.drawn.pose(b.live.bones)
  if (told.step) sound.step(b.h)
  if (told.swing) sound.swing(b.h)
  // where the point of the arrow is, for the moment it leaves
  if (b.bow) {
    const { mouth: m, ahead: a } = b.live, l = hypot(...a) || 1, long = 0.42 * b.h
    if (told.nocked) b.tip = m.map((v, i) => v - a[i] + a[i] / l * long)
  }
  if (told.loose) looses(b, to)
  if (told.breath) { breathes(b, to, dt); shake = max(shake, 0.12); if (random() < dt * 12) sound.roar(b.h) }
  fights(b, to, dt)
  b.flash = max(0, b.flash - dt * 6)
  b.seen += (b.life - b.seen) * min(1, dt * 7)
  if (b.down > 0 && (b.down -= dt) <= 0) { b.life = 1; b.live.rises() }
}
function step(raw) {
  const dt = raw * (on('slow') ? 0.2 : 1)
  clock += dt
  if (asked) { if (me.life > 0 && begins(me, foe, asked.clip)) asked = null; else if ((asked.left -= dt) <= 0) asked = null }
  const go = steer()
  if (go.x || go.z) $('hint').style.opacity = 0
  lives(me, foe, go, dt)
  lives(foe, me, think(dt), dt)
  // two bodies are never in one place
  const dx = foe.live.x - me.live.x, dz = foe.live.z - me.live.z, d = hypot(dx, dz) || 0.01, gap = (me.wide + foe.wide) * 0.95 - d
  if (gap > 0 && me.life > 0 && foe.life > 0) {
    const a = foe.h / (me.h + foe.h), k = min(1, dt * 14) * gap / d
    me.live.place(me.live.x - dx * k * a, me.live.z - dz * k * a)
    foe.live.place(foe.live.x + dx * k * (1 - a), foe.live.z + dz * k * (1 - a))
  }
  for (const s of shots) {
    if (s.stuck) { s.left -= dt; continue }
    s.left -= dt
    // an arrow is through somebody in less than a picture: it goes in small steps
    for (let n = s.arrow ? 6 : 1, k = 0; k < n && !s.stuck; k++) {
      const d = dt / n
      s.x += s.vx * d; s.y += s.vy * d; s.z += s.vz * d
      if (!s.arrow) continue
      s.vy -= 9.8 * d
      if (s.to.life > 0 && hypot(s.x - s.to.live.x, s.z - s.to.live.z) < s.to.wide * 0.8 && s.y > 0 && s.y < s.to.h) {
        // it stays in whom it hit, and goes along
        lands(s.by, s.to, [s.x, s.y, s.z], 0.15)
        const c = cos(s.to.live.yaw), q = sin(s.to.live.yaw), turn = (x, z) => [x * c - z * q, x * q + z * c]
        s.at = turn(s.x - s.to.live.x, s.z - s.to.live.z); s.way = turn(s.vx, s.vz); s.stuck = s.to; s.left = 4
      } else if (s.y <= 0.02) { s.y = 0.02; s.stuck = 'floor'; s.left = 5 }
    }
    if (s.arrow) {
      continue
    }
    if (s.to.life > 0 && hypot(s.x - s.to.live.x, s.z - s.to.live.z) < s.to.wide) { s.left = 0; lands(s.by, s.to, [s.x, s.y, s.z], 0.15) }
  }
  for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vy -= 9.8 * dt; b.left -= dt; if (b.y < 0) { b.y = 0; b.vy *= -0.4; b.vx *= 0.5; b.vz *= 0.5 } }
  for (const w of words) { w.y += dt * 0.6; w.left -= dt }
  for (const f of flames) {
    const slow = Math.exp(-dt * 2.2)
    f.vx *= slow; f.vy = f.vy * slow + 2.6 * dt; f.vz *= slow
    f.x += f.vx * dt; f.y = max(0.03, f.y + f.vy * dt); f.z += f.vz * dt
    f.age += dt
  }
  for (let i = flames.length; i--;) if (flames[i].age >= flames[i].long) flames.splice(i, 1)
  for (const l of [shots, bits, words]) for (let i = l.length; i--;) if (l[i].left <= 0) l.splice(i, 1)
  const k = 1 - Math.exp(-dt * 4), w = d < 5 * me.h ? 0.5 : 0
  eye.x += (me.live.x + dx * w - eye.x) * k; eye.z += (me.live.z + dz * w - eye.z) * k
  shake = max(0, shake - raw * 5)
}

/** An arrow with its point at `at`: shaft, steel, three feathers, and a streak of air behind it while it flies. */
function arrow(g, at, way, long, seen, flies) {
  const l = hypot(...way) || 1, d = way.map((v) => v / l), on = (k) => onScreen(at[0] - d[0] * k, at[1] - d[1] * k, at[2] - d[2] * k)
  const [x, y] = on(0), [u, v] = on(long), n = hypot(x - u, y - v) || 1, ax = (x - u) / n, ay = (y - v) / n, w = max(1.4, long * zoom * 0.028)
  g.save()
  g.globalAlpha = seen; g.lineCap = 'round'
  if (flies) {
    const [p, q] = on(long * 3.2), f = g.createLinearGradient(u, v, p, q)
    f.addColorStop(0, '#ffffff59'); f.addColorStop(1, '#ffffff00')
    g.strokeStyle = f; g.lineWidth = w; g.beginPath(); g.moveTo(u, v); g.lineTo(p, q); g.stroke()
  }
  g.strokeStyle = '#2b1a0e'; g.lineWidth = w * 1.9; g.beginPath(); g.moveTo(u, v); g.lineTo(x, y); g.stroke()
  g.strokeStyle = '#c89a62'; g.lineWidth = w; g.beginPath(); g.moveTo(u, v); g.lineTo(x, y); g.stroke()
  const at2 = (k, side) => [x - ax * k - ay * side, y - ay * k + ax * side]
  const shape = (fill, ...p) => { g.fillStyle = fill; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fill() }
  shape('#dfe6ee', at2(-w * 3.2, 0), at2(w * 2.4, w * 1.9), at2(w * 1.2, 0)); shape('#8e99a6', at2(-w * 3.2, 0), at2(w * 2.4, -w * 1.9), at2(w * 1.2, 0))
  for (const side of [1, -1]) shape(side > 0 ? '#f3efe6' : '#c9402f', at2(n, 0), at2(n + w * 2, w * 2.3 * side), at2(n - w * 5, w * 2.3 * side), at2(n - w * 8, 0))
  g.restore()
}

let count = 0, clock = 0
function draw() {
  const was = { ...eye }
  eye.x += sin(count * 2.3) * shake * 0.02; eye.z += cos(count * 1.7) * shake * 0.02
  ground()
  artist.clear()
  count++
  const order = [me, foe].sort((a, b) => a.live.z - b.live.z)
  for (const [i, b] of order.entries()) {
    const look = { zoom, yaw: -b.live.yaw * 180 / PI, pitch: PITCH }, cut = b.drawn.box(0, look), [fx, fy] = onScreen(b.live.x, 0, b.live.z)
    const x = Math.round(fx), y = Math.round(fy)
    if (x + cut.left > canvas.width || x + cut.left + cut.wide < 0 || y + cut.top > canvas.height || y + cut.top + cut.high < 0) continue
    b.drawn.draw({ from: 0 }, look, { x: x + cut.left, y: y + cut.top, wide: cut.wide, high: cut.high, footX: -cut.left, footY: -cut.top }, { quick: true, anew: (count + i * 3) % 6 === 0, over: true })
  }
  const g = sparks
  g.clearRect(0, 0, canvas.width, canvas.height)
  burning()
  g.globalCompositeOperation = 'lighter'
  for (const s of shots) {
    if (s.arrow) continue
    const [x, y] = onScreen(s.x, s.y, s.z), r = 0.16 * s.by.h * zoom, f = g.createRadialGradient(x, y, 0, x, y, r * 2)
    f.addColorStop(0, '#fff'); f.addColorStop(0.25, '#ffd08a'); f.addColorStop(1, '#ff6a1f00')
    g.fillStyle = f; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4)
  }
  g.globalCompositeOperation = 'source-over'
  for (const s of shots) {
    if (!s.arrow) continue
    let at = [s.x, s.y, s.z], way = [s.vx, s.vy, s.vz]
    if (s.stuck && s.stuck !== 'floor') {
      if (s.stuck.life <= 0) continue
      const { x, z, yaw } = s.stuck.live, c = cos(yaw), q = sin(yaw)
      at = [x + s.at[0] * c + s.at[1] * q, s.y, z - s.at[0] * q + s.at[1] * c]; way = [s.way[0] * c + s.way[1] * q, s.vy, -s.way[0] * q + s.way[1] * c]
    }
    arrow(g, at, way, s.long, min(1, s.left * 2), !s.stuck)
  }
  g.globalCompositeOperation = 'lighter'
  for (const b of bits) {
    const [x, y] = onScreen(b.x, b.y, b.z), [u, v] = onScreen(b.x - b.vx * 0.025, b.y - b.vy * 0.025, b.z - b.vz * 0.025)
    g.strokeStyle = `hsl(${20 + b.left * 60} 100% ${50 + b.left * 50}%)`; g.globalAlpha = min(1, b.left * 4); g.lineWidth = b.big * scale
    g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke()
  }
  g.globalAlpha = 1
  g.globalCompositeOperation = 'source-over'
  g.textAlign = 'center'; g.font = `600 ${18 * scale}px system-ui`; g.lineWidth = 4 * scale
  for (const w of words) { const [x, y] = onScreen(w.x, w.y, w.z); g.globalAlpha = min(1, w.left * 3); g.strokeStyle = '#000a'; g.fillStyle = '#ffe6b8'; g.strokeText(w.text, x, y); g.fillText(w.text, x, y) }
  g.globalAlpha = 1
  for (const b of [me, foe]) {
    const [x, y] = onScreen(b.live.x, b.h * 1.14, b.live.z), w = 76 * scale, t = 6 * scale
    g.fillStyle = '#000a'; g.fillRect(x - w / 2 - scale, y - scale, w + 2 * scale, t + 2 * scale)
    g.fillStyle = '#ffe6b8'; g.fillRect(x - w / 2, y, w * b.seen, t)
    g.fillStyle = b === me ? '#7fc77a' : '#d9503c'; g.fillRect(x - w / 2, y, w * max(0, b.life), t)
  }
  Object.assign(eye, was)
}

await build()
// for looking at it in a test: the same picture every time
if (ask.has('test')) window.arena = { get me() { return me }, get foe() { return foe }, step, draw, keys, wish, lands }
else {
  let last = performance.now()
  const loop = (now) => {
    const dt = min(0.05, (now - last) / 1000)
    last = now
    if (me && foe && dt > 0) { step(dt); draw() }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
