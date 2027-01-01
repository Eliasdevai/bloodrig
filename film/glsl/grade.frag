#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec2 q; out vec4 o; uniform sampler2D src, soft, halo, rays; uniform float beams; uniform float time, fade, bright, blurs; uniform vec3 flash;
float h(vec3 v) { v = fract(v * vec3(443.897, 441.423, 437.195)); v += dot(v, v.yzx + 19.19); return fract((v.x + v.y) * v.z); }
vec3 film(vec3 x) { return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec2 d = q - .5; float r = dot(d, d); vec3 c = texture(src, q).rgb; if (blurs > 0.) { vec4 s = texture(soft, q); c = mix(c, s.rgb, smoothstep(.6, 2.2, s.a)); } c += texture(halo, q).rgb * .125;
  c += texture(rays, q).rgb * beams; c = c * bright * (1. - r * 1.15) + flash; float y = dot(c, vec3(.25, .65, .10)); c = mix(vec3(y), c, 1.06); c *= mix(vec3(.90, .98, 1.16), vec3(1.05, 1., .95), smoothstep(.02, .45, y)); c = film(c); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  c += (h(vec3(q * 917., time)) - .5) * .020; o = vec4(c * fade, 1);
}