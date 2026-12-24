// A small boat, nine meters long, bow -Z: a hull of dark hide around one bent ivory spine, three pairs of ribs, a crooked mast, two people and a lantern on a curved arm.
// `aHow`: what it is made of, then how it moves (0 not, 1 the lantern, 2 an arm that waves, 3 a body that sways), and where along itself it is.
import { clay } from './clay.js';

export const BONE = 0, HIDE = 1, CLOTH = 2, SKIN = 3, FLAME = 4, CORD = 5;
/** Where the lantern hangs from, and how far under it the light is. The yard's two ends, and the free corner of the sail. */
export const HOOK = [0, 2.92, 3.52], DROP = .50, YARD = [[0, 1.15, -3.35], [0, 6.7, 1.25]], CLEW = [0, 1.45, 2.95];

const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t;
const wide = (z) => 1.28 * Math.pow(Math.max(1 - Math.pow(Math.abs(z + .15) / 4.35, 2.3), 0), .75), sheer = (z) => .62 + .50 * Math.pow(Math.abs(z) / 4.2, 2.2) + (z < 0 ? .18 * Math.pow(-z / 4.2, 3) : 0), keel = (z) => -.52 + 1.25 * Math.pow(Math.abs(z) / 4.2, z < 0 ? 2.6 : 3.4);
const side = (z, a) => { const w = wide(z), s = Math.sin(a); return [Math.sign(s) * Math.pow(Math.abs(s), .78) * w, sheer(z) - (sheer(z) - keel(z)) * Math.pow(Math.cos(a), .85)]; };

export function shape(kit) {
  const c = clay(kit), is = (what, moves = 0) => (t = 0) => [what, moves, typeof t === 'number' ? t : 0, 0];
  const L = 26, A = 14, z = (i) => mix(-4.2, 4.1, i / L), a = (j) => (j / A - .5) * Math.PI;
  c.paint('#3a1216').sheet(L, A, (i, j) => [...side(z(i), a(j)), z(i)], (i, j) => [HIDE, 0, i / L, j / A]);
  c.paint('#1a0b0b').sheet(L, A, (i, j) => { const [x, y] = side(z(i), a(j)); return [x * .93, Math.max(y + .05, .02), z(i)]; }, (i, j) => [HIDE, 0, i / L, j / A + 2]);
  // Rails, the spine from the raised prow to the tail, and the ribs outside the hide.
  c.paint('#d9c7a6'); for (const s of [-1, 1]) c.rod(24, 6, (t) => { const q = mix(-4.15, 4.05, t); return [s * (wide(q) + .02), sheer(q) + .03, q]; }, (t) => .035 + .03 * Math.sin(t * Math.PI), is(BONE));
  c.paint('#e6d6b8').rod(40, 8, (t) => { const p = [[-5.55, 2.75], [-5.05, 1.95], [-4.38, .95], [-3.35, .10], [-1.6, -.46], [.6, -.60], [2.6, -.36], [3.75, .36], [4.30, 1.20], [4.36, 2.05]], x = t * (p.length - 1), k = Math.min(Math.floor(x), p.length - 2), f = x - k, g = (n) => p[Math.min(Math.max(n, 0), p.length - 1)], b = (n) => g(k)[n] + .5 * f * (g(k + 1)[n] - g(k - 1)[n] + f * (2 * g(k - 1)[n] - 5 * g(k)[n] + 4 * g(k + 1)[n] - g(k + 2)[n] + f * (3 * (g(k)[n] - g(k + 1)[n]) + g(k + 2)[n] - g(k - 1)[n]))); return [0, b(1), b(0)]; }, (t) => .03 + .125 * Math.pow(Math.sin(Math.min(t * 1.05, 1) * Math.PI * .94 + .06), .6), is(BONE));
  for (const at of [-2.3, -.2, 1.9]) for (const s of [-1, 1]) c.rod(16, 7, (t) => { const q = at + .38 * t * t, r = t * 1.16; if (r <= 1) { const [x, y] = side(q, r * Math.PI / 2 * s); return [x * 1.05, y - .04 * (1 - r), q]; } const [x, y] = side(q, Math.PI / 2 * s), up = (r - 1) / .16; return [x * (1.05 - .10 * up * up), y + .58 * up, q + .05 * up]; }, (t) => .085 * Math.pow(1 - t, .45) + .012, is(BONE));
  // Seats, and what lies about: a coil of line and two baskets.
  c.paint('#6b5a48'); for (const at of [-1.5, 1.2, 2.9]) c.rod(4, 6, (t) => [mix(-1, 1, t) * wide(at) * (at > 2 ? .70 : .90), at > 2 ? .52 : .42, at], () => .085, is(BONE));
  c.paint('#15100f').rod(60, 5, (t) => [.28 + Math.cos(t * 28) * .26, .14 + t * .16, -2.7 + Math.sin(t * 28) * .26], () => .03, is(CORD));
  c.paint('#4c382b'); for (const [x, q, r] of [[-.45, .45, .30], [.38, .62, .24]]) c.rod(5, 9, (t) => [x, mix(.02, .46, t), q], (t) => r * (.75 + .3 * Math.sin(t * 2.4)), is(HIDE));
  // The mast, a little crooked, the yard like a long finger, and stays of black cord.
  c.paint('#e6d6b8').rod(22, 7, (t) => [.05 * Math.sin(t * 4), mix(-.3, 5.15, t), mix(-1.25, -.72, t) + .10 * Math.sin(t * 3)], (t) => .105 - .055 * t + .022 * Math.pow(Math.abs(Math.sin(t * 15)), 8), is(BONE));
  c.rod(20, 6, (t) => [.10, mix(YARD[0][1], YARD[1][1], t) + .30 * Math.sin(t * Math.PI), mix(YARD[0][2], YARD[1][2], t) - .10 * Math.sin(t * Math.PI)], (t) => .02 + .055 * Math.sin(Math.min(t + .12, 1) * Math.PI * .95), is(BONE));
  c.paint('#0d0a0a'); for (const [from, to] of [[[0, 5.05, -.74], [0, 1.7, -4.8]], [[0, 5.05, -.74], [1.2, .7, .5]], [[0, 5.05, -.74], [-1.2, .7, .5]], [CLEW, [.5, .8, 3.7]]]) c.rod(4, 4, (t) => [0, 1, 2].map((k) => mix(from[k], to[k], t) - (k === 1 ? .10 * Math.sin(t * Math.PI) : 0)), () => .018, is(CORD));
  // The arm of the lantern, and the lantern: a cage of bone around a flame.
  c.paint('#e6d6b8').rod(14, 6, (t) => [0, mix(1.15, 2.95, Math.sin(t * 1.65)), 4.16 - .02 * t - .66 * Math.pow(t, 3)], (t) => .046 * (1 - t) + .016, is(BONE));
  const [hx, hy, hz] = HOOK, lamp = hy - DROP; c.paint('#0d0a0a').rod(3, 4, (t) => [hx, mix(hy, lamp + .24, t), hz], () => .012, is(CORD, 1));
  c.paint('#3a2a20'); for (const y of [-.22, .21]) c.rod(3, 8, (t) => [hx, lamp + y + t * .06, hz], (t) => .13 - .05 * Math.abs(t - .3), is(BONE, 1)); for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; c.rod(6, 4, (t) => { const r = .10 + .06 * Math.sin(t * Math.PI); return [hx + Math.cos(b) * r, lamp + mix(-.20, .24, t), hz + Math.sin(b) * r]; }, () => .012, is(BONE, 1)); }
  c.paint('#ffae4e').ball([hx, lamp, hz], [.095, .17, .095], 9, [FLAME, 1, 0, 0]);

  /** Somebody 1.65 tall, or sitting: feet, a long coat, a hood and a face. `turn` 0 looks forward. */
  function body(x, y, q, turn, sits, coat, reach) {
    const from = c.here(), tall = sits ? .92 : 1.36, sway = is(CLOTH, 3);
    c.paint('#120d0d'); if (sits) for (const s of [-1, 1]) c.rod(5, 5, (t) => [s * .09, .48 - .20 * t * t, -.02 - .42 * Math.sin(t * 1.5)], () => .075, is(CLOTH)); else for (const s of [-1, 1]) c.rod(4, 5, (t) => [s * .12, .55 - .55 * t, .02 - .05 * t], () => .070, is(CLOTH));
    c.paint(coat).rod(12, 9, (t) => [0, mix(sits ? .36 : .34, tall, t), .03 * Math.sin(t * 3)], (t) => mix(.27, .125, Math.pow(t, 1.3)) + .055 * Math.exp(-Math.pow((t - .82) * 9, 2)) + (t < .1 ? .02 : 0), (t) => [CLOTH, 3, t, 0]);
    c.paint('#c08f6d').ball([0, tall + .15, -.045], [.098, .125, .105], 8, [SKIN, 3, 1, 0]); c.paint(coat).ball([0, tall + .175, .025], [.135, .155, .135], 8, [CLOTH, 3, 1, 0]);
    for (const [k, to] of reach.entries()) { const s = k ? 1 : -1, moves = to.length > 3 ? 2 : 3; c.paint(coat).rod(7, 6, (t) => [mix(s * .19, to[0], t) + s * .08 * Math.sin(t * Math.PI), mix(tall - .13, to[1], t) - (moves === 2 ? 0 : .10) * Math.sin(t * Math.PI), mix(0, to[2], t)], (t) => .068 - .022 * t, (t) => [CLOTH, moves, tall - .13, 0]); c.paint('#c08f6d').ball(to.slice(0, 3), [.05, .055, .05], 5, [SKIN, moves, tall - .13, 0]); }
    const cs = Math.cos(turn), sn = Math.sin(turn); c.move(from, ([px, py, pz]) => [x + px * cs + pz * sn, y + py, q - px * sn + pz * cs]);
  }
  body(.16, .08, 3.0, .1, true, '#3b2420', [[-.34, .72, -.30], [.30, .80, .20]]); body(-.30, .10, -1.75, .35, false, '#4a3a33', [[-.42, 1.02, -.24], [.36, 2.00, -.06, 1]]);
  // The steering oar.
  c.paint('#cbb894').rod(10, 6, (t) => [.46 + .32 * t, mix(1.05, -.62, t), mix(2.75, 4.95, t)], (t) => (t < .72 ? .035 : mix(.035, .13, Math.sin((t - .72) / .28 * 2.6))), is(BONE));
  return c.done();
}

/** The sail, u along the yard from low in front to high behind, v out to the free edge. `position` holds both and which bay it lies in. */
export function sail({ THREE }) {
  const g = new THREE.PlaneGeometry(1, 1, 26, 22), p = g.attributes.position, q = g.attributes.uv;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, q.getX(i), q.getY(i), 0); return g;
}
