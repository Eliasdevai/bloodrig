#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;
invariant gl_Position; layout(location=0) in vec3 pos; uniform mat4 lens; void main() { gl_Position = lens * vec4(pos, 1); }