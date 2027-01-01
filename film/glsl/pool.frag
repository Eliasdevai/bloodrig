#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec3 p; in vec4 isAt, wasAt; layout(location=0) out vec4 o; layout(location=1) out vec4 speed; uniform sampler2D mirror; uniform sampler2DShadow thrown; uniform mat4 others; uniform vec3 eye, lamp, key, fill, fog, fireColor; uniform vec4 fires[6], churn, box; uniform sampler2D waves; uniform int many; uniform float haze, time; uniform vec2 screen;
uniform sampler2D grain;
float n(vec2 v) { return texture(grain, v / 64.).r; }
void main() {
  vec3 way = eye - p; float far = length(way); way /= far; vec2 s = vec2(0);
  // nothing lies quite still
  vec2 w = p.xz * 1.3 + time * vec2(.05, .03); s += (texture(grain, w / 64.).gb + 1.35 * texture(grain, w * 2.7 / 64.).gb) * .012;
  if (many > 0) { vec2 b = (p.xz - box.xy) / box.zw; if (b == clamp(b, 0., 1.)) s += texture(waves, b).rg; }
  float cr = length(p.xz - churn.xy); if (churn.w > 0. && cr < churn.z) { float r = cr, k = churn.w * smoothstep(churn.z, churn.z * .25, r); vec2 v = p.xz * 5. + vec2(time * 1.7, -time * 2.1); s += (texture(grain, v / 64.).gb + 1.38 * texture(grain, (v * 2.3 - time * 3.) / 64.).gb) * k * .09; }
  s *= 1. / (1. + far * .05);
  vec3 nn = normalize(vec3(-s.x, 1., -s.y));
  float sun = texture(thrown, (others * vec4(p + vec3(0, .01, 0), 1)).xyz), face = max(0., dot(nn, way));
  vec3 deep = vec3(.017, .0003, .0013), c = deep * (key * max(0., dot(nn, lamp)) * (.25 + .75 * sun) + fill);
  c += vec3(1., .35, .32) * key * (.2 + .8 * sun) * pow(max(0., dot(nn, normalize(lamp + way))), 260.) * 1.4;
  for (int i = 0; i < 6; i++) { if (fires[i].w <= 0.) continue; vec3 d = fires[i].xyz - p; float q = dot(d, d); vec3 l = d / sqrt(q); c += fireColor * fires[i].w / (q + .35) * (deep * 2. * max(0., dot(nn, l)) + pow(max(0., dot(nn, normalize(l + way))), 120.) * .5); }
  float f = .34 + .66 * pow(1. - face, 3.);
  c += texture(mirror, gl_FragCoord.xy / screen + vec2(nn.x, nn.z * .6) * .16).rgb * mix(vec3(.95, .16, .18), vec3(1., .72, .70), f) * f;
  o = vec4(mix(fog, c, exp(-far * haze)), isAt.w); speed = vec4(isAt.xy / isAt.w - wasAt.xy / wasAt.w, 0, 1);
}