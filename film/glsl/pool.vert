#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
layout(location=0) in vec2 q; uniform mat4 lens, lensWas; uniform vec3 mid; out vec3 p; out vec4 isAt, wasAt; void main() { p = vec3(q.x * 90. + mid.x, 0, q.y * 90. + mid.z); gl_Position = isAt = lens * vec4(p, 1); wasAt = lensWas * vec4(p, 1); }