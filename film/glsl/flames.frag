#version 300 es
precision highp float;
in vec2 q; in float high, off; uniform sampler2D dist; uniform vec2 screen; flat in float age, seed, heat; out vec4 o; uniform float now;
uniform sampler2D grain;
float f(vec2 p) { return textureLod(grain, p / 64., 0.).a; }
void main() { float there = textureLod(dist, gl_FragCoord.xy / screen, 0.).a - off; if (there < 0.) discard;
  float r = length(q); if (r >= 1.) discard;
  vec2 u = q * 1.7 + seed * 17.3; u.y -= now * 1.9 + age * 1.5;
  vec2 bent = vec2(f(u + 3.1), f(u + 9.7)) - .5;
  float rag = f(u * 1.25 + bent * 2.1);
  // the older, the more holes
  float body = (1. - r * r) * 1.25 - mix(.28, .92, age) + (rag - .5) * mix(.9, 2.3, age);
  float a = smoothstep(0., .30, body); if (a <= .004) discard;
  float t = clamp(body * .8 + .58 - age * 1.02 + heat, 0., 1.);
  vec3 c = mix(vec3(.16, .018, .005), vec3(.95, .17, .02), smoothstep(.05, .38, t));
  c = mix(c, vec3(1., .50, .07), smoothstep(.34, .58, t)); c = mix(c, vec3(1., .84, .38), smoothstep(.56, .80, t)); c = mix(c, vec3(1., .97, .86), smoothstep(.82, 1., t));
  float smoke = smoothstep(.62, .95, age);
  c = mix(c, vec3(.055, .048, .045), smoke);
  a *= smoothstep(0., .25, there) * mix(.62, .22, smoke) * smoothstep(0., .008, age) * (1. - smoothstep(.86, 1., age));
  // it licks the floor and is not cut off by it
  a *= smoothstep(-.02, .42, high);
  // light adds, smoke covers
  o = vec4(c * a * mix(1.7, .7, smoke), a * mix(.45, .9, smoke));
}