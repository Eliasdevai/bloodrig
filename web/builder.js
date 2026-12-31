// The worker of the studio: builds a recipe beside the page, so that nothing stands still. Newer wishes overtake older ones.
import { load, moments } from './bloodrig.js'

const rig = load()
let counts = {}, waiting = null

const count = (clips) => Object.fromEntries(Object.entries(clips).map(([c, { seconds }]) => [c, Math.min(48, Math.max(2, Math.ceil(seconds * 14)))]))
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function figure(engine, recipe) {
  // most changes leave the movements as they are, so it usually takes one go
  try {
    const f = engine.figure(recipe, moments(counts))
    if (same(count(f.index.clips), counts)) return f
  } catch { /* another set of movements, or a fault that comes again below */ }
  counts = count(engine.figure(recipe, []).index.clips)
  return engine.figure(recipe, moments(counts))
}

self.onmessage = ({ data }) => {
  if (data.glb) return void glb(data)
  if (data.words !== undefined) return void words(data)
  const busy = waiting
  waiting = data
  if (!busy) setTimeout(build)
}
async function build() {
  const engine = await rig, { id, recipe, wish } = waiting
  waiting = null
  try {
    const t = performance.now(), mixed = wish && engine.mix(recipe, wish), f = figure(engine, mixed ? JSON.stringify(mixed) : recipe), ms = performance.now() - t
    self.postMessage({ id, ms, counts, mixed, figure: f }, [f.points.buffer, f.tris.buffer, f.bones.buffer])
  } catch (e) { self.postMessage({ id, fault: e.message }) }
}
async function glb({ id, glb: recipe }) {
  try {
    const bytes = (await rig).glb(recipe)
    self.postMessage({ id, glb: bytes }, [bytes.buffer])
  } catch (e) { self.postMessage({ id, fault: e.message }) }
}
async function words({ id, words }) {
  try {
    const engine = await rig
    self.postMessage({ id, glb: words ? engine.check(words) : engine.guide() })
  } catch (e) { self.postMessage({ id, fault: e.message }) }
}
