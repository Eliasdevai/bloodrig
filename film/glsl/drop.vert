#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
layout(location=0) in vec4 from; layout(location=1) in vec4 rest; uniform mat4 lens; uniform vec3 at, right, up, goal; uniform float t, size, high, stays; uniform sampler2D dist; out float fat;
void main() {
  vec3 p = at + right * from.x + up * from.y; float mine = max(0., t - rest.x), y0 = p.y;
  // it hangs first, longer where more hangs on it
  float hang = .16 + .22 * rest.y, y = y0 - .14 * mine * smoothstep(0., hang, mine) - 4.2 * pow(max(0., mine - hang), 2.);
  float gone = clamp((y0 - y) / max(.01, y0), 0., 1.); vec2 to = goal.xz + vec2(cos(rest.z * 6.283), sin(rest.z * 6.283)) * .34 * sqrt(rest.w);
  p.xz = mix(p.xz, to, gone * gone * .9); p.x += sin(y * 9. + rest.z * 30.) * .012 * gone; p.y = y;
  gl_Position = lens * vec4(p, 1); vec2 uv = gl_Position.xy / gl_Position.w * .5 + .5; float d = textureLod(dist, uv, 0.).a;
  fat = (mine > 0. || stays > 0.) && y > -.02 && gl_Position.w < d + .25 ? 1. : 0.; if (t < 0. && stays <= 0.) fat = 0.;
  gl_PointSize = fat * size * (1. + .7 * smoothstep(0., .3, mine) + .9 * rest.w * smoothstep(.1, .6, mine)) * high / gl_Position.w; if (fat < .5) gl_Position = vec4(0, 0, 9, 1);
}