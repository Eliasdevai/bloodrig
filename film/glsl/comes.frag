#version 300 es
#define RISES
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;
// many figures, and what stands round them: of stone, cloth and metal like everybody else
in vec3 p, side, home, rest; in float born; in vec4 isAt, wasAt; flat in int idx; flat in float own, size; layout(location=0) out vec4 o; layout(location=1) out vec4 speed;
uniform sampler2D palette, grain; uniform sampler2DArray surface; uniform sampler2DShadow thrown; uniform mat4 others; uniform vec3 eye, lamp, key, back, behind, fill, fog, fireColor; uniform vec4 fires[6]; uniform float haze, cut, tall, fine;
const vec4 FEEL[11] = vec4[11](vec4(0), vec4(3.2, 5.5, .85, .5), vec4(2.2, 5., .55, 1.), vec4(3.4, 6., .9, 1.), vec4(3., 1.6, .5, .5), vec4(2.6, 11., 1., .6), vec4(2.4, 6., .9, .4), vec4(2.4, 6., 1., .4), vec4(2.6, 11., .95, 1.), vec4(1.7, 15., .9, .4), vec4(1.4, 7., 0., 1.));
vec4 touch(vec3 h, vec3 w, float n, float layer) { vec4 s = vec4(0); if (w.x > .05) s += w.x * texture(surface, vec3(h.zy * n, layer)); if (w.y > .05) s += w.y * texture(surface, vec3(h.xz * n, layer)); if (w.z > .05) s += w.z * texture(surface, vec3(h.xy * n, layer)); return s; }
void main() {
#ifdef RISES
  float e = born - home.y / tall + (texture(grain, (p.xz * 9. + home.y * 6.) / 64.).r - .5) * .16; if (e < 0. || p.y < cut) discard;
#else
  float e = 1.;
#endif
  vec4 a = texelFetch(palette, ivec2(idx, 0), 0); int made = int(texelFetch(palette, ivec2(idx, 1), 0).x + .5); vec3 way = eye - p; float far = length(way); way /= far; vec3 nn = normalize(side), c = a.rgb * (.72 + .56 * own); float shine = a.a > .5 && a.a < 1.5 ? .62 : .20, open = 1.; if (a.a > .5 && a.a < 1.5) c *= .48;
  if (made > 0) {
    vec4 f = FEEL[made]; f.x *= fine; vec3 w = pow(abs(normalize(rest)), vec3(4)); w /= w.x + w.y + w.z; w = max(vec3(0), w - .05); w /= w.x + w.y + w.z;
    vec3 hx = dFdx(home), hy = dFdy(home), px = dFdx(p), py = dFdy(p); vec4 t = touch(home, w, f.x, float(made - 1));
    vec2 up = vec2(touch(home + hx, w, f.x, float(made - 1)).r, touch(home + hy, w, f.x, float(made - 1)).r) - t.r; vec3 r1 = cross(py, nn), r2 = cross(nn, px); float det = dot(px, r1);
    vec3 slope = sign(det) * (up.x * r1 + up.y * r2) * f.y * .001 / fine * 1.6 / max(abs(det), 1e-9); float steep = length(slope); nn = normalize(nn - slope * min(1., 1.1 / max(steep, 1e-4)));
    // large stains over the small ones: nothing that old has one colour
    float old = texture(grain, (home.xy + home.zz * .7) * 1.3 / 64. * 4.).a * .6 + texture(grain, (home.zy + home.xx * .6) * .35 / 64. * 4.).a * .4;
    c *= mix(1., t.g * 2.1, f.z) * (fine < .9 ? .45 + 1.1 * old : 1.); shine *= mix(1., t.b * 2.2, f.w) * (made == 2 ? 1.5 : 1.); open = .55 + .45 * smoothstep(.15, .6, t.r);
  }
  // wet where the pool has been
  float wet = fine < .9 ? smoothstep(.55, .0, p.y + (texture(grain, p.xz * 2. / 64.).a - .5) * .7) : 0.; c *= 1. - .55 * wet; c = mix(c, c * vec3(1.5, .30, .32), wet * .7); shine += wet * 1.1;
  vec4 at = others * vec4(p + normalize(side) * .05, 1); float sun = 0.; for (int i = 0; i < 4; i++) sun += texture(thrown, at.xyz + vec3(vec2(i & 1, i >> 1) * 2. - 1., 0) * .00055) * .25;
  float foot = smoothstep(-.05, .55 * max(.3, tall * size * .25), p.y), ks = max(0., dot(nn, lamp)), kb = max(0., dot(nn, behind)), facing = max(0., dot(nn, way));
  // cold from above, and the red of the pool from below
  vec3 sky = mix(vec3(.50, .050, .060) * .55, fill * 1.35, nn.y * .5 + .5) * open * (.35 + .65 * foot);
  vec3 h1 = normalize(lamp + way), h2 = normalize(behind + way); float rough = mix(18., 70., clamp(shine * .4, 0., 1.));
  vec3 lightOn = key * ks * sun + back * kb * .55 * open + sky, seen = c * lightOn;
  seen += (key * sun * pow(max(0., dot(nn, h1)), rough) + back * pow(max(0., dot(nn, h2)), rough) * 1.1) * shine * .55 + back * pow(1. - facing, 4.) * open * (.10 + c) * .9 * (.4 + .6 * foot);
  for (int i = 0; i < 6; i++) { if (fires[i].w <= 0.) continue; vec3 d = fires[i].xyz - p; float q = dot(d, d); vec3 l = d / sqrt(q); seen += fireColor * fires[i].w / (q + .35) * (c * max(.08, dot(nn, l)) + pow(max(0., dot(nn, normalize(l + way))), 40.) * shine * .5); }
  if (a.a > 1.5 && a.a < 2.5) seen = a.rgb * 2.4;
#ifdef RISES
  float coat = smoothstep(.30, .0, e) * step(born, 1.5); if (!gl_FrontFacing && born < 1.5) { coat = 1.; lightOn *= .6; } seen = mix(seen, vec3(.34, .003, .014) * lightOn * 1.3 + pow(1. - facing, 3.) * back * .4, coat);
#endif
  float mist = exp(-far * haze * (1. + 1.3 * exp(-max(0., p.y) * .8)));
  o = vec4(mix(fog, seen, mist), isAt.w); speed = vec4(isAt.xy / isAt.w - wasAt.xy / wasAt.w, 0, 1);
}
