#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec2 q; out vec4 o; uniform sampler2D src, tiles, speed, field; uniform vec2 screen, one; uniform float shutter, edges, lies;
float h(vec2 v) { v = fract(v * vec2(123.34, 456.21)); v += dot(v, v + 45.32); return fract(v.x * v.y); }
float n(vec2 v) { vec2 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main() {
  vec2 v = texture(tiles, q).rg * .5 * shutter; float l = length(v * screen); v *= min(1., 90. / max(l, 1e-3)); vec4 c = texture(src, q); float me = c.a;
  if (l > 1.) { float k = h(gl_FragCoord.xy) - .5, all = 1., mine = length(texture(speed, q).rg * .5 * shutter * screen); vec3 s = c.rgb; float looks = clamp(ceil(l * .3), 3., 9.); for (float i = 0.; i < looks; i++) { float t = (i + k + .5) / looks - .5; vec2 at = q + v * t; vec4 d = texture(src, at); float own = length(texture(speed, at).rg * .5 * shutter * screen), w = d.a < me + .3 ? smoothstep(0., 1., own / max(1., abs(t) * l)) + .02 : smoothstep(0., 1., mine / max(1., abs(t) * l)); s += d.rgb * w; all += w; } c.rgb = s / all; }
  // blood on the lens of the eye: where enough drops are, it is one liquid with a skin that shines
  float f = texture(field, q).r; if (f > .18) { vec2 g = vec2(texture(field, q + vec2(one.x, 0)).r - texture(field, q - vec2(one.x, 0)).r, texture(field, q + vec2(0, one.y)).r - texture(field, q - vec2(0, one.y)).r); vec3 nn = normalize(vec3(-g * 1.5 / (1. + f * .35), .55)); float in_ = smoothstep(.34, .50, f);
    float top = pow(max(0., dot(nn, normalize(vec3(-.35, .75, .55)))), 26.), side = pow(max(0., dot(nn, normalize(vec3(.85, .15, .35)))), 9.), lit = .35 + .65 * max(0., dot(nn, normalize(vec3(-.3, .8, .5))));
    vec3 blood = mix(vec3(.50, .006, .022), vec3(.16, .001, .007), smoothstep(.6, 3.4, f)) * lit * 1.5 + vec3(1., .74, .70) * top * 1.7 + vec3(1., .07, .12) * side * .5; c.rgb = mix(c.rgb, blood, in_); }
  // what flies or is written in blood stands where the lens is sharp
  if (lies > 0.) { me = mix(me, lies, smoothstep(.10, .3, f)); c.a = me; }
  // an edge is half near, half far: for the lens it belongs to what is near
  if (edges > 0.) { vec2 k = 1.5 / screen; c.a = min(me, min(min(texture(src, q + vec2(k.x, 0)).a, texture(src, q - vec2(k.x, 0)).a), min(texture(src, q + vec2(0, k.y)).a, texture(src, q - vec2(0, k.y)).a))); }
  o = c;
}