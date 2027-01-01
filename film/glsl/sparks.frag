#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec2 q; in float hot; out vec4 o; uniform vec3 tint; void main() { float a = max(0., 1. - q.y * q.y) * (1. - smoothstep(.6, 1., abs(q.x))); o = vec4(mix(tint * vec3(1, .18, .05), tint * vec3(1, .75, .5), clamp(hot, 0., 1.)) * a * hot * 4., 0); }