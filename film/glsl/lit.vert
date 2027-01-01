#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;

layout(location=0) in vec3 pos; layout(location=1) in vec3 nrm; layout(location=2) in vec3 home_; layout(location=3) in vec2 swatch; layout(location=5) in vec3 rest_;
uniform sampler2D sky; uniform vec3 right[14], up[14], dir[14], mid; uniform float half_;
uniform vec3 vRight, vUp, vBack; uniform vec4 view;
out vec3 p, n, home, rest; out float open, shade, tip; flat out int idx;
void main() {
  p = pos; n = nrm; home = home_; rest = rest_; idx = int(swatch.x + .5); shade = floor(swatch.y) / 255.; tip = min(1., fract(swatch.y) / .99);
  float cell = half_ * 2. / 96., got = 0., all = 0.;
  vec3 q = pos + nrm * cell * .9 - mid;
  for (int i = 0; i < 14; i++) {
    float c = dot(nrm, dir[i]), w = abs(c);
    all += w;
    vec2 t = (vec2(dot(q, right[i]), dot(q, up[i])) / half_ * .5 + .5) * 96.;
    if (t.x < 0. || t.y < 0. || t.x >= 95. || t.y >= 95.) { got += w; continue; }
    int tile = c > 0. ? i : i + 14;
    float far = -(texelFetch(sky, ivec2(t) + ivec2(tile % 7, tile / 7) * 96, 0).r * 2. - 1.) * half_;
    float z = dot(q, dir[i]);
    if (c > 0. ? far <= z + cell * .7 : far <= cell * .7 - z) got += w;
  }
  open = all > 0. ? got / all : 1.;
  vec3 d = pos - mid;
  gl_Position = vec4(dot(pos, vRight) * view.x + view.z, dot(pos, vUp) * view.y + view.w, -dot(d, vBack) / (half_ * 1.02), 1);
}