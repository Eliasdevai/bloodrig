#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;

layout(location=0) in vec3 pos;
uniform vec3 right[14], up[14], dir[14], mid; uniform float half_; uniform int side;
void main() {
  int i = gl_InstanceID; vec3 p = (pos - mid) / half_;
  float z = dot(p, dir[i]);
  int tile = i + side * 14;
  vec2 q = vec2(dot(p, right[i]), dot(p, up[i])) * .5 + .5 + vec2(tile % 7, tile / 7);
  gl_Position = vec4(q / vec2(7, 4) * 2. - 1., side == 0 ? -z : z, 1);
}