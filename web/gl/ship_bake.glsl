// The skins the ship is made of, drawn once at the start into small pictures that repeat without a seam: how the skin leans along u and v, its tone, and how
// deep it lies. KIND picks one: 0 bone, 1 sinew of the hull, 2 deck planks, 3 bronze, 4 cord. 5 is
// no skin but what is inside a membrane: two rows of bright flecks, clouds, and patches.
#include <noise>
varying vec2 vAt;
float chance(vec2 i, vec2 every) { return hash(mod(i, every) + .37); }
/** Noise that repeats after `every` cells. */
float over(vec2 p, vec2 every) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(chance(i, every), chance(i + vec2(1., 0.), every), f.x), mix(chance(i + vec2(0., 1.), every), chance(i + 1., every), f.x), f.y);
}
float many(vec2 p, vec2 every) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * over(p * every, every); p += .137; every *= 2.; a *= .5; } return s; }
/** How far the nearest edge between cells is, and the chance of the cell. */
vec2 cells(vec2 p, vec2 every) {
  p *= every; vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), c = mod(i + g, every), o = g + hash2(c + 3.1) * .8 + .1 - f; float d = dot(o, o);
    if (d < a) { b = a; a = d; id = hash(c + 9.7); } else b = min(b, d);
  }
  return vec2(sqrt(b) - sqrt(a), id);
}

/** Height, tone, and how open. */
vec3 bone(vec2 p) {
  vec2 q = p + vec2(0., .035) * (many(p, vec2(3., 4.)) - .5);
  float fiber = over(q * vec2(5., 70.), vec2(5., 70.)) * .6 + over(q * vec2(9., 160.), vec2(9., 160.)) * .4, marrow = many(q, vec2(2., 9.)), rings = over(p * vec2(34., 3.), vec2(34., 3.));
  float run = many(q + .31, vec2(3., 6.)), crack = smoothstep(.030, .0, abs(run - .5)) * smoothstep(.50, .66, many(p + .7, vec2(3., 5.)));
  float hair = smoothstep(.016, .0, abs(many(q + .11, vec2(2., 16.)) - .47)) * smoothstep(.42, .6, many(p + .2, vec2(5., 4.))), pits = smoothstep(.80, .95, over(p * vec2(50., 44.), vec2(50., 44.))) * smoothstep(.45, .6, many(p + .5, vec2(4.)));
  return vec3(fiber * .10 + marrow * .5 + rings * .05 - crack * .34 - hair * .14 - pits * .12, clamp(.5 + (marrow - .5) * 1.5 + (fiber - .5) * .22 - crack * .5 - hair * .28 - pits * .2, 0., 1.), 1. - max(crack, max(hair * .7, pits * .5)));
}
vec3 sinew(vec2 p) {
  vec2 q = p + vec2(.03, .11) * (vec2(many(p, vec2(2., 3.)), many(p + .4, vec2(3., 2.))) - .5);
  q.y += .16 * sin(6.28318 * p.x) * .35; float a = 1. - abs(2. * many(q, vec2(2., 5.)) - 1.), b = 1. - abs(2. * many(q + .23, vec2(3., 11.)) - 1.), c = over(q * vec2(6., 64.), vec2(6., 64.));
  float cord = pow(a, 7.), strand = pow(b, 5.); vec2 plate = cells(q + vec2(0., p.x * 0.), vec2(3., 4.)); float seam = smoothstep(.0, .10, plate.x);
  return vec3(cord * .55 + strand * .22 + c * .05 + seam * .20 + plate.y * .06, clamp(.30 + cord * .42 + strand * .22 + (plate.y - .5) * .22 + (c - .5) * .12, 0., 1.), seam * .5 + .5);
}
vec3 plank(vec2 p) {
  float rows = 8., row = floor(p.y * rows), id = hash(vec2(row, 4.)), y = fract(p.y * rows), cut = fract(p.x * 1. + id * 7.13), far = min(cut, 1. - cut) * 16.;
  float gap = min(smoothstep(.0, .07, min(y, 1. - y)), smoothstep(0., .05, far)), own = hash(vec2(row, floor(p.x + id * 7.13) + 9.));
  vec2 q = p + vec2(0., .012) * (many(p + own, vec2(4., 6.)) - .5); float grain = over(q * vec2(6., 150.) + own * 9., vec2(6., 150.)) * .6 + many(q, vec2(3., 40.)) * .5, wear = many(p + .3, vec2(5., 7.));
  float score = smoothstep(.012, 0., abs(many(p + .13, vec2(7., 5.)) - .52)) * smoothstep(.5, .7, wear);
  return vec3(gap * .5 + grain * .16 - score * .06 + smoothstep(.0, .5, min(y, 1. - y)) * .10, clamp(.34 + (own - .5) * .34 + (grain - .5) * .42 + (wear - .5) * .4 + score * .2, 0., 1.), gap);
}
vec3 bronze(vec2 p) {
  float dents = many(p, vec2(9.)), rust = many(p + .6, vec2(4.)), a = over(p * vec2(8., 260.), vec2(8., 260.)), b = over(p * vec2(240., 10.), vec2(240., 10.));
  return vec3(dents * .5 + (a + b) * .03, clamp(rust * 1.5 - .25, 0., 1.), .7 + .3 * smoothstep(.35, .6, dents));
}
vec3 cord(vec2 p) {
  float lay = fract(p.x * 4. + p.y * 3.), y = sin(lay * 3.14159), fiber = over(vec2(p.x * 30. + p.y * 40., p.y * 90. - p.x * 60.), vec2(30., 30.));
  return vec3(y * .8 + fiber * .10, clamp(y * .7 + (fiber - .5) * .5, 0., 1.), smoothstep(0., .5, y));
}
vec3 kind(vec2 p) {
#if KIND == 0
  return bone(p);
#elif KIND == 1
  return sinew(p);
#elif KIND == 2
  return plank(p);
#elif KIND == 3
  return bronze(p);
#else
  return cord(p);
#endif
}
/** Small bright flecks, each a short stroke of its own size and lean. */
float flecks(vec2 p, vec2 every, float seed) {
  float s = 0.; vec2 q = p * every, i = floor(q), f = fract(q);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), c = mod(i + g, every) + seed, r = hash2(c + 1.7), o = f - g - r; float a = (hash(c + 5.1) - .5) * 1.5, big = hash(c + 8.3); o = vec2(o.x * cos(a) + o.y * sin(a), o.y * cos(a) - o.x * sin(a));
    s += smoothstep(.55, 1., big) * exp(-dot(o * vec2(2.6, 11.), o * vec2(2.6, 11.)) * (3.2 - 1.6 * big));
  }
  return min(s, 1.);
}
#if KIND == 5
void main() {
  vec2 p = vAt, w = p + .05 * (vec2(many(p, vec2(3.)), many(p + .5, vec2(3.))) - .5); float cloud = many(w, vec2(3.)), patches = many(w + .3, vec2(9., 12.)), streak = many(w, vec2(12., 70.));
  float a = flecks(w, vec2(14., 22.), 0.) * .8 + flecks(w + .21, vec2(26., 44.), 60.) * .6, b = flecks(w + .43, vec2(9., 13.), 120.);
  gl_FragColor = vec4(clamp(a * (.45 + 1.1 * streak), 0., 1.), clamp(b * (.4 + 1.2 * streak), 0., 1.), clamp((cloud - .22) * 1.8, 0., 1.), clamp((patches * .6 + streak * .4 - .2) * 1.7, 0., 1.));
}
#else
void main() {
  float e = 1. / 1024.; vec3 here = kind(vAt);
  vec2 lean = vec2(kind(fract(vAt + vec2(e, 0.))).x - kind(fract(vAt - vec2(e, 0.))).x, kind(fract(vAt + vec2(0., e))).x - kind(fract(vAt - vec2(0., e))).x);
  gl_FragColor = vec4(clamp(lean * 7. + .5, 0., 1.), here.yz);
}
#endif
