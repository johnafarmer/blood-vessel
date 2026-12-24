// Draws the one texture of noise the sea and the sky are worked with. It repeats without a seam, and its smaller copies fade to their middle by themselves.
//   r  soft clouds of every size      g  a net of thin strands, like froth on something thick
//   b  long threads along x           a  the same clouds, bent and torn
varying vec2 vAt;
vec2 roll(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
/** Smooth noise that repeats after `many` cells each way. */
float turf(vec2 p, vec2 many) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define PUSH(o) dot(normalize(roll(mod(i + o, many) + many * 1.7) - .5 + 1e-4), f - o)
  return mix(mix(PUSH(vec2(0., 0.)), PUSH(vec2(1., 0.)), u.x), mix(PUSH(vec2(0., 1.)), PUSH(vec2(1., 1.)), u.x), u.y);
}
float heap(vec2 p, vec2 many, int steps, float less) { float s = 0., a = .5; for (int i = 0; i < steps; i++) { s += a * turf(p * many + float(i) * 13.7, many); many *= 2.; a *= less; } return s; }
/** How far it is to the wall between two cells. */
float wall(vec2 p, float many) {
  p *= many; vec2 i = floor(p), f = p - i; float a = 9., b = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), c = o + .5 + .42 * sin(6.2831853 * roll(mod(i + o, many) + 5.)) - f; float d = length(c); if (d < a) { b = a; a = d; } else b = min(b, d); }
  return b - a;
}
void main() {
  vec2 p = vAt, bend = vec2(heap(p, vec2(5.), 5, .5), heap(p + .37, vec2(5.), 5, .5));
  float soft = heap(p, vec2(4.), 8, .52);
  vec2 q = p + bend * .055;
  float net = max(smoothstep(.16, .0, wall(q, 9.)) * .9, max(smoothstep(.20, .0, wall(q + bend * .03, 21.)) * .7, smoothstep(.26, .0, wall(q, 47.)) * .5));
  net *= .45 + .9 * smoothstep(-.18, .22, heap(p + .61, vec2(7.), 4, .5));
  float thread = heap(p + vec2(0., bend.x * .02), vec2(3., 28.), 5, .60);
  vec2 torn = vec2(heap(p + bend * .16 + .13, vec2(6.), 6, .55), heap(p + bend * .16 + .71, vec2(6.), 6, .55));
  float rag = heap(p + torn * .11, vec2(5.), 8, .56);
  gl_FragColor = vec4(.5 + soft * 1.15, net, .5 + thread * 1.1, .5 + rag * 1.2);
}
