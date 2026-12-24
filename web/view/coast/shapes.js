// The pieces of stone, as GLSL for bake.js. Meters, where they stand in the morning.

/** A crescent between two lines, the inner edge the strait sees and the ridge behind it, both from under the sea up to one tip. Columns run along the inner edge,
    so where the ridge cuts across them it is a row of broken steps. */
export const BLADE = `
uniform vec2 uInner[POINTS], uRidge[POINTS]; uniform float uDeep[POINTS], uUp[POINTS]; uniform vec4 uBlade; uniform float uAway[POINTS];
vec2 innerAt(float t) { ALONG(uInner, POINTS, t, vec2) }
vec2 ridgeAt(float t) { ALONG(uRidge, POINTS, t, vec2) }
float deepAt(float t) { ALONG(uDeep, POINTS, t, float) }
float awayAt(float t) { ALONG(uAway, POINTS, t, float) }
float upAt(float t) { float i = clamp(floor(t), 0., float(POINTS) - 2.); return mix(uUp[int(i)], uUp[int(i) + 1], t - i); }
void place(vec2 q, out vec3 p, out vec4 look) {
  float t = q.y * float(POINTS - 1), a = q.x * TURN, c = cos(a), s = sin(a), seed = uBlade.x;
  vec2 inner = innerAt(t), ridge = ridgeAt(t), half_ = (inner - ridge) * .5; float w = max(length(half_), .001), d = max(deepAt(t), .001);
  // Thick near the inner edge, thin like a blade at the ridge.
  float bulge = s * (1. + .34 * c) * mix(1., .72, s * s * .5);
  p = vec3((inner + ridge) * .5 + half_ * c, awayAt(t) + d * bulge);
  vec3 n = normalize(vec3(half_ / w * c * d, w * s));
  float up = upAt(t), size = uBlade.y;
  float around = sign(s) * length(vec2(w * (1. - c), d * s)), small = min(w, d);
  float broken = mix(.17, 1., smoothstep(.62, -.30, c)) * (1. - .55 * smoothstep(.72, .97, q.y));
  float out_ = strata(vec2(around, up) / size, broken, seed, look) * size;
  // Chips are gone out of the inner edge.
  float chip = noise(vec2(up / size * .055, seed)) * .6 + noise(vec2(up / size * .16, around / size * .1 + seed)) * .4;
  out_ -= smoothstep(.58, .68, chip) * 4.5 * size * smoothstep(.55, .92, c);
  // The great shoulders under the columns.
  vec3 big = vec3(p.xy, p.z * 1.4) / size;
  float mass = (ridged(big * vec3(.0085, .0046, .0085) + seed) - .42) * 34. * size * mix(.35, 1., broken);
  float much = smoothstep(0., 34. * size, small);
  out_ = out_ * mix(small / (34. * size) * .9, 1., much) + mass * much;
  p += n * out_;
}`;

/** A block of land: steps up to an uneven top that tips one way, with cliffs of columns down into the sea. */
export const BLOCK = `
uniform vec4 uAt, uBlock, uTip; // middle x, z, half width, half depth | height, seed, turn, how far the foot spreads | way the top tips x, z, how sharp the top is, size of the columns
void place(vec2 q, out vec3 p, out vec4 look) {
  float a = q.x * TURN, seed = uBlock.y, size = uTip.w; vec2 way = vec2(cos(a), sin(a));
  // Never a round one.
  float ring = 1. + .34 * (noise(vec3(way * 1.3, seed)) - .5) * 2. + .22 * (noise(vec3(way * 3.4, seed + 5.)) - .5) * 2.;
  const float EDGE = .42;
  float in_ = min(q.y / EDGE, 1.), down = max(q.y - EDGE, 0.) / (1. - EDGE);
  float r = pow(in_, .8) * ring, around = a / TURN * floor(TURN * (uAt.z + uAt.w) * .5 / (27. * size) + .5) * 27.;
  vec2 flat_ = way * r;
  vec3 lay = vec3(flat_ * uAt.zw, seed * 40.);
  float tip = clamp(dot(flat_, uTip.xy) * .5 + .5, 0., 1.), crags = ridged(vec3(lay.xy * .009 / size, seed)), steps = 0.;
  float top = uBlock.x * mix(mix(.28, 1., tip), pow(max(1. - length(flat_) * .8, 0.), 1.3), uTip.z) * (.62 + .62 * crags);
  Column c1 = column(dot(flat_ * uAt.zw, vec2(.8, .6)) / (23. * size), seed + 2.), c2 = column(dot(flat_ * uAt.zw, vec2(-.5, .86)) / (31. * size), seed + 4.);
  top += (hash(vec2(c1.id, c2.id + seed)) - .4) * 22. * size + (c1.across * .5 + c2.across * .4) * 5. * size;
  float floor_ = -70., y = mix(top, floor_, down), high = clamp(y / max(uBlock.x, 1.), 0., 1.);
  // The foot spreads, and the cliff over it stands almost upright.
  // It comes down in ledges, and none of them runs all the way around.
  float stair = (1. - high) * 3.6 + (noise(vec2(around * .012 / size, seed)) - .5) * 2.2 + (noise(vec2(around * .05 / size, seed + 3.)) - .5) * .5;
  float ledge = (floor(stair) + smoothstep(.72, .98, fract(stair))) / 3.6;
  float foot = uBlock.w * max(mix(1. - high, ledge, .85), 0.) * step(.0001, down);
  p = vec3(way.x * (r * uAt.z + foot), y, way.y * (r * uAt.w + foot));
  vec3 n = vec3(normalize(way / uAt.zw), 0.).xzy;
  float cliff = smoothstep(0., .03, down);
  vec4 l; float out_ = strata(vec2(around, y / size), 1., seed + 9., l) * size;
  out_ += (ridged(p * vec3(.012, .004, .012) / size + seed) - .4) * 30. * size * smoothstep(0., .25, down);
  p += n * out_ * cliff;
  look = mix(vec4(.55 + .3 * (crags - .5), 0., 0., 0.), l, cliff);
  float t = uBlock.z; p.xz = mat2(cos(t), sin(t), -sin(t), cos(t)) * p.xz + uAt.xy;
}`;

/** A crag under the sea, 200 high: a blade of sheer columns that begin at their own heights, so the top of it is a handful of points, and step out in ledges going down. */
export const SPIRE = `
uniform float uSeed;
/** How wide a column has got, so far below its own point. */
float wideAt(float down) { return 62. * pow(max(down, 0.), .70); }
void place(vec2 q, out vec3 p, out vec4 look) {
  const float BIG = 7., SMALL = 19.;
  float a = q.x * TURN, seed = uSeed, down = pow(q.y, 1.35), y = -200. * down, c = cos(a), s = sin(a), wander = (noise(vec2(y * .013, seed)) - .5) * .5;
  Column big = column(q.x * BIG + wander, 0.), small = column(q.x * SMALL + wander * 2., 0.); big.id = mod(big.id + BIG, BIG); small.id = mod(small.id + SMALL, SMALL);
  float starts = hash(vec2(big.id, seed + 5.)) * .55 + hash(vec2(small.id, seed + 6.)) * .30, d = down * (1. - starts * smoothstep(.30, .0, down));
  // Going down it stands sheer, then steps out all at once, and the stone over a step hangs out a little.
  float tall = mix(.07, .16, hash(vec2(big.id, seed))), k = d / tall + hash(vec2(small.id, seed + 2.)) * 1.1 + (hash(vec2(small.id, floor(d * 14.))) - .5) * .35, up = k - floor(k);
  float ledge = smoothstep(.76, .96, up), r = wideAt(d + tall * (ledge - up) * .62) * (1. + .13 * (1. - up)) * (1. + (hash(vec2(big.id, seed + 4.)) - .4) * .45 * smoothstep(0., .25, big.edge) - .16 * smoothstep(.16, 0., big.edge));
  vec4 l; float rough = strata(vec2(q.x * 9. * 27., y / .46), .9, seed + 70., l) * .36; r = max(r + rough * smoothstep(3., 20., r), .06);
  vec2 lean = (vec2(noise(vec2(seed, 1.)), noise(vec2(seed, 2.))) - .5) * 46. * pow(1. - down, 1.5) + (vec2(noise(vec2(y * .017, seed)), noise(vec2(y * .017, seed + 4.))) - .5) * 14.;
  // Nothing lies flat: a ledge is a heap of what broke off over it.
  float rubble = (noise(vec3(c * r, y * .5, s * r) * .19) - .5) * 11. + (noise(vec3(c * r, y, s * r) * .55 + 7.) - .5) * 5.; y += rubble * smoothstep(1., 9., r);
  p = vec3(c * r * 1.25 + lean.x, y, s * r * .70 + lean.y);
  // look: how pale, how deep in a crack, how much it is a ledge, spare.
  look = vec4(l.x, max(l.y, smoothstep(.14, 0., big.edge) * .7), ledge, 0.);
}`;

/** Tendons on a net of places, and the flesh between them. look: how far a fibre stands out, how much it is ivory, how much of the flesh is there, how thin that is. */
export const SINEW = `
uniform highp sampler2D uNet, uLimbs; uniform vec4 uSinew; uniform vec3 uWhole; // how many, meters down, size, seed | from where to where it tears, from where on it hangs free
vec4 weights(float f) { return vec4(((-.5 * f + 1.) * f - .5) * f, (1.5 * f - 2.5) * f * f + 1., ((-1.5 * f + 2.) * f + .5) * f, (.5 * f - .5) * f * f); }
vec4 netAt(vec2 q) {
  ivec2 size = textureSize(uNet, 0); vec2 g = clamp(q, 0., 1.) * vec2(size - 1); ivec2 i = ivec2(min(floor(g), vec2(size - 2))); vec4 a = weights(g.x - float(i.x)), b = weights(g.y - float(i.y)), sum = vec4(0.);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) sum += texelFetch(uNet, clamp(i + ivec2(x - 1, y - 1), ivec2(0), size - 1), 0) * a[x] * b[y];
  return sum;
}
void place(vec2 q, out vec3 p, out vec4 look) {
  float e = .004, size = uSinew.z, seed = uSinew.w, down = q.y * uSinew.y; vec4 here = netAt(q); float wide = max(here.w, 1.);
  vec3 n = normalize(cross(netAt(q + vec2(0., e)).xyz - netAt(q - vec2(0., e)).xyz, netAt(q + vec2(e, 0.)).xyz - netAt(q - vec2(e, 0.)).xyz));
  float row = clamp(q.y * 256. - .5, 0., 254.99), f = fract(row), stands = -99., mass = 0., near = 999., side = 0., thick = 1.; int j = int(row);
  for (int i = 0; i < int(uSinew.x); i++) {
    vec2 a = texelFetch(uLimbs, ivec2(i, j), 0).xy, b = texelFetch(uLimbs, ivec2(i, j + 1), 0).xy; if (a.y <= 0. && b.y <= 0.) continue;
    if (a.y <= 0.) a.x = b.x; if (b.y <= 0.) b.x = a.x;
    vec2 l = mix(a, b, f); float r = max(l.y, .05), lean = (b.x - a.x) * wide / (uSinew.y / 256.), off = (q.x - l.x) * wide / sqrt(1. + lean * lean), x = off / r;
    // Round on top, and drawn out at its foot into what it grows from.
    stands = smax(stands, r * (1.25 * exp(-pow(abs(x), 2.4) * .95) + .24 * exp(-abs(x) * .75)), 1. + r * .55); mass += exp(-x * x * 1.05);
    if (abs(off) - r < near) { near = abs(off) - r; side = x; thick = r; }
  }
  float bone = smoothstep(.26, .46, mass + .05 * (noise(vec2(q.x * 60., down * .05)) - .5));
  // Fibres run with it, closer together where it is thin.
  float fine = 1. - abs(noise(vec2(side * 3.2 + seed, down * .012)) * 2. - 1.), finer = 1. - abs(noise(vec2(side * 9. + 7., down * .021)) * 2. - 1.), fibre = fine * .6 + finer * .4;
  float hang = smoothstep(uWhole.z, uWhole.z + .12, q.y), away = max(near, 0.) / size;
  // The flesh hangs back between them, pulled in long shallow folds from one to the other.
  float tense = noise(vec2(q.x * 26. + seed, down * .006)), pull = 1. - abs(noise(vec2(q.x * 95. + tense * 2., down * .009 + 4.)) * 2. - 1.);
  float flesh = (-(1. - exp(-away / 24.)) * 24. * hang + (tense - .5) * 7. * smoothstep(0., 30., away) + (pull - .5) * .7) * size;
  float h = smax(stands, flesh, 1. + thick * .35) + (fibre - .5) * min(thick, 12.) * .10 * bone;
  // Torn from below, in arcs that reach up between the tendons.
  float lasts = mix(80., -9., smoothstep(uWhole.x, uWhole.y, q.y + (tense - .5) * .16)) * (.55 + .9 * noise(vec2(q.x * 7. + seed, down * .008 + 9.))), rim = min(q.x, 1. - q.x) * wide / size;
  float there = clamp((lasts - away) / 16., -1., 1.); there = min(there, clamp(rim / 10. + max(bone * 2. - 1., 0.) - .1, -1., 1.));
  p = here.xyz + n * h;
  look = vec4(mix(pull, fibre, bone), bone, max(there, bone * 2. - 1.), clamp((1. - exp(-away / 20.)) * (.45 + .9 * tense) + (1. - smoothstep(0., .5, there)) * .6, 0., 1.));
}`;

/** The ground far below: low broken ridges that nobody quite sees. */
export const GROUND = `
void place(vec2 q, out vec3 p, out vec4 look) {
  vec2 at = (q - .5) * vec2(3600., 3600.) + vec2(0., -1500.);
  float r = ridged(vec3(at * .006, 2.)), h = (r - .4) * 70. + (ridged(vec3(at * .022, 6.)) - .4) * 22.;
  p = vec3(at.x, -232. + h, at.y); look = vec4(.4 + .3 * r, 0., 0., 0.);
}`;

const between = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Numbers for BLADE from rows of [inner x, y, ridge x, y, half depth, z]. */
export function blade(THREE, rows, { at = [0, 0, 0], size = 1, seed = 1, scale = 1 }) {
  let up = rows[0][1] * scale; const ups = [up];
  for (let i = 1; i < rows.length; i++) ups.push(up += between(rows[i], rows[i - 1]) * scale);
  const v2 = (k) => rows.map((r) => new THREE.Vector2(r[k] * scale + at[0], r[k + 1] * scale + at[1]));
  return { code: `#define POINTS ${rows.length}\n${BLADE}`, uniforms: { uInner: { value: v2(0) }, uRidge: { value: v2(2) }, uDeep: { value: rows.map((r) => r[4] * scale) }, uAway: { value: rows.map((r) => (r[5] ?? 0) * scale + at[2]) }, uUp: { value: ups }, uBlade: { value: new THREE.Vector4(seed, size, 0, 0) } } };
}
export function block(THREE, { at, half, high, seed, turn = 0, foot = 40, tip = [1, 0], peak = 0, size = 1 }) {
  return { code: BLOCK, uniforms: { uAt: { value: new THREE.Vector4(at[0], at[1], half[0], half[1]) }, uBlock: { value: new THREE.Vector4(high, seed, turn, foot) }, uTip: { value: new THREE.Vector4(tip[0], tip[1], peak, size) } } };
}
