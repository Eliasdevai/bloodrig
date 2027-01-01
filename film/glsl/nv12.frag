#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
out vec4 o; uniform sampler2D src; uniform ivec2 size; vec3 at(int x, int y) { return texelFetch(src, ivec2(x, size.y - 1 - y), 0).rgb; }
void main() { ivec2 g = ivec2(gl_FragCoord.xy); int i = g.y * (size.x / 4) + g.x; vec4 v;
  if (g.y < size.y) { for (int k = 0; k < 4; k++) v[k] = (16. + dot(at(g.x * 4 + k, g.y), vec3(46.742, 157.243, 15.874))) / 255.; o = v; return; }
  int y = (g.y - size.y) * 2; for (int k = 0; k < 2; k++) { int x = (g.x * 2 + k) * 2; vec3 c = (at(x, y) + at(x + 1, y) + at(x, y + 1) + at(x + 1, y + 1)) * .25; v[k * 2] = (128. + dot(c, vec3(-25.765, -86.674, 112.439))) / 255.; v[k * 2 + 1] = (128. + dot(c, vec3(112.439, -102.129, -10.310))) / 255.; }
  o = v;
}