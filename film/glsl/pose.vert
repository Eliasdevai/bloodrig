#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow;

layout(location=0) in vec3 at; layout(location=1) in vec3 nrm; layout(location=3) in vec4 joint; layout(location=4) in vec4 weight;
uniform sampler2D bones; uniform ivec2 moment; uniform float mixed;
out vec3 pos; out vec3 norm;
mat3x4 bone(int j) {
  mat3x4 a, b;
  for (int i = 0; i < 3; i++) { a[i] = texelFetch(bones, ivec2(j * 3 + i, moment.x), 0); b[i] = texelFetch(bones, ivec2(j * 3 + i, moment.y), 0); }
  return a * (1. - mixed) + b * mixed;
}
void main() {
  pos = vec3(0); vec3 n = vec3(0);
  for (int k = 0; k < 4; k++) {
    if (weight[k] <= 0.) continue;
    mat3x4 m = bone(int(joint[k]));
    pos += (vec4(at, 1) * m) * weight[k];
    vec3 r0 = m[0].xyz, r1 = m[1].xyz, r2 = m[2].xyz;
    // a stretched bone leans its normals the other way
    n += normalize(vec3(dot(cross(r1, r2), nrm), dot(cross(r2, r0), nrm), dot(cross(r0, r1), nrm))) * weight[k];
  }
  norm = normalize(n);
}