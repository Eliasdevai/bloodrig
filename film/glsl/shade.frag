#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
in vec3 home; in float born; uniform float tall; void main() { if (born < home.y / tall) discard; }