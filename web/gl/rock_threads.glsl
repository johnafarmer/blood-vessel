// Threads that run along, a picture that repeats: how far one stands out (r), which way it leans (g), ropes of many threads (b), and beads (a).
varying vec2 vAt;
#include <noise>
float grid(vec2 p, vec2 n, float s) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(hash(mod(i, n) + s), hash(mod(i + e.yx, n) + s), f.x), mix(hash(mod(i + e.xy, n) + s), hash(mod(i + 1., n) + s), f.x), f.y); }
float threads(vec2 q) {
  q.x += .020 * (grid(q * vec2(5., 3.), vec2(5., 3.), 3.) - .5) + .008 * (grid(q * vec2(14., 7.), vec2(14., 7.), 5.) - .5);
  float h = 0., a = .5; vec2 n = vec2(12., 2.); for (int i = 0; i < 4; i++) { float g = grid(q * n, n, float(i) * 7.7); h += a * (1. - abs(g * 2. - 1.)); n *= vec2(2.1, 2.); n = floor(n); a *= .56; }
  return smoothstep(.18, .98, h / 1.03);
}
void main() {
  float e = 1. / 1024., h = threads(vAt), l = threads(vAt - vec2(e * 2., 0.)) - threads(vAt + vec2(e * 2., 0.));
  float rope = grid(vAt * vec2(9., 2.), vec2(9., 2.), 21.) * .6 + grid(vAt * vec2(23., 4.), vec2(23., 4.), 22.) * .4;
  vec2 cell = vAt * vec2(40., 26.), id = floor(cell), w = hash2(mod(id, vec2(40., 26.)) + 31.); float d = length((fract(cell) - .5 - (w - .5) * .5) * vec2(1., .62));
  gl_FragColor = vec4(h, clamp(l * 3.2 + .5, 0., 1.), rope, smoothstep(.30 * w.x + .08, .02, d) * step(.35, w.y));
}
