// A figure from artist.js on a stage: turn it, come nearer, let it move. Used by the pages of `bloodrig build --view`.
// A slower device first gets quicker light, and only then fewer pixels.

const HOW = [{}, { quick: 'fine', anew: true }, { quick: true }]
const START = { yaw: 32, pitch: 12, near: 1 }

/** `room()`: how many CSS pixels above and below the figure are taken by other things. */
export function createView({ canvas, stone, artist, room = () => [0, 0], calm = matchMedia('(prefers-reduced-motion: reduce)').matches }) {
  let figure, spans = {}, cam = { ...START }, clip = 'idle', time = 0, last = 0, size = 0, how = 0, slow = 0, stale = true, fresh = 0
  let dense = Math.min(2, devicePixelRatio || 1)
  const view = {
    playing: !calm, turning: false, speed: 1,
    get clip() { return clip }, get figure() { return figure },
    /** `counts`: how many moments of each clip the figure has. */
    show(next, counts) {
      figure?.drop()
      figure = next
      spans = {}
      let many = 0
      for (const c in counts) { spans[c] = [many, many + counts[c]]; many += counts[c] }
      if (!spans[clip]) { clip = spans.idle ? 'idle' : Object.keys(spans)[0]; time = 0 }
      fresh = 12
      stale = true
    },
    play(c) { clip = c; time = 0; view.playing = true; stale = true },
    home() { cam = { ...START }; stale = true },
    refresh() { stale = true },
  }

  const touches = new Map()
  let pinch = 0
  const nearer = (k) => { cam.near = Math.min(5, Math.max(.4, cam.near * k)); stale = true }
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); touches.set(e.pointerId, [e.clientX, e.clientY]) })
  canvas.addEventListener('pointermove', (e) => {
    const was = touches.get(e.pointerId)
    if (!was) return
    touches.set(e.pointerId, [e.clientX, e.clientY])
    stale = true
    if (touches.size === 1) { cam.yaw = (cam.yaw - (e.clientX - was[0]) * .5) % 360; cam.pitch = Math.min(80, Math.max(-12, cam.pitch + (e.clientY - was[1]) * .35)); return }
    const [a, b] = [...touches.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1])
    if (pinch) nearer(d / pinch)
    pinch = d
  })
  const up = (e) => { touches.delete(e.pointerId); pinch = 0 }
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); nearer(Math.exp(-e.deltaY * .001)) }, { passive: false })
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]
    if (step) { e.preventDefault(); cam.yaw += step[0]; cam.pitch = Math.min(80, Math.max(-12, cam.pitch + step[1])); stale = true }
    if (e.key === '+' || e.key === '-') nearer(e.key === '+' ? 1.15 : .87)
  })
  new ResizeObserver(() => { stale = true }).observe(canvas)

  function draw() {
    const w = Math.round(canvas.clientWidth * dense), h = Math.round(canvas.clientHeight * dense), { index } = figure
    if (!w || !h) return
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; size = 0 }
    const [a, b] = spans[clip], n = b - a, { loop, seconds } = index.clips[clip]
    const { across, up, floor } = (figure.reached ??= {})[clip] ??= figure.reach(a, b)
    const tilt = cam.pitch * Math.PI / 180, [above, below] = room(), top = above * dense, free = h - (above + below + 12) * dense
    const fall = Math.abs(Math.sin(tilt)), tall = up * Math.cos(tilt) + (across * .5 + floor) * fall
    const fit = Math.min(free * .94 / tall, w * .48 / across, free * .72 / index.height)
    size = size && view.playing ? size + (fit - size) * .14 : fit
    const zoom = size * cam.near
    // nearer means nearer to the middle of the body, not to the feet
    const footX = w / 2, footY = top + free - floor * fall * size + (cam.near - 1) * index.height * size * .5
    const t = loop ? time / seconds % 1 * n : Math.min(1, time / seconds) * (n - 1), k = Math.min(n - 1, Math.floor(t))
    artist.clear()
    figure.draw({ from: a + k, to: a + (loop ? (k + 1) % n : Math.min(n - 1, k + 1)), mix: t - k }, { zoom, yaw: cam.yaw, pitch: cam.pitch }, { wide: w, high: h, footX, footY }, HOW[how])
    if (!stone) return
    const r = Math.max(index.height * .36, floor * 1.12) * zoom / dense
    stone.hidden = cam.pitch < 1
    stone.style.cssText = `width:${2 * r}px;height:${2 * r * fall}px;transform:translate(${footX / dense - r}px,${footY / dense - r * fall}px)`
  }

  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame)
    const gap = now - last
    last = now
    if (document.hidden || !figure) return
    // a new figure costs a moment of its own: that says nothing about the device
    if (fresh) fresh--
    else slow = gap > 24 && gap < 400 ? slow + 1 : Math.max(0, slow - .5)
    if (slow > 20) {
      slow = 0
      if (how < 2) how++
      else if (dense > .8) { dense *= .8; size *= .8 }
    }
    const step = Math.min(.1, gap / 1000), { loop, seconds } = figure.index.clips[clip]
    if (view.playing) time = (time + step * view.speed) % (loop ? seconds : seconds + 1)
    if (view.turning) cam.yaw = (cam.yaw + step * 34) % 360
    if (view.playing || view.turning || stale) { stale = false; draw() }
  })
  return view
}
