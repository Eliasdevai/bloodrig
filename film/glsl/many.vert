#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
layout(location=0) in vec3 at; layout(location=1) in vec3 nrm; layout(location=2) in float swatch; layout(location=3) in vec4 hold; layout(location=4) in vec4 spot; layout(location=5) in vec4 what;
uniform sampler2D bones; uniform mat4 lens, lensWas; out vec3 p, side, home, rest; out float born; out vec4 isAt, wasAt; flat out int idx; flat out float own, size;
mat3x4 at_(int j, int m) { return mat3x4(texelFetch(bones, ivec2(j * 3, m), 0), texelFetch(bones, ivec2(j * 3 + 1, m), 0), texelFetch(bones, ivec2(j * 3 + 2, m), 0)); }
mat3x4 bone(int j, float when) { int m = int(when); float k = when - float(m); mat3x4 a = at_(j, m); return k > .004 ? a * (1. - k) + at_(j, m + 1) * k : a; }
void main() {
  float m = what.x; mat3x4 a = bone(int(hold.x), m); vec3 q = vec4(at, 1) * a, k = vec4(nrm, 0) * a; if (hold.w > .02) { mat3x4 b = bone(int(hold.y), m); q = q * hold.z + (vec4(at, 1) * b) * hold.w; k = k * hold.z + (vec4(nrm, 0) * b) * hold.w; }
  float c = cos(spot.w), s = sin(spot.w); vec3 w = vec3(q.x * c + q.z * s, q.y, -q.x * s + q.z * c) * what.z; p = w + spot.xyz; side = vec3(k.x * c + k.z * s, k.y, -k.x * s + k.z * c);
  home = at; rest = nrm; born = what.y; own = what.w; size = what.z; idx = int(swatch + .5); gl_Position = isAt = lens * vec4(p, 1); wasAt = lensWas * vec4(p, 1);
}
