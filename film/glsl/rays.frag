#version 300 es
precision highp float; precision highp sampler2D;
// light of the moon that comes between what stands before it
in vec2 q; out vec4 o; uniform sampler2D src; uniform vec2 from; uniform float seed;
void main() { vec2 d = (from - q) / 26. * .92; float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23)) + seed) * 43758.5); vec3 s = vec3(0); float k = 1.; for (int i = 0; i < 26; i++) { vec2 at = q + d * (float(i) + j); vec4 c = texture(src, at); s += min(c.rgb, vec3(1.2)) * smoothstep(90., 150., c.a) * k * step(abs(at.x - .5), .5) * step(abs(at.y - .5), .5); k *= .955; } o = vec4(s / 26., 1); }
