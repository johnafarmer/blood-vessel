// Draws the texture clouds are made of. It repeats without a seam.
//   r  great banks with billows on them      g  smaller billows, torn at the edge      b  fine curls      a  soft veils
varying vec2 vAt;
vec2 roll(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float turf(vec2 p, vec2 many) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define PUSH(o) dot(normalize(roll(mod(i + o, many) + many * 1.7) - .5 + 1e-4), f - o)
  return mix(mix(PUSH(vec2(0., 0.)), PUSH(vec2(1., 0.)), u.x), mix(PUSH(vec2(0., 1.)), PUSH(vec2(1., 1.)), u.x), u.y);
}
float heap(vec2 p, float many, int steps) { float s = 0., a = .5; for (int i = 0; i < steps; i++) { s += a * turf(p * many + float(i) * 3.7, vec2(many)); many *= 2.; a *= .5; } return s; }
/** Round heads side by side, 1 in the middle of each. */
float heads(vec2 p, float many) {
  p *= many; vec2 i = floor(p), f = p - i; float a = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), d = o + .5 + .45 * sin(6.2831853 * roll(mod(i + o, many) + 5.)) - f; a = min(a, dot(d, d)); }
  return 1. - min(sqrt(a), 1.);
}
float billows(vec2 p, float many) { return heads(p, many) * .55 + heads(p + .13, many * 2.) * .28 + heads(p + .41, many * 4.) * .17; }
void main() {
  vec2 p = vAt, bend = vec2(heap(p + .7, 4., 5), heap(p + .2, 4., 5));
  vec2 q = p + bend * .07, t = p + bend * .16 + vec2(heap(p + .5, 13., 4), heap(p + .9, 13., 4)) * .028;
  float bank = heap(q, 3., 6) * 1.25, big = .5 + bank * .62 + (billows(q, 7.) - .52) * .42, mid = .5 + heap(t, 9., 5) * .62 + (billows(t, 17.) - .52) * .62;
  gl_FragColor = vec4(big, mid, .5 + (billows(t + bend * .05, 43.) - .52) * .9 + heap(t, 31., 4) * .45, .5 + heap(p + bend * .22, 5., 7) * .95);
}
