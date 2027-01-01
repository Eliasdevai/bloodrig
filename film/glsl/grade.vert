#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
out vec2 q; void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(q * 2. - 1., .99999, 1); }