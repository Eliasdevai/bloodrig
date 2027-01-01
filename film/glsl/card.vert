#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform mat4 lens; uniform vec3 at, right, up; out vec2 q; void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = lens * vec4(at + right * q.x + up * q.y, 1); }