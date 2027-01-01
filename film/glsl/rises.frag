#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;

in vec3 p, n, home, rest; in float open, shade, tip; flat in int idx;
layout(location=0) out vec4 color; layout(location=1) out vec4 speed; in vec4 isAt, wasAt; vec4 glow;
uniform sampler2D palette; uniform sampler2DArray surface; uniform float rough, scale, cavityGlow, patches; uniform vec4 hollow; uniform sampler2DShadow sunMap, rimMap;
uniform vec3 mid, sunR, sunU, sunD, rimR, rimU, rimD, uRight, uUp, uEye, key, back, fill;
uniform float half_, sRim, sMetal, sGloss, sGrain, sWear, sGradient, sSaturation, sContrast, sBands, sGlow; uniform bool plain, graded; uniform vec4 pulse;
float soft; vec3 vRight, vUp, vBack;
uniform vec4 fires[6]; uniform vec3 fireColor, fog; uniform float haze, glowing, cut; uniform vec2 born; uniform vec4 stains[8]; uniform mat4 others; uniform sampler2DShadow thrown;
float sq(float x, int times) { for (int i = 0; i < times; i++) x *= x; return x; }
float ease(float x) { x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }
float sees(sampler2DShadow m, vec3 q, vec3 r, vec3 u, vec3 d) {
  vec3 e = (q - mid) / half_;
  vec3 c = vec3(dot(e, r), dot(e, u), -dot(e, d) - soft * .5 / half_) * .5 + .5;
  float s = soft * .55 / half_ * .5, sum = 0.;
  sum = texture(m, c + vec3(-1.5, -1.5, 0) * s) + texture(m, c + vec3(1.5, -1.5, 0) * s) + texture(m, c + vec3(-1.5, 1.5, 0) * s) + texture(m, c + vec3(1.5, 1.5, 0) * s);
  if (sum <= 0.) return 0.;
  return sum * .25;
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
uniform highp sampler3D chances;
float spot(vec3 q) { vec3 f = floor(q), u = q - f; u = u * u * (3. - 2. * u); return textureLod(chances, (f + u + .5) / 64., 0.).r; }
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
void seen() {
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
  float sun = ks > 0. ? sees(sunMap, q, sunR, sunU, sunD) * texture(thrown, (others * vec4(q + nn * .03, 1)).xyz) : 0., rim = kr > 0. ? smoothstep(.15, .6, open) : 0.;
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
  for (int i = 0; i < 6; i++) {
    if (fires[i].w <= 0.) continue;
    vec3 d = fires[i].xyz - p; float far = dot(d, d); vec3 l = d / sqrt(far);
    float k = fires[i].w / (far + .35), lit = max(0., dot(nn, l)) * (.35 + .65 * open) + .10 * open;
    color.rgb += fireColor * k * (albedo * lit + two.x * 1.6 * sq(max(0., dot(nn, normalize(l + vBack))), 4) * open);
  }
  if (born.y > 0.) { float coat = born.y * smoothstep(-.10, .25, spots(home * 7. * scale) - .5 + (home.y - born.x) * 1.6 * scale + born.y * .9); color.rgb = mix(color.rgb, vec3(.34, .003, .014) * (a * key * 1.3 + b * back + fill * open * 1.4) + (key * sq(hs, 5) * sun + back * sq(1. - facing, 2) * .35) * vec3(1., .5, .5), coat); own *= 1. - coat; glow.rgb *= 1. - coat; }
  // blood that stuck to it: thick and wet in the middle, torn at the edge
  float wet = -9.; for (int i = 0; i < 8; i++) if (stains[i].w > 0.) wet = max(wet, 1. - length(home - stains[i].xyz) / stains[i].w);
  if (wet > -.6) { float s = smoothstep(.02, .14, wet * .75 + (spots(home * 11. * scale + 3.7) - .5) * .9 - .06); if (s > 0.) { vec3 red = mix(vec3(.30, .004, .012), vec3(.11, .001, .005), smoothstep(.1, .7, wet)); color.rgb = mix(color.rgb, red * (a * key * 1.2 + b * back * .6 + fill * open * 1.3) + (key * sq(hs, 5) * sun * .9 + back * sq(1. - facing, 2) * .25) * vec3(1., .6, .6), s * .94); own *= 1. - s; glow.rgb *= 1. - s; } }
  color.rgb += own;
  if (graded) {
    vec3 g = pow(max(color.rgb, 0.) / .18, vec3(sContrast)) * .18;
    float y = dot(g, vec3(.2126, .7152, .0722));
    g = max(vec3(0), y + (g - y) * sSaturation);
    color.rgb = vec3(shoulder(g.x), shoulder(g.y), shoulder(g.z));
  }
}
void main() {
  if (p.y < cut) discard;
  if (born.y > 0.) { float e = born.x - home.y + (spots(home * 9. * scale) - .5) * .30 / scale; if (e < 0.) discard; }
  vec3 way = uEye - p; float far = length(way);
  vBack = way / far; vRight = normalize(cross(uUp, vBack)); vUp = cross(vBack, vRight);
  seen();
  color = vec4(mix(fog, color.rgb + glow.rgb * glowing, exp(-far * haze)), isAt.w);
  speed = vec4(isAt.xy / isAt.w - wasAt.xy / wasAt.w, 0, 1);
}