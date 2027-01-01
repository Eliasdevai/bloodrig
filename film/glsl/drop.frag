#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
out vec4 o; void main() { vec2 d = gl_PointCoord * 2. - 1.; float r = 1. - dot(d, d); if (r <= 0.) discard; o = vec4(r * r * .62); }