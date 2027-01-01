#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec2 q; out vec4 o; float h(vec2 v, float all) { v = mod(v, all); v = fract(v * vec2(.12334, .45621) + .137); v += dot(v, v + 45.32); return fract(v.x * v.y * 97.); }
float n(vec2 v, float all) { vec2 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f); return mix(mix(h(i, all), h(i + vec2(1, 0), all), f.x), mix(h(i + vec2(0, 1), all), h(i + 1., all), f.x), f.y); }
void main() { vec2 v = q * 64.; float a = n(v, 64.), e = .02; o = vec4(a, (n(v + vec2(e, 0), 64.) - a) / e, (n(v + vec2(0, e), 64.) - a) / e, a * .55 + n(v * 2. + 7., 128.) * .275 + n(v * 4. + 3., 256.) * .1375 + n(v * 8. + 5., 512.) * .0688); }