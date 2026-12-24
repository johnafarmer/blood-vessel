// The grain of the stone, a small picture that repeats: how it leans (x, y), how high it stands (z), and the crust of barnacles (w).
varying vec2 vAt;
#include <noise>
float grid(vec2 p, float n, float s) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  return mix(mix(hash(mod(i, n) + s), hash(mod(i + e.yx, n) + s), f.x), mix(hash(mod(i + e.xy, n) + s), hash(mod(i + 1., n) + s), f.x), f.y); }
/** Nearest and second nearest of scattered points. */
vec2 cells(vec2 p, float n, float s) { vec2 i = floor(p), f = fract(p), best = vec2(9.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); float d = length(g + hash2(mod(i + g, n) + s) - f); if (d < best.x) best = vec2(d, best.x); else if (d < best.y) best.y = d; }
  return best; }
float crust(vec2 q) { vec2 c = cells(q * 26., 26., 3.); float where = smoothstep(.45, .62, grid(q * 5., 5., 9.) * .6 + grid(q * 11., 11., 4.) * .4); return where * smoothstep(.55, .15, c.x) * (1. - .8 * smoothstep(.16, .05, c.x)); }
float high(vec2 q) {
  float h = 0., a = .5, n = 4.; for (int i = 0; i < 6; i++) { h += a * grid(q * vec2(n, n), n, float(i) * 3.1); n *= 2.; a *= .54; }
  vec2 w = q + .03 * vec2(grid(q * 6., 6., 1.), grid(q * 6., 6., 2.));
  vec2 b = cells(w * vec2(7., 4.) , 28., 5.); vec2 c = cells(w * vec2(16., 12.), 48., 7.);
  h -= .22 * smoothstep(.09, .0, b.y - b.x) + .10 * smoothstep(.10, .0, c.y - c.x);
  h += .30 * floor(grid(q * 9., 9., 6.) * 4. + grid(q * 32., 32., 6.) * .5) / 4.;
  return h + .22 * crust(q);
}
void main() {
  float e = 1. / 512., h = high(vAt);
  vec2 lean = vec2(high(vAt - vec2(e, 0.)) - high(vAt + vec2(e, 0.)), high(vAt - vec2(0., e)) - high(vAt + vec2(0., e))) * 9.;
  gl_FragColor = vec4(clamp(lean * .5 + .5, 0., 1.), clamp(h * .72, 0., 1.), crust(vAt));
}
