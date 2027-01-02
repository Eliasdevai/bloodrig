// Flames on the graphics chip: every puff is torn by noise that streams through it, white where it is hot and dense, red and thin where
// it cools, and smoke in the end. Lies over the figures on a canvas of its own.
//   const fire = createFire(canvas)
//   fire.draw(list)      x, y (pixels), size, age 0..1, dx, dy (where it flies, for its length), seed, heat

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 place; layout(location=1) in vec4 how; uniform vec2 screen; out vec2 q; flat out float age, seed, heat;
void main() {
  q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; age = place.w; seed = how.z; heat = how.w;
  float l = length(how.xy), far = min(1.1, l); vec2 d = l > .001 ? how.xy / l : vec2(0, 1);
  // along its flight, which is up in the noise
  vec2 p = (d * q.y * (1. + far) + vec2(-d.y, d.x) * q.x) * place.z + place.xy;
  gl_Position = vec4(p / screen * 2. - 1., 0, 1); gl_Position.y *= -1.;
}`
export const FLAME = `#version 300 es
precision highp float;
in vec2 q; flat in float age, seed, heat; out vec4 o; uniform float now;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
float f(vec2 p) { float s = 0., a = .55; for (int i = 0; i < 4; i++) { s += n(p) * a; p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
void main() {
  float r = length(q); if (r >= 1.) discard;
  vec2 u = q * 1.7 + seed * 17.3; u.y -= now * 1.9 + age * 1.5;
  vec2 bent = vec2(f(u + 3.1), f(u + 9.7)) - .5;
  float rag = f(u * 1.25 + bent * 2.1);
  // the older, the more holes
  float body = (1. - r * r) * 1.25 - mix(.28, .92, age) + (rag - .5) * mix(.9, 2.3, age);
  float a = smoothstep(0., .30, body); if (a <= .004) discard;
  float t = clamp(body * .8 + .58 - age * 1.02 + heat, 0., 1.);
  vec3 c = mix(vec3(.16, .018, .005), vec3(.95, .17, .02), smoothstep(.05, .38, t));
  c = mix(c, vec3(1., .50, .07), smoothstep(.34, .58, t)); c = mix(c, vec3(1., .84, .38), smoothstep(.56, .80, t)); c = mix(c, vec3(1., .97, .86), smoothstep(.82, 1., t));
  float smoke = smoothstep(.62, .95, age);
  c = mix(c, vec3(.055, .048, .045), smoke);
  a *= mix(.62, .22, smoke) * smoothstep(0., .008, age) * (1. - smoothstep(.86, 1., age));
  // light adds, smoke covers
  o = vec4(c * a, a * mix(.45, .9, smoke));
}`

export function createFire(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false })
  if (!gl) return null
  const p = gl.createProgram()
  for (const [kind, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FLAME]]) { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(p, s) }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`fire: ${gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join(' ')}`)
  const all = gl.createBuffer(), list = gl.createVertexArray(), MOST = 1024, data = new Float32Array(MOST * 8)
  gl.bindVertexArray(list)
  gl.bindBuffer(gl.ARRAY_BUFFER, all)
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW)
  for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1) }
  const screen = gl.getUniformLocation(p, 'screen'), now = gl.getUniformLocation(p, 'now')
  let clean = true
  return {
    draw(flames, time) {
      if (!flames.length && clean) return
      clean = !flames.length
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (clean) return
      const many = Math.min(MOST, flames.length)
      for (let i = 0; i < many; i++) data.set(flames[flames.length - many + i], i * 8)
      gl.useProgram(p)
      gl.bindVertexArray(list)
      gl.bindBuffer(gl.ARRAY_BUFFER, all)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, many * 8)
      gl.uniform2f(screen, canvas.width, canvas.height)
      gl.uniform1f(now, time % 100)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, many)
    },
  }
}
