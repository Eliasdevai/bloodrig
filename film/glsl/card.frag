#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec2 q; out vec4 o; uniform sampler2D page; uniform float strong; void main() { vec4 t = texture(page, vec2(q.x, 1. - q.y)); o = vec4(pow(t.rgb, vec3(2.)) * strong * 1.5, t.a * min(1., strong * 1.3)); }