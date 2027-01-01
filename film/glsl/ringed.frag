#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec2 q; out vec4 o; uniform vec4 rings[16], box; uniform int many; void main() { vec2 p = box.xy + q * box.zw, s = vec2(0);
  for (int i = 0; i < many; i++) { vec2 d = p - rings[i].xy; float r = length(d) + 1e-4, t = rings[i].z, at = t * 1.9; float k = rings[i].w * exp(-t * 1.5) * exp(-abs(r - at * .8) * 2.6) / (.6 + r); s += d / r * cos(r * 17. - t * 30.) * k; }
  vec2 e = min(q, 1. - q); o = vec4(s * smoothstep(0., .06, min(e.x, e.y)), 0, 1); }