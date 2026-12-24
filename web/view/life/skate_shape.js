// The body of a lantern skate, made once for each age: 0 is the small gentle one, 1 the old hunter. The nose is -Z, up +Y, and one unit is the span.
// Two shapes come out: `bones` is what is solid (skull, jaws, teeth, spine, the rods in the fins, the cage of the pearl) and `glass` is the clear flesh around it.
// Beside its place, every corner carries `aHow`: how far it goes with the jaw (above 0 the lower one, below 0 the upper), what it is made of, and two numbers along and across.
import { clay } from './clay.js';

export const BONE = 0, TOOTH = 1, EYE = 2, CAGE = 3, ROD = 4;
export const FLESH = 0, FIN = 1, WEB = 2;
/** The hinge of the jaw, the pearl, and where the tendrils grow. */
export const HINGE = [0, -.004, -.205], PEARL = [0, -.008, -.030], ROOT = [.022, .004, .190];

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
const curve = (row, t) => { const x = Math.min(Math.max(t, 0), 1) * (row.length - 1), i = Math.min(Math.floor(x), row.length - 2), f = x - i, a = row[Math.max(i - 1, 0)], b = row[i], c = row[i + 1], d = row[Math.min(i + 2, row.length - 1)]; return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
const bezier = (p, t) => { const s = 1 - t, a = s * s * s, b = 3 * s * s * t, c = 3 * s * t * t, d = t * t * t; return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]]; };

/** The two edges of a fin, seen from above. Both are one curve from root to tip. The young one's are short and round, the old one's long crescents that end pointing back. */
const FRONT = (age) => [[.020, -.165], [mix(.20, .17, age), mix(-.185, -.170, age)], [mix(.43, .385, age), mix(-.130, -.075, age)], [.5, mix(.150, .345, age)]];
const BACK = (age) => [[.014, .160], [mix(.13, .09, age), mix(.150, .115, age)], [mix(.34, .275, age), mix(.150, .035, age)], [.5, mix(.150, .345, age)]];

/** The hind edge as a hanging strip: `aHow` holds how far out, and how far down the strip. */
export function edge(kit, age) {
  const it = clay(kit), back = BACK(age);
  for (const side of [-1, 1]) it.sheet(70, 16, (i) => { const [x, z] = bezier(back, i / 70); return [side * x, 0, z]; }, (i, j) => [0, FIN, i / 70, j / 16]);
  return it.done();
}

export function shape(kit, age, fine = 1) {
  const dice = kit.random(911 + Math.round(age * 10)), many = (n) => Math.max(3, Math.round(n * (fine ? 1 : .45)));
  const bones = clay(kit), glass = clay(kit), nose = HINGE[2] - mix(.080, .172, age), head = (s) => mix(-.130, nose, s), stout = mix(1.22, 1, age);

  const front = FRONT(age), back = BACK(age);
  const fin = (t, v) => { const a = bezier(front, t), b = bezier(back, t); return [mix(a[0], b[0], v), mix(a[1], b[1], v)]; };
  const arch = (t, v) => Math.sin(Math.PI * v) * .010 * (1 - t), long = many(130), wide = many(44);
  for (const side of [-1, 1]) glass.sheet(long, wide, (i, j) => {
    // Thin as a blade: a round front edge, and nothing at the back.
    const t = Math.pow(i / long, .95), a = j / wide * TAU, v = .5 - .5 * Math.cos(a), thick = (.0085 * Math.pow(1 - t, .7) + .0006) * (1.25 - 1.15 * v), [x, z] = fin(t, v);
    return [side * x, arch(t, v) + Math.sin(a) * thick, z];
  }, (i, j) => [0, FIN, Math.pow(i / long, .95), .5 - .5 * Math.cos(j / wide * TAU)], true);
  // The bone in the front edge. It grows out of the neck, thick there and a hair at the tip.
  for (const side of [-1, 1]) bones.rod(many(54), many(8), (t) => { const [x, z] = fin(t, .012); return [side * x, arch(t, .012), z]; }, (t) => mix(.0078, .0005, Math.pow(t, .5)) * stout, (t) => [0, ROD, t, 0]);

  // The clear body: fullest at the pearl, then drawn out into two stems.
  const across = [.026, .034, .046, .058, .063, .056, .041, .026, .014, .003], high = [.030, .036, .046, .060, .064, .054, .037, .022, .011, .002];
  const girth = (s) => [curve(across, s) * stout, curve(high, s) * stout], along = (s) => mix(-.205, .195, s), rings = many(44), round = many(28);
  glass.sheet(rings, round, (i, j) => { const s = i / rings, a = j / round * TAU, [w, h] = girth(s), y = Math.sin(a); return [Math.cos(a) * w, y * h * (y < 0 ? 1.08 : .82), along(s)]; }, (i, j) => [0, FLESH, i / rings, j / round], true);
  for (const side of [-1, 1]) glass.rod(many(16), many(8), (t) => [side * mix(.012, ROOT[0], t), ROOT[1], mix(.07, ROOT[2] + .012, t)], (t) => .0030 + .0085 * Math.pow(Math.sin(Math.min(t * 1.04, 1) * Math.PI), .8) * (1 - .55 * t), (t) => [0, FLESH, .7 + .3 * t, 0]);

  // Skull and upper jaw in one wedge. The brow stands over the eye, the line sinks to the beak, and its point is a small hook.
  const wide_ = [.020, .030, .0335, .0310, .0245, .0185, .0140, .0105, .0072, .0040, .0006].map((x) => x * mix(1.25, 1, age));
  const top = [.026, .031, .0345, .0345, .0290, .0238, .0198, .0168, .0142, .0112, .0022].map((x) => x * mix(1.15, 1, age));
  const under = [-.016, -.012, -.004, .0015, .0050, .0072, .0084, .0088, .0076, .0040, .0006], hook = (s) => -.010 * age * Math.pow(Math.max(s - .86, 0) / .14, 2);
  const skull = many(48), ring = many(20);
  bones.sheet(skull, ring, (i, j) => {
    const s = i / skull, a = j / ring * TAU, c = Math.cos(a), y = Math.sin(a), t = curve(top, s), u = curve(under, s), m = u + (t - u) * .38;
    // Sharp along the gum, narrow on top like a keel.
    return [c * curve(wide_, s) * (y > 0 ? 1 - .30 * y * y : 1), hook(s) + (y > 0 ? m + y * (t - m) : m + y * (m - u) * (1 - .7 * (1 - c * c))), head(s)];
  }, (i) => [-Math.min(1, i / skull * 3), BONE, i / skull, 1], true);
  // The lower jaw, a thin blade that bends up to its point, with a barb under the chin.
  const jw = [.0245, .0265, .0225, .0178, .0142, .0112, .0082, .0048, .0006].map((x) => x * mix(1.25, 1, age)), jt = [-.012, -.0135, -.0145, -.0145, -.0138, -.0122, -.0098, -.0062, .0010], ju = [-.030, -.0370, -.0370, -.0335, -.0290, -.0240, -.0185, -.0125, -.0012];
  const chin = (s) => mix(HINGE[2] + .028, nose + .006, s), jaw = many(36);
  bones.sheet(jaw, ring, (i, j) => { const s = i / jaw, a = j / ring * TAU, c = Math.cos(a), y = Math.sin(a), t = curve(jt, s), u = curve(ju, s), m = t - (t - u) * .4; return [c * curve(jw, s) * (y < 0 ? 1 - .45 * y * y : 1), y > 0 ? m + y * (t - m) * (1 - .9 * (1 - c * c)) : m + y * (m - u), chin(s)]; }, (i) => [1, BONE, i / jaw, 1], true);
  if (age > .3) bones.rod(8, 6, (t) => [0, mix(-.028, -.050 - .012 * age, t), chin(.34) + .004 * t + .030 * t * t], (t) => mix(.0088, .0003, Math.pow(t, .75)), (t) => [1, BONE, .2, t]);
  // A brow over each eye that runs out into a short spine.
  for (const side of [-1, 1]) bones.rod(many(18), 6, (t) => { const s = mix(.60, .06, t); return [side * curve(wide_, s) * .74, curve(top, s) * .80 + .010 * age * Math.pow(t, 4), head(s) + .020 * age * Math.pow(t, 4)]; }, (t) => .0004 + .0034 * Math.sin(Math.pow(t, .7) * Math.PI), (t) => [-Math.min(1, mix(.60, .06, t) * 3), BONE, .2, .95]);

  // Teeth: thin needles of very different lengths, a few long ones in front. The small one has next to none.
  const teeth = fine ? Math.round(mix(5, 13, age)) : Math.round(mix(0, 6, age));
  for (const lower of [0, 1]) for (const side of [-1, 1]) for (let k = 0; k < teeth; k++) {
    const s = mix(lower ? .30 : .46, .95, (k + .55 * dice() + (lower ? .4 : 0)) / teeth), luck = dice(), tall = mix(.003, .0095, age) * (.45 + .55 * luck + 1.55 * Math.pow(luck, 7) + (k === teeth - 3 ? 1.0 : 0)) * (.8 + .35 * Math.sin(s * Math.PI));
    const x = side * (lower ? curve(jw, s) * .80 : curve(wide_, s) * .86), y = lower ? curve(jt, s) - .002 : hook(s) + curve(under, s) + .0035, z = lower ? chin(s) : head(s), lean = side * (lower ? -.05 : .10), rake = mix(.15, .55, dice());
    bones.rod(4, 5, (t) => [x + lean * tall * t, y + (lower ? tall : -tall) * t, z + rake * tall * t * t], (t) => mix(.0017, .0001, Math.pow(t, .8)) * mix(.7, 1, age), (t) => [lower ? 1 : -1, TOOTH, t, 0]);
  }
  for (const side of [-1, 1]) bones.ball([side * .0262 * mix(1.25, 1, age), .0140, head(.36)], [.0052, .0068, .0082].map((x) => x * mix(1.45, 1, Math.sqrt(age))), fine ? 18 : 6, [-1, EYE, 0, 0]);

  // Skin at the corner of the mouth, hollowed out between the jaws.
  const m = many(12), n = many(8);
  for (const side of [-1, 1]) glass.sheet(m, n, (i, j) => { const s = i / m, v = j / n, z = mix(-.172, mix(-.232, -.262, age), s * (1 - .72 * Math.sin(v * Math.PI))); return [side * .0262 * mix(1.25, 1, age) * (1 - s * .32), mix(.004, -.017, v), z]; }, (i, j) => [mix(-1, 1, j / n), WEB, i / m, j / n], false);

  // The skeleton inside, small and exact: a spine of beads and thin ribs that follow the body.
  const beads = fine ? 34 : 10;
  for (let k = 0; k < beads; k++) { const t = k / (beads - 1), r = mix(.0056, .0018, Math.pow(t, .8)) * stout; bones.ball([0, .034 - .030 * Math.pow(t, 1.4), mix(-.130, .170, t)], [r, r * 1.15, .0036], fine ? 7 : 4, [0, BONE, t, .5]); }
  if (fine) for (let k = 0; k < 13; k++) for (const side of [-1, 1]) {
    if (k > 1 && k < 6) continue; const z = mix(-.130, .150, k / 12), [a, b] = girth((z + .205) / .40);
    bones.rod(12, 4, (t) => { const q = mix(1.40, -.9, t); return [side * Math.cos(q) * a * .86, Math.sin(q) * b * .80, z + .026 * Math.sin(t * 2.2)]; }, (t) => mix(.0019, .0004, t), (t) => [0, BONE, .5 + .5 * t, .5]);
  }
  // Lashes that lie around the pearl and spread as it opens.
  const lashes = fine ? 7 : 4;
  for (let k = 0; k < lashes; k++) { const a = k / lashes * TAU + .3; bones.rod(many(22), 5, (t) => { const q = Math.sin(t * Math.PI), r = .003 + .050 * Math.pow(q, .75), b = a + (t - .5) * 1.1; return [PEARL[0] + Math.cos(b) * r, PEARL[1] + Math.sin(b) * r * .98, PEARL[2] + (t - .5) * .190]; }, (t) => .0003 + .0016 * Math.sin(t * Math.PI), (t) => [0, CAGE, t, k / lashes]); }

  return { bones: bones.done(), glass: glass.done() };
}
