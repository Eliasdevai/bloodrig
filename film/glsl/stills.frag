#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec2 q; layout(location=0) out vec4 o; layout(location=1) out vec4 speed; uniform sampler2D page; uniform float away; void main() { if (texture(page, vec2(q.x, 1. - q.y)).a < .4) discard; o = vec4(0, 0, 0, away); speed = vec4(0); }