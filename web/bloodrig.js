// bloodrig in a web page or game: recipes to models and pictures, without a server. Needs bloodrig.wasm beside it.
//   import { load } from './bloodrig.js'
//   const rig = await load()
//   rig.glb(recipe)                                        a .glb as bytes
//   rig.shots(recipe, [{ clip: 'idle', at: 0, of: 8 }])     pictures, cut to the figure
// A recipe is an object or its text. One call takes some time: use it in a worker, or `crew` for many pictures.

const GIVE = { error: 0, glb: 1, picture: 2, clips: 3, points: 4, tris: 5, bones: 6, facts: 7 }

/** The engine, once; `from` is the address or the bytes of bloodrig.wasm, or a compiled module. */
export async function load(from = new URL('./bloodrig.wasm', import.meta.url)) {
  const code = from instanceof WebAssembly.Module ? from : await compile(from)
  let wasm
  let got = [], answer
  const give = (what, a, b, at, long) => got.push({ what, a, b, data: new Uint8Array(wasm.memory.buffer, at >>> 0, long >>> 0).slice() })
  const imports = {}
  for (const i of WebAssembly.Module.imports(code)) (imports[i.module] ??= {})[i.name] = i.name === 'bloodrig_give' ? give : () => 0
  wasm = (await WebAssembly.instantiate(code, imports)).exports
  wasm.__wasm_call_ctors?.()

  /** Calls the engine with texts and returns what it gave; what is wrong with a recipe becomes an Error. */
  function call(name, ...texts) {
    got = []
    const held = texts.map((t) => {
      const bytes = new TextEncoder().encode(typeof t === 'string' ? t : JSON.stringify(t))
      const at = wasm.blood_alloc(bytes.length, 16) >>> 0
      new Uint8Array(wasm.memory.buffer, at, bytes.length).set(bytes)
      return [at, bytes.length]
    })
    const ok = answer = wasm[name](...held.flat())
    for (const [at, long] of held) wasm.blood_free(at, long)
    const all = got
    got = []
    if (!ok) throw new Error(text(all.find((g) => g.what === GIVE.error)?.data) || 'bloodrig stopped')
    return all
  }

  return {
    glb: (recipe) => call('bloodrig_glb', recipe)[0].data,
    /**
     * A recipe from recipes. `wish`: { crowd: 3, seed: 42, amount: 1 } is number 3 of a crowd in which nobody is the same,
     * { to: other, at: 0.5 } is half way to another recipe of the same kind.
     */
    mix: (recipe, wish) => JSON.parse(text(call('bloodrig_mix', recipe, wish)[0].data)),
    /** All an AI must know to write recipes. */
    guide: () => text(call('bloodrig_words', '')[0].data),
    /** What is wrong with a recipe, in words for whoever wrote it: a fault, or what floats or falls. Empty = nothing. */
    check: (recipe) => text(call('bloodrig_words', recipe)[0].data),
    /** Everything `artist.js` needs to draw a recipe at these moments: points, tris, bones, index. */
    figure(recipe, shots) {
      const all = call('bloodrig_figure', recipe, { shots })
      const data = (what) => all.find((g) => g.what === what).data
      return {
        points: new Float32Array(data(GIVE.points).buffer), tris: new Uint32Array(data(GIVE.tris).buffer), bones: new Float32Array(data(GIVE.bones).buffer),
        index: JSON.parse(text(data(GIVE.clips))),
      }
    },
    /**
     * A figure that somebody plays: give `figure` to `artist.load`, call `tick` for every picture and then `drawn.pose(live.bones)`.
     * It walks as far as its feet go, strikes while it walks, and `touches` tells when its blade is really there.
     */
    live(recipe) {
      const all = call('bloodrig_live', recipe), data = (what) => all.find((g) => g.what === what).data
      const id = answer, index = JSON.parse(text(data(GIVE.clips))), many = 11 + index.bones * 12
      const at = wasm.blood_alloc(many * 4, 16) >>> 0, spot = wasm.blood_alloc(16, 16) >>> 0
      const seen = (from, long) => new Float32Array(wasm.memory.buffer, from, long)
      const live = {
        figure: { points: new Float32Array(data(GIVE.points).buffer), tris: new Uint32Array(data(GIVE.tris).buffer), bones: null, index },
        facts: JSON.parse(text(data(GIVE.facts))), bones: new Float32Array(index.bones * 12), x: 0, z: 0, yaw: 0, speed: 0, busy: false, mouth: [0, 0, 0], ahead: [0, 0, 1],
        /** `dt` seconds further. `go`: { x, z, run }, which way in the world and how much (0..1). What happened: step, swing, loose, over, breath (it comes out of `mouth`, towards `ahead`), nocked (an arrow lies from `mouth` - `ahead`, the hand, along `ahead`, to the bow). */
        tick(dt, { x = 0, z = 0, run = false } = {}) {
          const told = wasm.bloodrig_live_tick(id, dt, x, z, run ? 1 : 0, at, many), out = seen(at, many)
          ;[live.x, live.z, live.yaw, live.speed] = out
          live.busy = out[4] > 0
          live.bones.set(out.subarray(11))
          live.mouth = [...out.subarray(5, 8)]; live.ahead = [...out.subarray(8, 11)]
          return { step: !!(told & 1), swing: !!(told & 2), loose: !!(told & 4), over: !!(told & 8), breath: !!(told & 16), nocked: !!(told & 32) }
        },
        /** Begins a clip; with `at` ({ x, z, wide, high }) it turns to them and steps up. False while it cannot. */
        does(clip, at) {
          const bytes = new TextEncoder().encode(clip), p = wasm.blood_alloc(bytes.length, 16) >>> 0
          new Uint8Array(wasm.memory.buffer, p, bytes.length).set(bytes)
          const ok = wasm.bloodrig_live_does(id, p, bytes.length, at?.x ?? 0, at?.z ?? 0, at ? at.wide : 0, at?.high ?? 0)
          wasm.blood_free(p, bytes.length)
          return !!ok
        },
        /** Opens its mouth and breathes at [x, y, z]; false for who has none. */
        breathe: ([x, y, z], seconds = 1.2) => !!wasm.bloodrig_live_breathe(id, x, y, z, seconds),
        /** Did its blade touch a body of this width and height in this picture, and where: [x, y, z]. */
        touches: ({ x, z, wide, high }) => (wasm.bloodrig_live_touches(id, x, z, wide, high, spot, 3) ? [...seen(spot, 3)] : null),
        /** Hit, and thrown towards x, z: `hard` from 0 to 1. */
        struck(x, z, hard = 0.5, dead = false) { wasm.bloodrig_live_struck(id, x, z, dead ? 2 : hard) },
        rises() { wasm.bloodrig_live_struck(id, 0, 0, -1) },
        place(x, z, yaw = live.yaw) { wasm.bloodrig_live_place(id, x, z, yaw); live.x = x; live.z = z; live.yaw = yaw },
        drop() { wasm.bloodrig_live_drop(id); wasm.blood_free(at, many * 4); wasm.blood_free(spot, 16) },
      }
      live.tick(1e-4)
      live.figure.bones = live.bones.slice()
      return live
    },
    /**
     * Pictures of moments `at` out of `of` of its clips. `look`: pixels_per_metre, pitch, yaw, outline.
     * Every picture has its place seen from the feet: left, top (up is negative), wide, high, and its pixels as RGBA.
     */
    shots(recipe, shots, look = {}) {
      const all = call('bloodrig_shots', recipe, { ...look, shots })
      const pictures = all.filter((g) => g.what === GIVE.picture).map((g) => ({
        left: g.a >> 16, top: (g.a & 0xffff) - 32768, wide: g.b >>> 16, high: g.b & 0xffff, rgba: new Uint8ClampedArray(g.data.buffer),
      }))
      return { pictures, clips: JSON.parse(text(all.find((g) => g.what === GIVE.clips).data)) }
    },
  }
}

const text = (bytes) => (bytes ? new TextDecoder().decode(bytes) : '')

async function compile(from) {
  if (from instanceof ArrayBuffer || ArrayBuffer.isView(from)) return WebAssembly.compile(from)
  const answer = await fetch(from)
  if (!answer.ok) throw new Error(`bloodrig.wasm: ${answer.status}`)
  return WebAssembly.compile(await answer.arrayBuffer())
}

/** Every moment of these clips, such as { idle: 8, attack: 12 }. */
export const moments = (counts) => Object.entries(counts).flatMap(([clip, of]) => Array.from({ length: of }, (_, at) => ({ clip, at, of })))

/**
 * Workers that share the pictures of a recipe. `shots` answers with all of them in order; `each(picture, i)` hears of every one as
 * soon as it is there. A newer call with the same `key` drops the older one, for a hero whose clothes change fast.
 */
export async function crew(size = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)), from = new URL('./bloodrig.wasm', import.meta.url)) {
  const code = await compile(from)
  const jobs = []
  const latest = new Map()
  let ids = 0
  const next = (w) => {
    while (jobs.length) {
      const j = jobs.shift()
      if (j.run.over) continue
      w.job = j
      w.postMessage({ recipe: j.run.recipe, shots: j.shots, look: j.run.look })
      return
    }
    w.job = null
  }
  const workers = Array.from({ length: size }, () => {
    const w = new Worker(new URL('./bloodrig.js', import.meta.url), { type: 'module', name: 'bloodrig' })
    w.job = null
    w.onmessage = ({ data }) => {
      const { run, from } = w.job
      if (!run.over) {
        if (data.error) run.fail(new Error(data.error))
        else data.pictures.forEach((p, k) => run.done(from + k, p, data.clips))
      }
      next(w)
    }
    w.onerror = (e) => {
      w.job?.run.fail(new Error(e.message || 'the worker stopped'))
      next(w)
    }
    w.postMessage({ code })
    return w
  })
  return {
    shots(recipe, shots, look = {}, { key, each } = {}) {
      return new Promise((resolve, reject) => {
        const id = ++ids
        const pictures = new Array(shots.length)
        let left = shots.length
        const run = {
          recipe: typeof recipe === 'string' ? recipe : JSON.stringify(recipe), look, over: false,
          fail(e) { run.over = true; reject(e) },
          done(i, picture, clips) {
            pictures[i] = picture
            each?.(picture, i)
            if (--left) return
            run.over = true
            if (latest.get(key)?.id === id) latest.delete(key)
            resolve({ pictures, clips })
          },
        }
        if (!left) return resolve({ pictures, clips: {} })
        if (key !== undefined) {
          const old = latest.get(key)
          if (old) old.run.fail(new DOMException('a newer figure took its place', 'AbortError'))
          latest.set(key, { id, run })
        }
        // a few at a time, for each message builds the figure anew
        for (let from = 0; from < shots.length; from += 4) jobs.push({ run, shots: shots.slice(from, from + 4), from })
        for (const w of workers) if (!w.job) next(w)
      })
    },
    stop() { for (const w of workers) w.terminate() },
  }
}

// the same file is the worker of `crew`
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope && self.name === 'bloodrig') {
  let rig
  self.addEventListener('message', async ({ data }) => {
    if (data.code) { rig = load(data.code); return }
    if (!data.recipe) return
    try {
      const { pictures, clips } = (await rig).shots(data.recipe, data.shots, data.look)
      self.postMessage({ pictures, clips }, pictures.map((p) => p.rgba.buffer))
    } catch (e) {
      self.postMessage({ error: e.message })
    }
  })
}
