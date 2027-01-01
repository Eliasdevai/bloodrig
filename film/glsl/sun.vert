#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;

layout(location=0) in vec3 pos;
uniform vec3 right[1], up[1], dir[1], mid; uniform float half_;
void main() { vec3 p = (pos - mid) / half_; gl_Position = vec4(dot(p, right[0]), dot(p, up[0]), -dot(p, dir[0]), 1); }