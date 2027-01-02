#version 300 es
precision highp float; precision highp sampler2D;
// what lies round the pool: a moon of blood, torn clouds, mountains one behind the other and a city nobody lives in any more
in vec2 q; layout(location=0) out vec4 o; layout(location=1) out vec4 speed;
uniform sampler2D grain; uniform vec3 forth, right, up, eye, fog; uniform vec2 opens; uniform mat4 lensWas; uniform float time, here, flip, bolt; uniform vec3 moonAt, hot, cold; uniform float moonWide; uniform vec2 stands;
vec4 g(vec2 v) { return texture(grain, v / 64.); }
float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); }
// how high a range of mountains is, seen in a direction
// whole turns only, or there would be a seam where the circle closes
float range(float az, float k, float s) { float t = az / 6.2831853; return texture(grain, vec2(t * k + s * .137, s * .0266)).a * .62 + abs(texture(grain, vec2(t * k * 3. - s * .21, s * .036)).r - .5) * .36 + texture(grain, vec2(t * k * 9. + s * .3, s * .0156)).r * .07; }
// towers: how high the town is there, and how near to the middle of one
vec3 town(float az, float wide, float s) {
  float c = az / wide, all = floor(6.2831853 / wide + .5), i = floor(c), best = 0., mid = 0., id = 0.;
  for (float k = -1.; k <= 1.; k++) {
    float j = i + k, u = mod(j + all * 8., all), r = h1(u + s), w = .18 + .30 * h1(u * 1.7 + s + 3.), x = abs(c - j - .5 - (h1(u + s + 9.) - .5) * .5);
    float t = .25 + .75 * r * r, roof = r > .45 ? max(0., 1. - x / (w * 1.15)) * .42 * r : (fract(x * 9.) > .5 ? .025 : 0.);
    float y = x < w ? t : 0.; if (x < w * (r > .45 ? 1.15 : 1.)) y = max(y, t * .96 + roof * step(x, w * 1.15));
    if (y > best) { best = y; mid = x / w; id = j; }
  }
  return vec3(best, mid, id);
}
void main() {
  vec2 s = (q * 2. - 1.) * opens; vec3 d = normalize(forth + right * s.x + up * s.y); d.y *= flip;
  float el = d.y, az = atan(d.x, -d.z), low = max(el, 0.);
  vec3 m = normalize(moonAt); float a = dot(d, m), r = acos(clamp(a, -1., 1.)) / moonWide, near_ = exp(-r * .20);
  // night is blue, and only where the moon is it burns
  vec3 c = mix(mix(cold * vec3(.018, .024, .050), hot * vec3(.100, .010, .018), near_), cold * vec3(.0030, .0050, .0150), smoothstep(0., .45, pow(low, .8)));
  // the moon, with its seas and a ring of light
  vec3 mx = normalize(cross(vec3(0, 1, 0), m)), my = cross(m, mx); vec2 on = vec2(dot(d, mx), dot(d, my)) / moonWide;
  if (r < 1.02) { float seas = g(on * 3.1 + 5.).a * .9 + g(on * 9. + 2.).r * .25, edge = sqrt(max(0., 1. - r * r)); vec3 face = mix(mix(vec3(1), hot, .8) * vec3(1.15, .42, .30), hot * vec3(.52, .075, .060), smoothstep(.42, .78, seas)) * (.45 + .55 * edge); c = mix(c, face, smoothstep(1.02, .985, r)); }
  c += hot * vec3(.30, .030, .030) * exp(-max(0., r - 1.) * 2.3) * step(1., r) + hot * vec3(.050, .002, .006) * exp(-r * .42);
  // clouds run over it
  vec2 sky = d.xz / (low + .16); vec4 k1 = g(sky * 1.5 + time * vec2(.10, .04)), k2 = g(sky * 3.7 - time * vec2(.05, .10));
  float cloud = smoothstep(.44, .80, k1.a * .72 + k2.a * .34) * smoothstep(.0, .10, low), rim = clamp(.5 + k1.g * .22, 0., 1.);
  c = mix(c, cold * vec3(.0085, .0110, .0240) * (.5 + rim) + hot * vec3(.42, .060, .050) * rim * exp(-r * .42), cloud * .85);
  // a flash behind them
  c += vec3(.34, .42, .75) * bolt * (cloud * .8 + .2) * exp(-pow((az + .15) * 1.3, 2.)) * smoothstep(.0, .2, low);
  // mountains, paler the further off they are
  for (int i = 0; i < 3; i++) {
    float f = float(i), y = range(az, 1. + f, 7. + 13. * f) * (.235 - .058 * f) * stands.x - .052 + .006 * f;
    if (el < y) { float foot = clamp(1. - el / max(.01, y), 0., 1.); c = mix(vec3(.0150, .0160, .0330), vec3(.0026, .0030, .0070), f / 2.); c += mix(cold * vec3(.020, .022, .045), hot * vec3(.085, .012, .018), near_) * foot * foot * (1. - .25 * f); c += hot * vec3(.22, .012, .018) * exp(-max(0., y - el) * 150.) * exp(-r * .7) * (1. - .3 * f); }
    if (i == 1 && stands.y > 0.) {
      // the city stands between them
      float there = smoothstep(.30, .62, texture(grain, vec2(az / 6.2831853 + .31, .484)).r + .42 * exp(-pow(az * 1.5, 2.)) + .30 * exp(-pow((az + 1.35) * 1.7, 2.)));
      vec3 t = town(az, 6.2831853 / 185., 5.); float top = .012 + t.x * .150 * there * (.55 + .45 * exp(-pow(az * 1.2, 2.)));
      if (el < top && there > .02) {
        c = vec3(.0030, .0034, .0075) + mix(cold * vec3(.018, .019, .038), hot * vec3(.060, .009, .013), near_) * pow(clamp(1. - el / .09, 0., 1.), 2.);
        // here and there somebody left a light on
        vec2 w = vec2(az * 520., el * 420.), cell = floor(w); float lit = step(.965, h1(cell.x * 7.3 + cell.y * 3.1)) * step(t.y, .8) * step(.018, el) * step(abs(fract(w.x) - .5), .28) * step(abs(fract(w.y) - .5), .34);
        c += vec3(1.6, .28, .10) * lit * (.55 + .45 * sin(time * 3. + cell.x));
      }
    }
  }
  // mist over the water, in rags
  float rag = texture(grain, vec2(az / 6.2831853 + time * .0019, el * .40)).a; c = mix(c, mix(cold * vec3(.026, .026, .050), hot * vec3(.120, .016, .024), near_), exp(-low * 22.) * (.35 + .75 * rag));
  c = mix(fog * .3, c, here);
  o = vec4(c, 160.);
  vec4 was = lensWas * vec4(eye + normalize(forth + right * s.x + up * s.y) * 150., 1.); speed = vec4((q * 2. - 1.) - was.xy / was.w, 0, 1);
}
