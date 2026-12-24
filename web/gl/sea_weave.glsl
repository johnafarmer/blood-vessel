// Draws the texture the skin of the blood is worked with. It repeats without a seam, and x runs along the flow.
//   rg  how fine long fibres lean, across the flow and along it, .5 is flat      b  the fibres themselves      a  lace: strands and beads of froth, the densest highest
varying vec2 vAt;
vec2 roll(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float turf(vec2 p, vec2 many) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define PUSH(o) dot(normalize(roll(mod(i + o, many) + many * 1.7) - .5 + 1e-4), f - o)
  return mix(mix(PUSH(vec2(0., 0.)), PUSH(vec2(1., 0.)), u.x), mix(PUSH(vec2(0., 1.)), PUSH(vec2(1., 1.)), u.x), u.y);
}
float fibres(vec2 p) {
  p.y += turf(p * vec2(2., 3.), vec2(2., 3.)) * .035 + turf(p * vec2(5., 7.), vec2(5., 7.)) * .010;
  float s = 0., a = .5; vec2 many = vec2(3., 26.);
  for (int i = 0; i < 4; i++) { float t = turf(p * many + float(i) * 7.3, many); s += a * (i < 1 ? t : .5 - abs(t) * 1.7); many *= vec2(2., 2.); a *= .52; }
  return s;
}
/** Bubbles that touch: how near the wall between two of them is, and a bead where several meet. */
vec2 cells(vec2 p, vec2 many) {
  p *= many; vec2 i = floor(p), f = p - i; float a = 9., b = 9., c = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y), at = o + .5 + .46 * sin(6.2831853 * roll(mod(i + o, many) + 5.)) - f; float d = dot(at, at);
    if (d < a) { c = b; b = a; a = d; } else if (d < b) { c = b; b = d; } else c = min(c, d);
  }
  a = sqrt(a); return vec2(sqrt(b) - a, sqrt(c) - a);
}
void main() {
  vec2 p = vAt; const float e = 1. / 1024.;
  float h = fibres(p), hy = fibres(p + vec2(0., e)) - fibres(p - vec2(0., e)), hx = fibres(p + vec2(e, 0.)) - fibres(p - vec2(e, 0.));
  vec2 bend = vec2(turf(p * 6., vec2(6.)), turf(p * 6. + 3.1, vec2(6.))) * .030 + vec2(turf(p * 17., vec2(17.)), turf(p * 17. + 3.1, vec2(17.))) * .010;
  float lace = 0.;
  for (int k = 0; k < 4; k++) {
    vec2 m = k == 0 ? vec2(7., 13.) : k == 1 ? vec2(17., 29.) : k == 2 ? vec2(41., 61.) : vec2(83., 113.); vec2 c = cells(p + bend * (1. - .2 * float(k)), m);
    vec2 patches = ceil(m * .25); float here = smoothstep(-.30, .25, turf(p * patches + float(k) * 3.7, patches));
    lace = max(lace, (smoothstep(.22, .0, c.x) * .72 + smoothstep(.30, .02, c.y) * .5) * (.45 + .55 * here) * (1. - .10 * float(k)));
  }
  lace *= .72 + .75 * turf(p * vec2(4., 9.), vec2(4., 9.)) + .5 * turf(p * vec2(11., 23.), vec2(11., 23.));
  gl_FragColor = vec4(.5 + clamp(vec2(hy * 5.5, hx * 22.), -.5, .5), .5 + h * .9, clamp(lace, 0., 1.));
}
