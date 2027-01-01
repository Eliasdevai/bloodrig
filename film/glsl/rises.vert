#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;

layout(location=0) in vec3 pos; layout(location=1) in vec3 nrm; layout(location=2) in vec3 home_; layout(location=3) in vec2 swatch; layout(location=5) in vec3 rest_;
layout(location=4) in float before; uniform sampler2D sky; uniform vec3 right[14], up[14], dir[14], mid; uniform float half_;
layout(location=6) in vec3 past; uniform mat4 lens, lensWas; out vec4 isAt, wasAt;
invariant gl_Position;
out vec3 p, n, home, rest; out float open, shade, tip; flat out int idx;
void main() {
  p = pos; n = nrm; home = home_; rest = rest_; idx = int(swatch.x + .5); shade = floor(swatch.y) / 255.; tip = min(1., fract(swatch.y) / .99);
  open = before;
  gl_Position = isAt = lens * vec4(pos, 1); wasAt = lensWas * vec4(past, 1);
}