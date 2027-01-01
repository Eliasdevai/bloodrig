// Draws figures of bloodrig on the graphics chip, with the light of the pictures the program makes: the sky from 28 sides, a warm
// lamp and a cool one with soft shadows, metal, wear, glow, lines. A picture takes about a millisecond instead of a tenth of a second.
//   const artist = createArtist(canvas)                      null when the device cannot
//   const figure = artist.load(rig.figure(recipe, moments({ idle: 8 })))
//   figure.draw({ from: 0, to: 1, mix: 0.4 }, { zoom: 200, yaw: 30, pitch: 12, outline: 3 }, { x: 0, y: 0, wide: 600, high: 700, footX: 300, footY: 650 })
//   figure.sheet(look)                                        every moment on the canvas, and where each one lies

/** 26 directions: sides, edges and corners of a cube */
const WAYS = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z]))).filter((w) => w.some(Boolean)).map((w) => { const l = Math.hypot(...w); return w.map((v) => v / l) })
const SKY = 96, SUN = 768, SKIES = 14
const { sin, cos, sqrt, floor, ceil, max, min, PI } = Math
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => mul(a, 1 / sqrt(dot(a, a)))
const axesTo = (d) => { const right = norm(cross(Math.abs(d[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], d)); return { right, up: cross(d, right), back: d } }
const skies = Array.from({ length: SKIES }, (_, i) => { const y = (i + 0.5) / SKIES, r = sqrt(1 - y * y), a = i * 2.399963; return axesTo([cos(a) * r, y, sin(a) * r]) })
const viewAxes = (yaw, pitch) => {
  const cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch)
  return { right: [cy, 0, -sy], up: [-sy * sp, cp, -cy * sp], back: [sy * cp, sp, cy * cp] }
}

/** what a surface is made of; a palette entry can name one itself as its eighth number */
export const MATERIALS = { smooth: 0, cloth: 1, metal: 2, leather: 3, skin: 4, fur: 5, bone: 6, wood: 7, scales: 8, stone: 9, slime: 10 }
/** what the swatches of a recipe are made of: primary, secondary, trim, cloth, leather, skin, glow, metal, hair, dark, bone, lip, white, wood, blush */
const MADE_OF = [1, 1, 2, 1, 3, 4, 0, 2, 5, 0, 6, 4, 0, 7, 4, 0]
const TILE = 256, LAYERS = 10
/** The surfaces as tiles without a seam, made once: height, how light, how shiny. They belong to the figure at rest, so they go along when it moves. */
export function surfaces() {
  const out = new Uint8Array(TILE * TILE * 4 * LAYERS)
  const rnd = (x, y, k) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
  const mod = (a, n) => ((a % n) + n) % n, ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, clamp = (x) => max(0, min(1, x))
  /** soft spots, nx by ny to a tile */
  const spots = (u, v, nx, ny, k) => { const x = u * nx, y = v * ny, i = floor(x), j = floor(y), a = ease(x - i), b = ease(y - j), q = (p, r) => rnd(mod(i + p, nx), mod(j + r, ny), k); return mix(mix(q(0, 0), q(1, 0), a), mix(q(0, 1), q(1, 1), a), b) }
  const many = (u, v, nx, ny, k, times = 4) => { let sum = 0, w = 0.5, all = 0; for (let i = 0; i < times; i++) { sum += w * spots(u, v, nx << i, ny << i, k + i); all += w; w /= 2 } return sum / all }
  /** cells: distance to the nearest middle, to the edge, and a number of the cell */
  const cells = (u, v, n, k) => { const x = u * n, y = v * n, i = floor(x), j = floor(y); let a = 9, b = 9, id = 0; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const m = mod(i + p, n), o = mod(j + q, n), d = Math.hypot(i + p + 0.15 + 0.7 * rnd(m, o, k) - x, j + q + 0.15 + 0.7 * rnd(m, o, k + 1) - y); if (d < a) { b = a; a = d; id = rnd(m, o, k + 2) } else if (d < b) b = d } return [a, b - a, id] }
  const make = [
    // cloth: threads over and under each other, no two as thick
    (u, v) => { const n = 28, x = u * n, y = v * n, i = floor(x), j = floor(y), over = (i + j) & 1, a = sin(PI * (x - i)), b = sin(PI * (y - j)), h = over ? a * (0.55 + 0.45 * b) : b * (0.55 + 0.45 * a), t = over ? rnd(mod(i, n), 0, 3) : rnd(0, mod(j, n), 5); return [h * (0.8 + 0.2 * t), 0.28 + 0.28 * h + 0.16 * t + 0.14 * many(u, v, 3, 3, 7), 0.4 + 0.2 * h] },
    // metal: hammered, brushed, and scratched here and there
    (u, v) => { const dent = many(u, v, 5, 5, 11, 2), brush = spots(u, v, 4, 128, 13) * 0.6 + spots(u, v, 7, 200, 14) * 0.4; let cut = 0; for (let i = 0; i < 9; i++) { const a = floor(rnd(i, 1, 17) * 5) - 2, c = rnd(i, 2, 17), d = Math.abs(mod(v + a * u - c + 0.5, 1) - 0.5) / sqrt(1 + a * a), from = rnd(i, 3, 17), on = mod(u - from, 1); if (on < 0.35) cut = max(cut, clamp(1 - d * 210) * sin(PI * on / 0.35)) } return [0.35 + 0.5 * dent + 0.09 * brush - 0.3 * cut, 0.44 + 0.1 * dent + 0.1 * (brush - 0.5) + 0.22 * cut, 0.42 + 0.3 * brush + 0.2 * many(u, v, 4, 4, 23) - 0.3 * cut] },
    // leather: small cushions with creases between them
    (u, v) => { const [, e, id] = cells(u, v, 22, 31), [, f] = cells(u, v, 7, 37), h = clamp(e * 2.6) ** 0.6 * 0.75 + clamp(f * 5) * 0.25; return [h, 0.34 + 0.2 * h + 0.06 * id + 0.12 * many(u, v, 3, 3, 41), 0.3 + 0.35 * h] },
    // skin: pores
    (u, v) => { const [d] = cells(u, v, 40, 43), h = 0.6 + 0.25 * clamp(d * 2.4) + 0.15 * many(u, v, 6, 6, 47); return [h, 0.46 + 0.08 * many(u, v, 4, 4, 53), 0.45 + 0.15 * many(u, v, 12, 12, 55)] },
    // fur and hair: strands that lean on each other
    (u, v) => { const w = u + 0.012 * sin(2 * PI * (v * 2 + many(u, v, 3, 2, 59))), a = spots(w, v, 52, 7, 61), b = spots(w, v, 110, 9, 67), lock = many(w, v, 14, 6, 71, 2), h = 0.4 * a + 0.25 * b + 0.35 * lock; return [h, 0.26 + 0.48 * h, 0.3 + 0.4 * a] },
    // bone: pits and hair cracks
    (u, v) => { const [d, , id] = cells(u, v, 18, 73), [, f] = cells(u, v, 5, 79), pit = id > 0.6 ? clamp(1 - d * 4.5) : 0, crack = clamp(1 - f * 26) * (many(u, v, 4, 4, 83) > 0.5 ? 1 : 0), h = 0.75 + 0.2 * many(u, v, 6, 6, 89) - 0.5 * pit - 0.45 * crack; return [h, 0.3 + 0.22 * h + 0.04 * many(u, v, 3, 8, 97), 0.5] },
    // wood: rings that run round knots
    (u, v) => { const w = u * 9 + 1.6 * many(u, v, 3, 1, 101, 3), g = w - floor(w), fine = spots(u, v, 90, 4, 103), h = 0.5 + 0.35 * sin(2 * PI * g) * 0.6 + 0.3 * (fine - 0.5); return [h, 0.34 + 0.2 * h + 0.1 * many(u, v, 4, 2, 107), 0.4] },
    // scales: rows that lie over the next
    (u, v) => { const n = 12, y = v * n; let best = [0, 0.3, 0.3]; for (let k = 1; k >= -1; k--) { const j = floor(y) + k, off = (mod(j, 2)) * 0.5, x = u * n + off, i = floor(x), px = x - i - 0.5, py = y - j - 0.35, d = Math.hypot(px * 1.05, py * 0.86); if (d < 0.62) { const id = rnd(mod(i, n), mod(j, n), 109), h = clamp(1 - d / 0.62) ** 0.5 * 0.6 + 0.4 * clamp(0.6 + py * 0.7); best = [h, 0.3 + 0.24 * h + 0.09 * id, 0.35 + 0.4 * h]; break } } return best },
    // stone: broken faces
    (u, v) => { const [, e, id] = cells(u, v, 6, 113), [, f] = cells(u, v, 15, 127), h = 0.25 + 0.4 * clamp(e * 5) + 0.15 * clamp(f * 6) + 0.2 * many(u, v, 8, 8, 131); return [h, 0.3 + 0.2 * h + 0.08 * id + 0.06 * many(u, v, 30, 30, 137, 2), 0.35] },
    // slime: only ripples
    (u, v) => { const h = many(u, v, 4, 4, 139, 2); return [h, 0.5, 0.8] },
  ]
  make.forEach((f, l) => { for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) { const q = f((x + 0.5) / TILE, (y + 0.5) / TILE), o = ((l * TILE + y) * TILE + x) * 4; for (let i = 0; i < 3; i++) out[o + i] = clamp(q[i]) * 255; out[o + 3] = 255 } })
  return out
}

/** in the alpha of the tiles: how much of each point is a crack; the lowest twentieth surely, up to the lowest fifth a little */
function cracked(px) {
  const n = TILE * TILE
  for (let l = 0; l < LAYERS; l++) {
    const all = new Uint32Array(256), from = l * n * 4
    for (let i = 0; i < n; i++) all[px[from + i * 4]]++
    let sum = 0, low = -1, high = -1
    for (let i = 0; i < 256; i++) { sum += all[i]; if (low < 0 && sum >= n * 0.05) low = i; if (high < 0 && sum >= n * 0.18) high = i }
    for (let i = 0; i < n; i++) { const t = max(0, min(1, (px[from + i * 4] - low) / max(5, high - low))); px[from + i * 4 + 3] = 255 * (1 - t * t * (3 - 2 * t)) }
  }
  return px
}

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;
`
const POSE = `${HEAD}
layout(location=0) in vec3 at; layout(location=1) in vec3 nrm; layout(location=3) in vec4 joint; layout(location=4) in vec4 weight;
uniform sampler2D bones; uniform ivec2 moment; uniform float mixed;
out vec3 pos; out vec3 norm;
mat3x4 bone(int j) {
  mat3x4 a, b;
  for (int i = 0; i < 3; i++) { a[i] = texelFetch(bones, ivec2(j * 3 + i, moment.x), 0); b[i] = texelFetch(bones, ivec2(j * 3 + i, moment.y), 0); }
  return a * (1. - mixed) + b * mixed;
}
void main() {
  pos = vec3(0); vec3 n = vec3(0);
  for (int k = 0; k < 4; k++) {
    if (weight[k] <= 0.) continue;
    mat3x4 m = bone(int(joint[k]));
    pos += (vec4(at, 1) * m) * weight[k];
    vec3 r0 = m[0].xyz, r1 = m[1].xyz, r2 = m[2].xyz;
    // a stretched bone leans its normals the other way
    n += normalize(vec3(dot(cross(r1, r2), nrm), dot(cross(r2, r0), nrm), dot(cross(r0, r1), nrm))) * weight[k];
  }
  norm = normalize(n);
}`
const NONE = `${HEAD}void main() {}`
const SKYV = `${HEAD}
layout(location=0) in vec3 pos;
uniform vec3 right[${SKIES}], up[${SKIES}], dir[${SKIES}], mid; uniform float half_; uniform int side;
void main() {
  int i = gl_InstanceID; vec3 p = (pos - mid) / half_;
  float z = dot(p, dir[i]);
  int tile = i + side * ${SKIES};
  vec2 q = vec2(dot(p, right[i]), dot(p, up[i])) * .5 + .5 + vec2(tile % 7, tile / 7);
  gl_Position = vec4(q / vec2(7, 4) * 2. - 1., side == 0 ? -z : z, 1);
}`
const SUNV = `${HEAD}
layout(location=0) in vec3 pos;
uniform vec3 right[1], up[1], dir[1], mid; uniform float half_;
void main() { vec3 p = (pos - mid) / half_; gl_Position = vec4(dot(p, right[0]), dot(p, up[0]), -dot(p, dir[0]), 1); }`

const MAINV = `${HEAD}
layout(location=0) in vec3 pos; layout(location=1) in vec3 nrm; layout(location=2) in vec3 home_; layout(location=3) in vec2 swatch; layout(location=5) in vec3 rest_;
uniform sampler2D sky; uniform vec3 right[${SKIES}], up[${SKIES}], dir[${SKIES}], mid; uniform float half_;
uniform vec3 vRight, vUp, vBack; uniform vec4 view;
out vec3 p, n, home, rest; out float open, shade, tip; flat out int idx;
void main() {
  p = pos; n = nrm; home = home_; rest = rest_; idx = int(swatch.x + .5); shade = floor(swatch.y) / 255.; tip = min(1., fract(swatch.y) / .99);
  float cell = half_ * 2. / ${SKY}., got = 0., all = 0.;
  vec3 q = pos + nrm * cell * .9 - mid;
  for (int i = 0; i < ${SKIES}; i++) {
    float c = dot(nrm, dir[i]), w = abs(c);
    all += w;
    vec2 t = (vec2(dot(q, right[i]), dot(q, up[i])) / half_ * .5 + .5) * ${SKY}.;
    if (t.x < 0. || t.y < 0. || t.x >= ${SKY - 1}. || t.y >= ${SKY - 1}.) { got += w; continue; }
    int tile = c > 0. ? i : i + ${SKIES};
    float far = -(texelFetch(sky, ivec2(t) + ivec2(tile % 7, tile / 7) * ${SKY}, 0).r * 2. - 1.) * half_;
    float z = dot(q, dir[i]);
    if (c > 0. ? far <= z + cell * .7 : far <= cell * .7 - z) got += w;
  }
  open = all > 0. ? got / all : 1.;
  vec3 d = pos - mid;
  gl_Position = vec4(dot(pos, vRight) * view.x + view.z, dot(pos, vUp) * view.y + view.w, -dot(d, vBack) / (half_ * 1.02), 1);
}`

// the same, with the light of the sky as it was found a moment ago
const QUICKV = MAINV.replace('uniform sampler2D sky;', 'layout(location=4) in float before; uniform sampler2D sky;').replace(/float cell = [^]*?open = all > 0\. \? got \/ all : 1\.;/, 'open = before;').replace('out vec3 p,', 'invariant gl_Position;\nout vec3 p,')

const MAINF = `${HEAD}
in vec3 p, n, home, rest; in float open, shade, tip; flat in int idx;
layout(location=0) out vec4 color; layout(location=1) out vec4 glow;
uniform sampler2D palette; uniform sampler2DArray surface; uniform float rough, scale, cavityGlow, patches; uniform vec4 hollow; uniform sampler2DShadow sunMap, rimMap;
uniform vec3 mid, sunR, sunU, sunD, rimR, rimU, rimD, vRight, vUp, vBack, key, back, fill;
uniform float half_, sRim, sMetal, sGloss, sGrain, sWear, sGradient, sSaturation, sContrast, sBands, sGlow; uniform bool plain, graded; uniform vec4 pulse;
float soft;
float sq(float x, int times) { for (int i = 0; i < times; i++) x *= x; return x; }
float ease(float x) { x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }
float sees(sampler2DShadow m, vec3 q, vec3 r, vec3 u, vec3 d) {
  vec3 e = (q - mid) / half_;
  vec3 c = vec3(dot(e, r), dot(e, u), -dot(e, d) - soft * .5 / half_) * .5 + .5;
  float s = soft * .55 / half_ * .5, sum = 0.;
  sum = texture(m, c + vec3(-1.5, -1.5, 0) * s) + texture(m, c + vec3(1.5, -1.5, 0) * s) + texture(m, c + vec3(-1.5, 1.5, 0) * s) + texture(m, c + vec3(1.5, 1.5, 0) * s);
  if (sum <= 0.) return 0.;
  if (sum >= 4.) return 1.;
  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) {
    if ((i == 0 || i == 3) && (j == 0 || j == 3)) continue;
    sum += texture(m, c + vec3(float(i) - 1.5, float(j) - 1.5, 0) * s);
  }
  return sum * .0625;
}
float bounced(float ao, float c) { return max(ao, ((ao * (2.0404 * c - .3324) - 4.7951 * c + .6417) * ao + 2.7552 * c + .6903) * ao); }
vec3 bounced(float ao, vec3 c) { return vec3(bounced(ao, c.x), bounced(ao, c.y), bounced(ao, c.z)); }
float stepped(float x, float n) { float q = x * n, f = floor(q); return (f + ease((q - f - .46) / .08)) / n; }
float chance(ivec3 v) {
  int h = v.x * 374761393 + v.y * 668265263 + v.z * 1274126177;
  int k = (h ^ (h >> 13)) * 1103515245;
  return float((k ^ (k >> 16)) & 65535) / 65535.;
}
float spot(vec3 q) {
  vec3 f = floor(q); ivec3 i = ivec3(f); vec3 u = q - f; u = u * u * (3. - 2. * u);
  vec4 a = vec4(chance(i), chance(i + ivec3(0, 1, 0)), chance(i + ivec3(0, 0, 1)), chance(i + ivec3(0, 1, 1)));
  vec4 b = vec4(chance(i + ivec3(1, 0, 0)), chance(i + ivec3(1, 1, 0)), chance(i + ivec3(1, 0, 1)), chance(i + ivec3(1, 1, 1)));
  vec4 x = mix(a, b, u.x); vec2 y = mix(x.xz, x.yw, u.y);
  return mix(y.x, y.y, u.z);
}
float spots(vec3 q) { return spot(q) * .52 + spot(q * 2.13) * .30 + spot(q * 4.71) * .18; }
vec3 studio(vec3 r) {
  float u = dot(r, vUp), s = dot(r, vRight);
  float lamp = ease((dot(r, normalize(sunD + vBack * .25)) - .52) / .40);
  float strip = ease((s - .55) / .22) * ease((u + .35) / .4);
  float sky = .10 + .34 * ease((u + .12) / .30) * (1. - .55 * ease((u - .30) / .45));
  return key * lamp * 1.55 + back * strip * 1.9 + fill * (sky * 1.7 + .10);
}
// tiles to a metre, how deep the relief is (mm), how much of the colour changes, how much of the shine
const vec4 FEEL[11] = vec4[11](vec4(0), vec4(3.2, 5.5, .85, .5), vec4(2.2, 5., .55, 1.), vec4(3.4, 6., .9, 1.), vec4(3., 1.6, .5, .5), vec4(2.6, 11., 1., .6), vec4(2.4, 6., .9, .4), vec4(2.4, 6., 1., .4), vec4(2.6, 11., .95, 1.), vec4(1.7, 15., .9, .4), vec4(1.4, 7., 0., 1.));
vec4 touch(vec3 h, vec3 w, float size, float layer) {
  vec4 s = vec4(0);
  if (w.x > .04) s += w.x * texture(surface, vec3(h.zy * size, layer));
  if (w.y > .04) s += w.y * texture(surface, vec3(h.xz * size, layer));
  if (w.z > .04) s += w.z * texture(surface, vec3(h.xy * size, layer));
  return s;
}
float shoulder(float x) { return x < .7 ? x : .7 + .3 * (1. - exp((.7 - x) / .3)); }
void main() {
  vec4 one = texelFetch(palette, ivec2(idx, 0), 0); vec3 two = texelFetch(palette, ivec2(idx, 1), 0).xyz;
  int sort = int(one.a + .5); vec3 albedo = one.rgb;
  if (sort < 2) {
    float v = floor(clamp(shade, 0., 1.) * 31.) / 31.;
    vec3 w = vec3(1.1948, 1.16, 1.1252) * (1. - v) + vec3(.703, .74, .7918) * v;
    albedo = max(vec3(0), albedo * (1. + (w - 1.) * sGradient));
  }
  // light of its own: at the tip, in cracks, in hollows
  vec4 crack = texelFetch(palette, ivec2(idx, 2), 0), end = texelFetch(palette, ivec2(idx, 3), 0); vec3 own = vec3(0);
  if (end.a >= 0.) { float far = ease(tip); albedo = mix(albedo, end.rgb, far); own = end.rgb * end.a * far * far; }
  vec3 nn = normalize(n);
  int made = rough > 0. ? int(two.z + .5) : 0;
  vec4 feel = vec4(.5); float fluff = 0.;
  if (made > 0) {
    // the relief of what it is made of, laid on from three sides and bent into the surface by how it changes on the screen
    vec4 f = FEEL[made]; f.x *= scale; f.y /= scale; vec3 w = pow(abs(normalize(rest)), vec3(4)); w /= w.x + w.y + w.z; w = max(vec3(0), w - .04); w /= w.x + w.y + w.z;
    vec3 hx = dFdx(home), hy = dFdy(home), px = dFdx(p), py = dFdy(p);
    feel = touch(home, w, f.x, float(made - 1));
    vec2 up = vec2(touch(home + hx, w, f.x, float(made - 1)).r, touch(home + hy, w, f.x, float(made - 1)).r) - feel.r;
    vec3 r1 = cross(py, nn), r2 = cross(nn, px); float det = dot(px, r1);
    vec3 slope = sign(det) * (up.x * r1 + up.y * r2) * f.y * .001 * rough / max(abs(det), 1e-9);
    float steep = length(slope); nn = normalize(nn - slope * min(1., 1.1 / max(steep, 1e-4)));
    if (dot(nn, vBack) < .02) nn = normalize(nn + vBack * (.02 - dot(nn, vBack)));
    albedo *= mix(1., feel.g * 2.1, min(1., f.z * rough));
    if (crack.a >= 0.) { float hot = feel.a * mix(1., 1.3 * ease((spots(home * 2.4 * scale) - .38) / .24), patches); albedo = mix(albedo, crack.rgb, min(1., hot) * .92); own += crack.rgb * crack.a * hot; }
    fluff = made == 1 || made == 5 ? 1. : 0.;
  }
  if (hollow.a > 0. && sort != 2) { float deep = ease((.72 - open) / .5) * hollow.a; albedo = mix(albedo, hollow.rgb, deep * .85); own += hollow.rgb * cavityGlow * deep * deep; }
  glow = vec4(own * sGlow * .7, 1);
  float facing = max(0., dot(nn, vBack));
  if (sort == 2) {
    // lit things can beat, in waves from the floor up; the whitest can run through all colours
    if (pulse.z > 0.) albedo = mix(albedo, (.55 + .45 * cos(6.2832 * (pulse.x + home.y * .55 + home.x * .35 + vec3(0, .33, .67)))) * 1.15, pulse.z * smoothstep(.4, .62, min(albedo.x, min(albedo.y, albedo.z))));
    albedo *= 1. + pulse.y * sin(6.2832 * (pulse.x - home.y * .45));
    float hot = .62 + .80 * facing * facing, white = .16 * facing * facing * facing;
    color = vec4(albedo * hot + white * vec3(1, 1, .8), 1);
    glow = vec4(albedo * sGlow, 1);
    return;
  }
  soft = half_ * .0085;
  float ks = max(0., dot(nn, sunD)), kr = max(0., dot(nn, rimD));
  vec3 q = p + nn * soft * .8;
  float sun = ks > 0. ? sees(sunMap, q, sunR, sunU, sunD) : 0., rim = kr > 0. ? sees(rimMap, q, rimR, rimU, rimD) : 0.;
  float hs = max(0., dot(nn, normalize(sunD + vBack))), hr = max(0., dot(nn, normalize(rimD + vBack)));
  int often = int(two.y + .5);
  float shiny = made > 0 ? mix(1., feel.b * 2.2, FEEL[made].w) * (made == 10 ? 2.6 : made == 8 ? 2.6 : made == 3 ? 2.4 : 1.) : 1.;
  float gloss = two.x * shiny * (sq(hs, often) * sun * 1.3 + sq(hr, often) * rim * .8 + sq(1. - facing, 2) * open * .55);
  float a = ks * sun, b = kr * rim;
  if (plain && made == 0) {
    color = vec4(albedo * (a * key + b * back + fill * bounced(open, albedo)) + gloss * vec3(1, .98, .96), 1);
  } else {
    float polish = 1.;
    if (sGrain > 0. || sWear > 0.) {
      vec3 q2 = home * 11. / half_;
      albedo *= max(.1, 1. + sGrain * (spots(q2) - .5) * 1.7);
      if (sWear > 0.) {
        float rub = spots(q2 * 2.7), bare = sWear * ease((open + rub * .85 - 1.22) / .16), grey = (albedo.x + albedo.y + albedo.z) / 3.;
        albedo = mix(albedo, albedo * .7 + grey * .6 + .05, bare * .7);
        float dirt = sWear * clamp((.78 - open) * 1.5 + (rub - .55) * .7, 0., 1.);
        albedo *= 1. - .62 * dirt; polish = 1. - .7 * dirt;
      }
    }
    float g = gloss * sGloss * polish, f = open;
    if (sBands >= 1.) {
      a = stepped(a, sBands); b = stepped(b, sBands); f = stepped(open, sBands + 1.);
      g = g > two.x * .55 * sGloss ? two.x * sGloss : 0.;
    }
    float halo = sRim > 1. ? (sRim - 1.) * sq(1. - facing, 1) * ease(kr * 3. + .10) * (.25 + .75 * rim) * .55 : 0.;
    if (sBands >= 1. && halo <= .22) halo = 0.;
    vec3 seen = albedo * (a * key + b * back + fill * bounced(f, albedo)) + key * g / .94 + halo * back * (.25 + albedo);
    if (made > 0) {
      // threads and hairs catch the light at the edge; skin lets a little through where it turns away from the lamp
      seen += fluff * sq(1. - facing, 1) * open * albedo * (fill + back) * .55;
      if (made == 4) seen += albedo * vec3(.55, .16, .08) * key * ease(1. - abs(dot(nn, sunD) - .08) * 3.2) * .28 * open;
      if (made == 10) seen += albedo * key * sq(1. - facing, 1) * .45 + studio(nn * 2. * dot(nn, vBack) - vBack) * .035;
    }
    if ((sMetal > 0. || made > 0) && sort == 1) {
      vec3 m = studio(nn * 2. * dot(nn, vBack) - vBack) * mix(albedo, vec3(1), sq(1. - facing, 2)) * (.25 + .75 * open) * polish * 1.25;
      m += key * (sq(hs, 6) * sun + sq(hr, 6) * rim * .6) * polish * sGloss * .9;
      seen = mix(seen, m + seen * .42, made > 0 ? max(sMetal, .62 * rough) * mix(.7, 1.15, feel.b) : sMetal);
    }
    color = vec4(seen, 1);
  }
  color.rgb += own;
  if (graded) {
    vec3 g = pow(max(color.rgb, 0.) / .18, vec3(sContrast)) * .18;
    float y = dot(g, vec3(.2126, .7152, .0722));
    g = max(vec3(0), y + (g - y) * sSaturation);
    color.rgb = vec3(shoulder(g.x), shoulder(g.y), shoulder(g.z));
  }
}`

// the cool lamp from behind casts no shadows of its own: where the sky does not reach, it does not either
const QUICKF = MAINF.replace(/rim = kr > 0\. \? sees\(rimMap[^;]*;/, 'rim = kr > 0. ? smoothstep(.15, .6, open) : 0.;')
  // in movement four looks at the shadow do
  .replace('if (sum >= 4.) return 1.;', 'return sum * .25;')

// the same figure through a lens (film.js): every point has its own way to the eye and remembers where it was a picture ago; light of fires
// near by and shadows of others come along, and somebody can rise out of blood
const LENSV = QUICKV.replace('uniform vec3 vRight, vUp, vBack; uniform vec4 view;', 'layout(location=6) in vec3 past; uniform mat4 lens, lensWas; out vec4 isAt, wasAt;')
  .replace(/gl_Position = vec4\(dot\(pos, vRight\)[^;]*;/, 'gl_Position = isAt = lens * vec4(pos, 1); wasAt = lensWas * vec4(past, 1);').replace('  vec3 d = pos - mid;\n', '')
const LENSF = QUICKF.replace('layout(location=1) out vec4 glow;', 'layout(location=1) out vec4 speed; in vec4 isAt, wasAt; vec4 glow;').replace('rimD, vRight, vUp, vBack, key', 'rimD, uRight, uUp, uEye, key').replace('float soft;', `float soft; vec3 vRight, vUp, vBack;
uniform vec4 fires[6]; uniform vec3 fireColor, fog; uniform float haze, glowing, cut; uniform vec2 born; uniform vec4 stains[8]; uniform mat4 others; uniform sampler2DShadow thrown;`)
  .replace('sun = ks > 0. ? sees(sunMap, q, sunR, sunU, sunD) : 0.,', 'sun = ks > 0. ? sees(sunMap, q, sunR, sunU, sunD) * texture(thrown, (others * vec4(q + nn * .03, 1)).xyz) : 0.,')
  .replace('  color.rgb += own;', `  for (int i = 0; i < 6; i++) {
    if (fires[i].w <= 0.) continue;
    vec3 d = fires[i].xyz - p; float far = dot(d, d); vec3 l = d / sqrt(far);
    float k = fires[i].w / (far + .35), lit = max(0., dot(nn, l)) * (.35 + .65 * open) + .10 * open;
    color.rgb += fireColor * k * (albedo * lit + two.x * 1.6 * sq(max(0., dot(nn, normalize(l + vBack))), 4) * open);
  }
  if (born.y > 0.) { float coat = born.y * smoothstep(-.10, .25, spots(home * 7. * scale) - .5 + (home.y - born.x) * 1.6 * scale + born.y * .9); color.rgb = mix(color.rgb, vec3(.34, .003, .014) * (a * key * 1.3 + b * back + fill * open * 1.4) + (key * sq(hs, 5) * sun + back * sq(1. - facing, 2) * .35) * vec3(1., .5, .5), coat); own *= 1. - coat; glow.rgb *= 1. - coat; }
  // blood that stuck to it: thick and wet in the middle, torn at the edge
  float wet = -9.; for (int i = 0; i < 8; i++) if (stains[i].w > 0.) wet = max(wet, 1. - length(home - stains[i].xyz) / stains[i].w);
  if (wet > -.6) { float s = smoothstep(.02, .14, wet * .75 + (spots(home * 11. * scale + 3.7) - .5) * .9 - .06); if (s > 0.) { vec3 red = mix(vec3(.30, .004, .012), vec3(.11, .001, .005), smoothstep(.1, .7, wet)); color.rgb = mix(color.rgb, red * (a * key * 1.2 + b * back * .6 + fill * open * 1.3) + (key * sq(hs, 5) * sun * .9 + back * sq(1. - facing, 2) * .25) * vec3(1., .6, .6), s * .94); own *= 1. - s; glow.rgb *= 1. - s; } }
  color.rgb += own;`)
  // chances out of a table, and the chip itself mixes what lies between
  .replace(/float spot\(vec3 q\) \{[^]*?\n\}/, 'uniform highp sampler3D chances;\nfloat spot(vec3 q) { vec3 f = floor(q), u = q - f; u = u * u * (3. - 2. * u); return textureLod(chances, (f + u + .5) / 64., 0.).r; }')
  .replace('void main() {', 'void seen() {').replace(/$/, `
void main() {
  if (p.y < cut) discard;
  if (born.y > 0.) { float e = born.x - home.y + (spots(home * 9. * scale) - .5) * .30 / scale; if (e < 0.) discard; }
  vec3 way = uEye - p; float far = length(way);
  vBack = way / far; vRight = normalize(cross(uUp, vBack)); vUp = cross(vBack, vRight);
  seen();
  color = vec4(mix(fog, color.rgb + glow.rgb * glowing, exp(-far * haze)), isAt.w);
  speed = vec4(isAt.xy / isAt.w - wasAt.xy / wasAt.w, 0, 1);
}`)
const SHAPEV = `${HEAD}invariant gl_Position; layout(location=0) in vec3 pos; uniform mat4 lens; void main() { gl_Position = lens * vec4(pos, 1); }`

const FLAT = `${HEAD}void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`
// four samples to a pixel, and lines where the surface behind lies much deeper
const DOWN = `${HEAD}
layout(location=0) out vec4 color; layout(location=1) out vec4 glow;
uniform sampler2D big, bigGlow, depth; uniform vec3 line; uniform float inside, zoom, half_; uniform ivec2 size;
float at(ivec2 q) { return texelFetch(depth, q, 0).r; }
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy) * 2; ivec2 o = ivec2(1, 0);
  color = (texelFetch(big, q, 0) + texelFetch(big, q + o, 0) + texelFetch(big, q + o.yx, 0) + texelFetch(big, q + 1, 0)) * .25;
  glow = vec4(((texelFetch(bigGlow, q, 0) + texelFetch(bigGlow, q + o, 0) + texelFetch(bigGlow, q + o.yx, 0) + texelFetch(bigGlow, q + 1, 0)) * .25).rgb, 1);
  if (inside <= 0. || color.a <= 0.) return;
  float d = at(q);
  if (d >= 1.) return;
  int r = max(1, int(max(1., inside * .7) * 2.)); float most = 0.;
  ivec2 ways[4] = ivec2[4](ivec2(1, 0), ivec2(0, 1), ivec2(1, 1), ivec2(1, -1));
  for (int i = 0; i < 4; i++) {
    ivec2 s = q - ways[i] * r, e = q + ways[i] * r;
    if (min(min(s.x, s.y), min(e.x, e.y)) < 0 || max(s.x, e.x) >= size.x * 2 || max(s.y, e.y) >= size.y * 2) continue;
    float a = at(s), b = at(e);
    if (a >= 1. || b >= 1.) continue;
    most = max(most, (a + b - d * 2.) * 2. * half_ * 1.02);
  }
  float edge = 2.4 * inside / (zoom * 2.) + half_ * .012, k = clamp((most - edge) / edge, 0., 1.);
  color.rgb = mix(color.rgb, line * color.a, k * k * (3. - 2. * k));
}`
const NEAR = `${HEAD}
out vec4 o; uniform sampler2D src; uniform int reach; uniform ivec2 size;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy); int best = 255;
  for (int x = -reach; x <= reach; x++) if (q.x + x >= 0 && q.x + x < size.x && texelFetch(src, q + ivec2(x, 0), 0).a >= .55) best = min(best, abs(x));
  o = vec4(float(best) / 255.);
}`
// twice a flat blur is a tent; the second pass goes the other way
const BLUR = `${HEAD}
out vec4 o; uniform sampler2D src; uniform int radius; uniform ivec2 way, size; uniform int skip;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy) * skip; vec3 sum = vec3(0); float all = float(radius * 2 + 1); all *= all;
  for (int i = -radius * 2; i <= radius * 2; i++) {
    ivec2 e = q + way * i * skip;
    if (e.x < 0 || e.y < 0 || e.x >= size.x || e.y >= size.y) continue;
    vec3 c = texelFetch(src, e, 0).rgb;
    // not over the edge: there stands what is left of another picture
    ivec2 f = min(e + 1, size - 1);
    if (skip == 2) c = (c + texelFetch(src, ivec2(f.x, e.y), 0).rgb + texelFetch(src, ivec2(e.x, f.y), 0).rgb + texelFetch(src, f, 0).rgb) * .25;
    sum += c * float(radius * 2 + 1 - abs(i));
  }
  o = vec4(sum / all, 1);
}`
const LAST = `${HEAD}
out vec4 o; uniform sampler2D src, near, halo; uniform vec3 line; uniform float ink, levels; uniform bool glows; uniform ivec2 size, corner; uniform float grid;
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main() {
  ivec2 q = ivec2((gl_FragCoord.xy - vec2(corner)) * grid);
  vec4 c = texelFetch(src, q, 0);
  if (glows) {
    vec3 g = texture(halo, (vec2(q) + .5) / 2. / vec2(textureSize(halo, 0))).rgb * .75;
    float top = max(g.x, max(g.y, g.z));
    if (top >= .0015) { c.rgb += g; c.a = max(c.a, clamp(srgb(vec3(top)).x, 0., 1.)); }
  }
  if (ink > 0. && c.a < .996) {
    float best = 1e9; int reach = int(ink) + 1;
    for (int y = -reach; y <= reach; y++) {
      if (q.y + y < 0 || q.y + y >= size.y) continue;
      float x = texelFetch(near, q + ivec2(0, y), 0).r * 255.;
      if (x < 254.) best = min(best, x * x + float(y * y));
    }
    float cover = clamp(ink + .55 - sqrt(best), 0., 1.);
    if (cover > c.a) { c.rgb += line * (cover - c.a); c.a = cover; }
  }
  if (c.a < .004) { o = vec4(0); return; }
  vec3 rgb = srgb(clamp(c.rgb / c.a, 0., 1.));
  if (levels >= 2.) rgb = floor(rgb * (levels - 1.) + .5) / (levels - 1.);
  o = vec4(rgb * c.a, c.a);
}`

const OPTIONS = { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }
const maker = (gl) => (vs, fs, caught) => {
  const p = gl.createProgram()
  for (const [kind, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(kind)
    gl.shaderSource(s, code)
    gl.compileShader(s)
    gl.attachShader(p, s)
  }
  if (caught) gl.transformFeedbackVaryings(p, caught, gl.INTERLEAVED_ATTRIBS)
  gl.linkProgram(p)
  return p
}
function compile(gl) {
  const program = maker(gl)
  return { pose: program(POSE, NONE, ['pos', 'norm']), sky: program(SKYV, NONE), sun: program(SUNV, NONE), main: program(MAINV, MAINF), lit: program(MAINV, NONE, ['open']), first: program(QUICKV, NONE), quick: program(QUICKV, QUICKF), fine: program(QUICKV, QUICKF.replace('return sum * .25;', 'if (sum >= 4.) return 1.;')), down: program(FLAT, DOWN), near: program(FLAT, NEAR), blur: program(FLAT, BLUR), last: program(FLAT, LAST) }
}
/** What a film needs besides, for `createArtist(canvas, { ...warm, ...lenses(gl) })`. */
export function lenses(gl) {
  const make = maker(gl)
  // without a way to leave a point out, the chip knows before it paints what is hidden
  return { lens: make(LENSV, LENSF.replace('  if (p.y < cut) discard;\n', '').replace(/  if \(born\.y > 0\.\) \{[^\n]*\n/g, '')), rises: make(LENSV, LENSF), shape: make(SHAPEV, NONE) }
}
/** Lets the graphics chip make its programs beside the page, so that nothing on it stands still. Give the answer to createArtist.
 *  `from`: the address of surfaces.webp, which saves the third of a second that it takes to calculate them. */
export async function warmUp(canvas, from) {
  const gl = canvas.getContext('webgl2', OPTIONS)
  if (!gl) return undefined
  const beside = gl.getExtension('KHR_parallel_shader_compile'), programs = compile(gl)
  gl.flush()
  const tiles = from && fetched(from).catch(() => undefined)
  for (let i = 0; beside && i < 400 && !Object.values(programs).every((p) => gl.getProgramParameter(p, beside.COMPLETION_STATUS_KHR)); i++) await new Promise((r) => setTimeout(r, 25))
  return { ...programs, tiles: await tiles }
}
async function fetched(from) {
  const i = await createImageBitmap(await (await fetch(from)).blob(), { colorSpaceConversion: 'none' }), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })
  c.width = i.width; c.height = i.height
  g.drawImage(i, 0, 0)
  return new Uint8Array(g.getImageData(0, 0, i.width, i.height).data.buffer)
}

export function createArtist(canvas, warm) {
  const gl = canvas.getContext('webgl2', OPTIONS)
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null

  const { tiles, ...ready } = warm ?? {}, programs = warm ? ready : compile(gl)
  const places = {}
  for (const [name, p] of Object.entries(programs)) {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join(' ')} ${gl.getProgramInfoLog(p)}`)
    places[name] = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const u = gl.getActiveUniform(p, i), key = u.name.replace('[0]', '')
      places[name][key] = [gl.getUniformLocation(p, u.name), u.type]
    }
  }
  let now
  const use = (name) => { now = name; gl.useProgram(programs[name]) }
  /** Uniforms by name; what a program does not have is passed over. */
  const set = (all) => {
    for (const [k, v] of Object.entries(all)) {
      const u = places[now][k]
      if (!u) continue
      const [at, type] = u
      if (type === gl.FLOAT) gl.uniform1f(at, v)
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, v)
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, v)
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, v)
      else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(at, false, v)
      else if (type === gl.INT_VEC2) gl.uniform2iv(at, v)
      else if (type === gl.INT || type === gl.BOOL) gl.uniform1i(at, v)
      else { gl.activeTexture(gl.TEXTURE0 + v[0]); gl.bindTexture(type === gl.SAMPLER_2D_ARRAY ? gl.TEXTURE_2D_ARRAY : type === gl.SAMPLER_3D ? gl.TEXTURE_3D : gl.TEXTURE_2D, v[1]); gl.uniform1i(at, v[0]) }
    }
  }
  let chances = null
  const table = () => {
    const t = gl.createTexture(), d = new Uint8Array(64 ** 3)
    for (let i = 0, h = 7; i < d.length; i++) { h = Math.imul(h ^ (h >>> 15), 1103515245) + 12345 + i | 0; d[i] = (h ^ (h >>> 13)) >>> 16 & 255 }
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_3D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 64, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, d); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT)
    return t
  }
  const texture = (inner, wide, high, format, type, data = null, filter = gl.NEAREST) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE7)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, wide, high, 0, format, type, data)
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    return t
  }
  const deep = (wide, high, shadow) => {
    const t = texture(gl.DEPTH_COMPONENT24, wide, high, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, shadow ? gl.LINEAR : gl.NEAREST)
    if (shadow) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL) }
    return t
  }
  const target = (colors, depth) => {
    const f = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    colors.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0))
    if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0)
    gl.drawBuffers(colors.length ? colors.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE])
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('this graphics chip has no targets for light')
    return f
  }

  const skyMap = deep(SKY * 7, SKY * 4), sunMap = deep(SUN, SUN, true), rimMap = deep(SUN, SUN, true)
  const skyTo = target([], skyMap), sunTo = target([], sunMap), rimTo = target([], rimMap)
  const tiled = tiles?.length === TILE * TILE * 4 * LAYERS ? tiles : surfaces()
  const surface = gl.createTexture(), sharp = gl.getExtension('EXT_texture_filter_anisotropic')
  gl.activeTexture(gl.TEXTURE4)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, surface)
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, TILE, TILE, LAYERS, 0, gl.RGBA, gl.UNSIGNED_BYTE, cracked(tiled))
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  if (sharp) gl.texParameterf(gl.TEXTURE_2D_ARRAY, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4)
  const empty = gl.createVertexArray(), caught = gl.createTransformFeedback()
  const skyLists = { right: skies.flatMap((s) => s.right), up: skies.flatMap((s) => s.up), dir: skies.flatMap((s) => s.back) }

  // the pictures in between, as large as the largest so far
  let room = null
  function make(wide, high) {
    if (room && room.wide >= wide && room.high >= high) return
    if (room) { room.all.forEach((t) => gl.deleteTexture(t)); room.to.forEach((f) => gl.deleteFramebuffer(f)) }
    wide = ceil(max(wide, room?.wide ?? 0) / 32) * 32; high = ceil(max(high, room?.high ?? 0) / 32) * 32
    const light = (w, h, filter) => texture(gl.RGBA16F, w, h, gl.RGBA, gl.HALF_FLOAT, null, filter)
    const big = light(wide * 2, high * 2), bigGlow = light(wide * 2, high * 2), depth = deep(wide * 2, high * 2)
    const small = light(wide, high), glow = light(wide, high), near = texture(gl.RGBA8, wide, high, gl.RGBA, gl.UNSIGNED_BYTE)
    const haloA = light(wide / 2, high / 2), haloB = light(wide / 2, high / 2, gl.LINEAR)
    const bigTo = target([big, bigGlow], depth), smallTo = target([small, glow]), nearTo = target([near]), haloATo = target([haloA]), haloBTo = target([haloB])
    room = { wide, high, big, bigGlow, depth, small, glow, near, haloA, haloB, bigTo, smallTo, nearTo, haloATo, haloBTo, all: [big, bigGlow, depth, small, glow, near, haloA, haloB], to: [bigTo, smallTo, nearTo, haloATo, haloBTo] }
  }

  // for the quick way: the chip itself smooths the edges, so that light is reckoned once for a pixel and not four times
  const SAMPLES = min(4, gl.getParameter(gl.MAX_SAMPLES), gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)?.[0] ?? 0)
  let edge = null
  function makeEdge(wide, high) {
    if (edge && edge.wide >= wide && edge.high >= high) return edge
    if (edge) { edge.all.forEach((b) => gl.deleteRenderbuffer(b)); gl.deleteFramebuffer(edge.to); edge.out.forEach((f) => gl.deleteFramebuffer(f)) }
    wide = max(wide, edge?.wide ?? 0); high = max(high, edge?.high ?? 0)
    const to = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, to)
    const all = [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.RGBA16F, gl.COLOR_ATTACHMENT1], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([kind, place]) => {
      const b = gl.createRenderbuffer()
      gl.bindRenderbuffer(gl.RENDERBUFFER, b)
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, SAMPLES, kind, wide, high)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, place, gl.RENDERBUFFER, b)
      return b
    })
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    return edge = { wide, high, to, all, out: [], room: null }
  }
  /** what was drawn with smooth edges, into the textures of the next steps */
  function resolve(w, h) {
    if (edge.room !== room) { edge.out.forEach((f) => gl.deleteFramebuffer(f)); edge.out = [target([room.small]), target([room.glow])]; edge.room = room }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, edge.to)
    edge.out.forEach((f, i) => {
      gl.readBuffer(gl.COLOR_ATTACHMENT0 + i)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, f)
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    })
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.DEPTH_ATTACHMENT])
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  function caughtIn(b, draw) {
    gl.enable(gl.RASTERIZER_DISCARD)
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, caught)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, b)
    gl.beginTransformFeedback(gl.POINTS)
    draw()
    gl.endTransformFeedback()
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
    gl.disable(gl.RASTERIZER_DISCARD)
  }
  const buffer = (kind, data, how) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, how); return b }

  function load({ points, tris, bones, index }) {
    const count = points.length / 16, turned = tris.length
    gl.bindVertexArray(null)
    const rest = buffer(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW), posed = buffer(gl.ARRAY_BUFFER, count * 24, gl.DYNAMIC_COPY)
    const attrib = (at, n, stride, from) => { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, stride, from) }
    const still = gl.createVertexArray()
    gl.bindVertexArray(still)
    gl.bindBuffer(gl.ARRAY_BUFFER, rest)
    attrib(0, 3, 64, 0); attrib(1, 3, 64, 12); attrib(3, 4, 64, 32); attrib(4, 4, 64, 48)
    const moving = gl.createVertexArray()
    gl.bindVertexArray(moving)
    const corners = buffer(gl.ELEMENT_ARRAY_BUFFER, tris, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, posed)
    attrib(0, 3, 24, 0); attrib(1, 3, 24, 12)
    gl.bindBuffer(gl.ARRAY_BUFFER, rest)
    attrib(2, 3, 64, 0); attrib(3, 2, 64, 24); attrib(5, 3, 64, 12)
    const lit = buffer(gl.ARRAY_BUFFER, count * 4, gl.DYNAMIC_COPY), hasty = gl.createVertexArray()
    gl.bindVertexArray(hasty)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, corners)
    gl.bindBuffer(gl.ARRAY_BUFFER, posed)
    attrib(0, 3, 24, 0); attrib(1, 3, 24, 12)
    gl.bindBuffer(gl.ARRAY_BUFFER, rest)
    attrib(2, 3, 64, 0); attrib(3, 2, 64, 24); attrib(5, 3, 64, 12)
    gl.bindBuffer(gl.ARRAY_BUFFER, lit)
    attrib(4, 1, 4, 0)
    gl.bindVertexArray(null)
    // what is written to on the chip may not be held anywhere else
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    let found = false
    // for films: this picture and the one before, by turns
    let pair = null, turn = 0
    const pairs = () => {
      const both = [posed, buffer(gl.ARRAY_BUFFER, count * 24, gl.DYNAMIC_COPY)], ways = both.map((b, i) => {
        const v = gl.createVertexArray()
        gl.bindVertexArray(v)
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, corners)
        gl.bindBuffer(gl.ARRAY_BUFFER, b); attrib(0, 3, 24, 0); attrib(1, 3, 24, 12)
        gl.bindBuffer(gl.ARRAY_BUFFER, rest); attrib(2, 3, 64, 0); attrib(3, 2, 64, 24); attrib(5, 3, 64, 12)
        gl.bindBuffer(gl.ARRAY_BUFFER, lit); attrib(4, 1, 4, 0)
        gl.bindBuffer(gl.ARRAY_BUFFER, both[1 - i]); attrib(6, 3, 24, 0)
        gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null)
        return v
      })
      return { both, ways, first: true }
    }

    const n = index.bones, moments = bones.length / 12 / n
    const boneMap = texture(gl.RGBA32F, n * 3, moments, gl.RGBA, gl.FLOAT, bones)
    const colors = new Float32Array(index.palette.length * 16)
    index.palette.forEach(([r, g, b, strong, often, sort, stuff, made, cr = 0, cg = 0, cb = 0, lit = -1, er = 0, eg = 0, eb = 0, tip = -1], i) => { colors.set([r, g, b, sort], i * 4); colors.set([strong, often, made ?? MADE_OF[stuff] ?? 0, 0], (index.palette.length + i) * 4); colors.set([cr, cg, cb, lit], (index.palette.length * 2 + i) * 4); colors.set([er, eg, eb, tip], (index.palette.length * 3 + i) * 4) })
    const palette = texture(gl.RGBA32F, index.palette.length, 4, gl.RGBA, gl.FLOAT, colors)

    // the outermost points on each bone, whichever way you look: they tell how far a moment reaches
    const best = new Float32Array(n * WAYS.length).fill(-1e9), who = new Int32Array(n * WAYS.length).fill(-1)
    let glows = index.light.cavity_glow > 0
    for (let i = 0; i < count; i++) {
      const o = i * 16, x = points[o], y = points[o + 1], z = points[o + 2]
      const c = index.palette[points[o + 6]]
      if (c[5] === 2 || c[11] > 0 || c[15] > 0) glows = true
      for (let k = 0; k < 4; k++) {
        if (points[o + 12 + k] <= 0) continue
        const at = points[o + 8 + k] * WAYS.length
        for (let w = 0; w < WAYS.length; w++) {
          const q = WAYS[w], d = x * q[0] + y * q[1] + z * q[2]
          if (d > best[at + w]) { best[at + w] = d; who[at + w] = i }
        }
      }
    }
    const outer = [...new Set(who)].filter((i) => i >= 0)
    const nth = new Map(outer.map((i, k) => [i, k]))
    const parts = Array.from({ length: n }, (_, j) => [...new Set(who.subarray(j * WAYS.length, (j + 1) * WAYS.length))].filter((i) => i >= 0).map((i) => nth.get(i))).filter((p) => p.length > 2)
    const hulls = []
    function hull(m) {
      return hulls[m] ??= outer.map((i) => {
        const o = i * 16, out = [0, 0, 0]
        for (let k = 0; k < 4; k++) {
          const w = points[o + 12 + k], at = (m * n + points[o + 8 + k]) * 12
          if (w > 0) for (let r = 0; r < 3; r++) out[r] += w * (bones[at + r * 4] * points[o] + bones[at + r * 4 + 1] * points[o + 1] + bones[at + r * 4 + 2] * points[o + 2] + bones[at + r * 4 + 3])
        }
        return out
      })
    }
    const spans = []
    const span = (m) => (spans[m] ??= hull(m).reduce((s, p) => [[0, 1, 2].map((i) => min(s[0][i], p[i])), [0, 1, 2].map((i) => max(s[1][i], p[i]))], [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]))

    const st = index.light
    const figure = {
      index, moments,
      /** What a moment covers, in pixels seen from the feet; up is negative. `edge` of it on every side is room for line and glow. */
      box(m, { zoom, yaw = 32, pitch = 26, outline = 0 }) {
        const ax = viewAxes(yaw * PI / 180, pitch * PI / 180), edge = outline + 3 + (glows ? ceil(index.height * zoom / 40) : 0)
        let l = 1e9, r = -1e9, t = 1e9, b = -1e9
        for (const p of hull(m)) { const x = dot(p, ax.right) * zoom, y = -dot(p, ax.up) * zoom; l = min(l, x); r = max(r, x); t = min(t, y); b = max(b, y) }
        const left = floor(l - edge), top = floor(t - edge)
        return { left, top, wide: ceil(r + edge) - left, high: ceil(b + edge) - top, edge }
      },
      /** Other bones for moment `m`, 12 numbers each: for a figure that is played (`live` of bloodrig.js). */
      pose(now, m = 0) {
        bones.set(now, m * n * 12)
        hulls[m] = spans[m] = undefined
        gl.activeTexture(gl.TEXTURE7)
        gl.bindTexture(gl.TEXTURE_2D, boneMap)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, m, n * 3, 1, gl.RGBA, gl.FLOAT, now)
      },
      /** The outermost points of a moment, bone by bone, in metres: for its shadow on the floor. */
      outline(m = 0) { const all = hull(m); return parts.map((p) => p.map((i) => all[i])) },
      /** From any side: how far these moments reach across, up, and on the floor, in metres. */
      reach(from, to) {
        const out = { across: 0, up: 0, floor: 0 }
        for (let m = from; m < to; m++) for (const [x, y, z] of hull(m)) {
          const r = sqrt(x * x + z * z)
          out.across = max(out.across, r)
          out.up = max(out.up, y)
          if (y < 0.12 * index.height) out.floor = max(out.floor, r)
        }
        return out
      },
      /** `pulse`: [where the beat is 0..1, how strong 0..1, how much the whitest light runs through all colours 0..1, 0]. `quick`: for movement that is drawn anew for every picture on the screen; the light of the sky, most of the work, is only looked for again with `anew`; 'fine' has softer shadows. `over`: lies over what is there already, for several figures in one picture. */
      draw({ from = 0, to = from, mix = 0 }, { zoom, yaw = 32, pitch = 26, outline = 0 }, { x = 0, y = 0, wide, high, footX, footY }, { quick = false, anew = false, pulse = [0, 0, 0, 0], over = false } = {}) {
        const [lo0, hi0] = span(from), [lo1, hi1] = span(to)
        const lo = [0, 1, 2].map((i) => min(lo0[i], lo1[i])), hi = [0, 1, 2].map((i) => max(hi0[i], hi1[i]))
        const mid = mul(add(lo, hi), 0.5), size = add(hi, mul(lo, -1)), half_ = sqrt(dot(size, size)) / 2 + 0.01
        const ax = viewAxes(yaw * PI / 180, pitch * PI / 180), front = [sin(yaw * PI / 180), 0, cos(yaw * PI / 180)]
        const sun = axesTo(norm(add(add(mul(ax.right, st.from[0]), [0, st.from[1], 0]), mul(front, st.from[2]))))
        const rim = axesTo(norm(add(add(mul(ax.right, 0.48), [0, 0.42, 0]), mul(front, -0.77))))
        // pixel art is drawn small and blown up
        const grid = st.pixels >= 16 ? min(1, st.pixels / (index.height * zoom * 1.6)) : 1
        const w = ceil(wide * grid), h = ceil(high * grid), z = zoom * grid
        const inside = grid < 1 ? 0 : st.ink * index.height * zoom * 1.5 / 512
        const ink = grid < 1 ? (outline || st.ink ? 1 : 0) : outline || (inside > 0 ? max(1, floor(inside + 0.5)) : 0)
        make(w, h)

        gl.disable(gl.BLEND)
        gl.disable(gl.DEPTH_TEST)
        gl.disable(gl.SCISSOR_TEST)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        use('pose')
        set({ bones: [0, boneMap], moment: [from, to], mixed: mix })
        gl.bindVertexArray(still)
        gl.enable(gl.RASTERIZER_DISCARD)
        gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, caught)
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, posed)
        gl.beginTransformFeedback(gl.POINTS)
        gl.drawArrays(gl.POINTS, 0, count)
        gl.endTransformFeedback()
        gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
        gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
        gl.disable(gl.RASTERIZER_DISCARD)

        gl.bindVertexArray(moving)
        gl.enable(gl.DEPTH_TEST)
        gl.enable(gl.CULL_FACE)
        gl.depthFunc(gl.LEQUAL)
        gl.depthMask(true)
        if (!quick || anew || !found) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, skyTo)
          gl.viewport(0, 0, SKY * 7, SKY * 4)
          gl.clearDepth(1)
          gl.clear(gl.DEPTH_BUFFER_BIT)
          use('sky')
          set({ ...skyLists, mid, half_ })
          for (const side of [0, 1]) {
            gl.cullFace(side ? gl.FRONT : gl.BACK)
            set({ side })
            gl.drawElementsInstanced(gl.TRIANGLES, turned, gl.UNSIGNED_INT, 0, SKIES)
          }
        }
        if (quick && (anew || !found)) {
          found = true
          gl.bindFramebuffer(gl.FRAMEBUFFER, null)
          use('lit')
          set({ ...skyLists, sky: [0, skyMap], mid, half_ })
          gl.enable(gl.RASTERIZER_DISCARD)
          gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, caught)
          gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, lit)
          gl.beginTransformFeedback(gl.POINTS)
          gl.drawArrays(gl.POINTS, 0, count)
          gl.endTransformFeedback()
          gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
          gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
          gl.disable(gl.RASTERIZER_DISCARD)
        }
        if (quick) gl.bindVertexArray(hasty)
        gl.cullFace(gl.BACK)
        gl.viewport(0, 0, SUN, SUN)
        use('sun')
        for (const [to_, a] of quick ? [[sunTo, sun]] : [[sunTo, sun], [rimTo, rim]]) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, to_)
          gl.clear(gl.DEPTH_BUFFER_BIT)
          set({ right: a.right, up: a.up, dir: a.back, mid, half_ })
          gl.drawElements(gl.TRIANGLES, turned, gl.UNSIGNED_INT, 0)
        }

        const soft = quick && SAMPLES > 1 && !inside, k = soft ? 1 : 2
        if (soft) makeEdge(w, h)
        gl.bindFramebuffer(gl.FRAMEBUFFER, soft ? edge.to : room.bigTo)
        gl.viewport(0, 0, w * k, h * k)
        // only the corner this picture needs: the surfaces are as large as the largest so far
        gl.enable(gl.SCISSOR_TEST)
        gl.scissor(0, 0, w * k, h * k)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        if (quick) {
          // first what is in front, then light for that alone
          use('first')
          set({ mid, half_, vRight: ax.right, vUp: ax.up, vBack: ax.back, view: [2 * z / w, 2 * z / h, 2 * footX * grid / w - 1, 1 - 2 * footY * grid / h] })
          gl.colorMask(false, false, false, false)
          gl.drawElements(gl.TRIANGLES, turned, gl.UNSIGNED_INT, 0)
          gl.colorMask(true, true, true, true)
        }
        use(quick === 'fine' ? 'fine' : quick ? 'quick' : 'main')
        set({
          ...skyLists, sky: [0, skyMap], palette: [1, palette], sunMap: [2, sunMap], rimMap: [3, rimMap], mid, half_,
          vRight: ax.right, vUp: ax.up, vBack: ax.back, view: [2 * z / w, 2 * z / h, 2 * footX * grid / w - 1, 1 - 2 * footY * grid / h],
          sunR: sun.right, sunU: sun.up, sunD: sun.back, rimR: rim.right, rimU: rim.up, rimD: rim.back, key: st.key, back: st.back, fill: st.fill,
          sRim: st.rim, sMetal: st.metal, sGloss: st.gloss, sGrain: st.grain, sWear: st.wear, sGradient: st.gradient, sSaturation: st.saturation, sContrast: st.contrast,
          sBands: st.bands, sGlow: st.glow, plain: st.plain, graded: st.graded, pulse, surface: [4, surface], hollow: [...(st.hollow ?? [0, 0, 0]), st.cavity ?? 0], cavityGlow: st.cavity_glow ?? 0, patches: st.patches ?? 0, scale: (1.75 / max(.05, index.height)) ** .7, rough: st.bands >= 1 || st.pixels >= 16 ? 0 : st.rough ?? 1,
        })
        gl.drawElements(gl.TRIANGLES, turned, gl.UNSIGNED_INT, 0)

        gl.disable(gl.DEPTH_TEST)
        gl.disable(gl.CULL_FACE)
        gl.bindVertexArray(empty)
        const pass = (to_, name, wide_, high_, all) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, to_)
          gl.viewport(0, 0, wide_, high_)
          gl.scissor(0, 0, wide_, high_)
          use(name)
          set(all)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
        }
        if (soft) resolve(w, h)
        else pass(room.smallTo, 'down', w, h, { big: [0, room.big], bigGlow: [1, room.bigGlow], depth: [2, room.depth], line: st.line, inside, zoom: z, half_, size: [w, h] })
        if (ink) pass(room.nearTo, 'near', w, h, { src: [0, room.small], reach: ink + 1, size: [w, h] })
        if (glows) {
          const radius = max(1, floor(index.height * z * 1.5 / 144 + 0.5))
          // clean first: the light of the last picture may stand in the rest of the texture
          gl.scissor(0, 0, ceil(w / 2) + radius * 2 + 2, ceil(h / 2) + radius * 2 + 2)
          for (const t of [room.haloATo, room.haloBTo]) { gl.bindFramebuffer(gl.FRAMEBUFFER, t); gl.clear(gl.COLOR_BUFFER_BIT) }
          const w2 = ceil(w / 2), h2 = ceil(h / 2)
          pass(room.haloATo, 'blur', w2, h2, { src: [0, room.glow], radius, way: [1, 0], size: [w, h], skip: 2 })
          pass(room.haloBTo, 'blur', w2, h2, { src: [0, room.haloA], radius, way: [0, 1], size: [w2, h2], skip: 1 })
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.disable(gl.SCISSOR_TEST)
        const low = canvas.height - y - high
        gl.viewport(x, low, wide, high)
        use('last')
        set({ src: [0, room.small], near: [1, room.near], halo: [2, room.haloB], line: st.line, ink, levels: st.levels, glows, size: [w, h], corner: [x, low], grid })
        if (over) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA) }
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      },
      // ---- through a lens, in four steps: where its points are, what it covers for others, its own light, and then the picture
      moves({ from = 0, to = from, mix = 0 }, fresh = false) {
        pair ??= pairs()
        figure.at = [from, to]
        const times = pair.first || fresh ? 2 : 1
        pair.first = false
        gl.disable(gl.BLEND)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        use('pose')
        set({ bones: [0, boneMap], moment: [from, to], mixed: mix })
        for (let i = 0; i < times; i++) { turn = 1 - turn; gl.bindVertexArray(still); caughtIn(pair.both[turn], () => gl.drawArrays(gl.POINTS, 0, count)) }
      },
      covers(lens) {
        use('shape')
        set({ lens })
        gl.bindVertexArray(pair.ways[turn])
        gl.drawElements(gl.TRIANGLES, turned, gl.UNSIGNED_INT, 0)
      },
      /** `lamp`: from where the light comes, seen from the figure. `anew`: look again how much sky every point sees; now and then is enough. */
      lights(lamp, behind, anew = true) {
        const [lo0, hi0] = span(figure.at[0]), [lo1, hi1] = span(figure.at[1])
        const lo = [0, 1, 2].map((i) => min(lo0[i], lo1[i])), hi = [0, 1, 2].map((i) => max(hi0[i], hi1[i]))
        const mid = mul(add(lo, hi), 0.5), size = add(hi, mul(lo, -1)), half_ = sqrt(dot(size, size)) / 2 + 0.01, sun = axesTo(norm(lamp)), rim = axesTo(norm(behind))
        gl.bindVertexArray(pair.ways[turn])
        gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND)
        gl.clearDepth(1)
        if (anew || !figure.lit) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, skyTo)
          gl.viewport(0, 0, SKY * 7, SKY * 4)
          gl.clear(gl.DEPTH_BUFFER_BIT)
          use('sky')
          set({ ...skyLists, mid, half_ })
          for (const side of [0, 1]) { gl.cullFace(side ? gl.FRONT : gl.BACK); set({ side }); gl.drawElementsInstanced(gl.TRIANGLES, turned, gl.UNSIGNED_INT, 0, SKIES) }
          gl.bindFramebuffer(gl.FRAMEBUFFER, null)
          use('lit')
          set({ ...skyLists, sky: [0, skyMap], mid, half_ })
          // what is written to may not be bound to be read: the way without that buffer
          gl.bindVertexArray(moving)
          gl.bindBuffer(gl.ARRAY_BUFFER, pair.both[turn]); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindBuffer(gl.ARRAY_BUFFER, null)
          caughtIn(lit, () => gl.drawArrays(gl.POINTS, 0, count))
          gl.bindVertexArray(pair.ways[turn])
        }
        gl.cullFace(gl.BACK)
        gl.viewport(0, 0, SUN, SUN)
        use('sun')
        gl.bindFramebuffer(gl.FRAMEBUFFER, sunTo)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        set({ right: sun.right, up: sun.up, dir: sun.back, mid, half_ })
        gl.drawElements(gl.TRIANGLES, turned, gl.UNSIGNED_INT, 0)
        figure.lit = { mid, half_, sun, rim }
      },
      /** Into what is bound. `view`: lens, lensWas, uEye, uUp, others, thrown, fires, fireColor, fog, haze, glowing, cut, born; `strong`: how much of each light. */
      shows(view, [key, back, fill] = [[1, 1, 1], [1, 1, 1], [1, 1, 1]], mirrored = false) {
        const { mid, half_, sun, rim } = figure.lit, times = (a, b) => a.map((x, i) => x * b[i])
        gl.bindVertexArray(pair.ways[turn])
        gl.cullFace(mirrored ? gl.FRONT : gl.BACK)
        use(mirrored || view.born?.[1] > 0 ? 'rises' : 'lens')
        set({
          chances: [6, chances ??= table()],          palette: [1, palette], sunMap: [2, sunMap], surface: [4, surface], mid, half_,
          sunR: sun.right, sunU: sun.up, sunD: sun.back, rimR: rim.right, rimU: rim.up, rimD: rim.back, key: times(st.key, key), back: times(st.back, back), fill: times(st.fill, fill),
          sRim: st.rim, sMetal: st.metal, sGloss: st.gloss, sGrain: st.grain, sWear: st.wear, sGradient: st.gradient, sSaturation: st.saturation, sContrast: st.contrast,
          sBands: st.bands, sGlow: st.glow, plain: st.plain, graded: st.graded, pulse: [0, 0, 0, 0], hollow: [...(st.hollow ?? [0, 0, 0]), st.cavity ?? 0], cavityGlow: st.cavity_glow ?? 0, patches: st.patches ?? 0, scale: (1.75 / max(.05, index.height)) ** .7, rough: st.rough ?? 1, born: [0, 0], ...view,
        })
        gl.drawElements(gl.TRIANGLES, turned, gl.UNSIGNED_INT, 0)
        gl.cullFace(gl.BACK)
      },
      /** Every moment on the canvas, packed in rows. `frames`: x, y, wide, high on it, and left, top seen from the feet. */
      sheet(look, widest = 4096) {
        const cuts = Array.from({ length: moments }, (_, m) => figure.box(m, look))
        const order = cuts.map((_, i) => i).sort((a, b) => cuts[b].high - cuts[a].high)
        const area = cuts.reduce((s, c) => s + (c.wide + 2) * (c.high + 2), 0)
        const wide = min(widest, max(...cuts.map((c) => c.wide), ceil(sqrt(area) * 1.05)))
        const frames = []
        let x = 0, y = 0, row = 0
        for (const i of order) {
          const c = cuts[i]
          if (x + c.wide > wide) { x = 0; y += row + 2; row = 0 }
          frames[i] = { x, y, ...c }
          x += c.wide + 2
          row = max(row, c.high)
        }
        canvas.width = wide; canvas.height = y + row
        frames.forEach((f, i) => figure.draw({ from: i }, look, { x: f.x, y: f.y, wide: f.wide, high: f.high, footX: -f.left, footY: -f.top }))
        return { wide, high: y + row, frames }
      },
      drop() {
        for (const b of [rest, posed, corners, lit]) gl.deleteBuffer(b)
        for (const a of [still, moving, hasty]) gl.deleteVertexArray(a)
        for (const t of [boneMap, palette]) gl.deleteTexture(t)
      },
    }
    return figure
  }

  return {
    load, gl,
    clear() { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) },
  }
}
