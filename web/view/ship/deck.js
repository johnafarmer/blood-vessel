// The decks between the bulwarks, their broad cap and bronze rail, the round feet of the guns, the front of the quarterdeck, and what lies about on a deck.
import { BREAK, MASTS, around, cap, deck, foot, half, inside } from './form.js';
import { CABIN, GUN, ROWS, row } from './lights.js';
import { Shape, TURN, add, cross, ease, mix, place } from './shape.js';

/** A turned bronze post, a meter high, that stands on a spread foot. */
const POST = [[.0, 0], [.115, 0], [.125, .03], [.085, .075], [.050, .15], [.034, .30], [.030, .48], [.044, .60], [.062, .66], [.046, .72], [.030, .78], [.044, .88], [.075, .95], [.080, 1]];

export function create({ ship, kit, skins, still }) {
  const roll = kit.random(77), plank = new Shape(), dark = new Shape(), metal = new Shape(), bone = new Shape(), cord = new Shape(), glow = new Shape().carry('aLamp', 0);
  // Planking, a little higher along the middle, and the trough down the middle where the masts lie.
  const boards = (z0, z1, steps, wide) => plank.sheet(steps, 24, (u, v) => { const z = mix(z0, z1, u), x = (v * 2 - 1) * wide(z), k = Math.abs(x); return [x, deck(z) + .07 * (1 - Math.pow(v * 2 - 1, 2)) - (z < BREAK && z > -21 ? .24 * ease(.62, .46, k) : 0), z]; },
    { uv: (u, v) => { const z = mix(z0, z1, u); return [z / 4, (v * 2 - 1) * wide(z) / 2]; }, look: (u, v) => { const k = Math.abs(v * 2 - 1) * wide(mix(z0, z1, u)); return [mix(.42, 1, ease(0, .9, wide(mix(z0, z1, u)) - k)) * mix(.55, 1, ease(.4, .75, k)), 0, .5, 0]; } });
  boards(-22.2, BREAK, 90, (z) => foot(z) + .04); boards(BREAK, 21.9, 40, (z) => Math.max(half(z, .97) - .45, .05));

  for (const side of [-1, 1]) {
    // The trough's edges, of bone.
    bone.sweep((t) => { const z = mix(-20.6, 8.0, t); return [side * .66, deck(z) + .10, z]; }, () => [.07, .06], { steps: 60, around: 7, look: [.85, .5, .5, 0] });
    // The wall of the bulwark, with a skirting, panels between posts, and a moulding under the cap.
    const wall = (z, t) => [side * (mix(foot(z), inside(z), t) - .05 * Math.sin(t * Math.PI)), mix(deck(z), cap(z), t), z], turn = (z) => { const e = .3; return [(inside(z + e) - inside(z - e)) / (2 * e) * side, 0, 1]; };
    dark.sheet(150, 8, (u, v) => wall(mix(-22.1, 13.9, u), v), { flip: side < 0, uv: (u, v) => [u * 13, v * .8 + .1], look: (u, v) => [mix(.45, .95, v), 0, .5, 0] });
    for (const [t, r, w] of [[.03, .06, .2], [.17, .030, .35], [.86, .030, .4], [.97, .05, .5]]) metal.sweep((k) => add(wall(mix(-21.4, 13.9, k), t), [-side * .02, 0, 0]), () => r, { steps: 110, around: 6, tile: [.7, .5], look: [.75, w, .5, 0] });
    for (let z = -19.6; z < 13; z += 1.62) {
      if (Math.abs(z - GUN.z) < 1.2) continue; const lit = ROWS.some((q) => Math.abs(q - z) < .75 && q !== GUN.z), up_ = turn(z);
      if (!lit) metal.sweep((t) => add(wall(z, mix(.04, .97, t)), [-side * (.03 + .05 * Math.pow(Math.abs(t * 2 - 1), 3)), 0, 0]), (t) => .028 + .035 * Math.pow(Math.abs(t * 2 - 1), 3), { steps: 10, around: 6, up: up_, look: [.8, .35, .5, 0] });
      // A tendril in low relief on each panel.
      const a = z + .22, b = z + 1.40, way = roll() < .5; if (!ROWS.some((q) => q > a - .75 && q < b + .75)) metal.sweep((t) => { const c = way ? t : 1 - t, s = Math.sin(t * TURN); return add(wall(mix(a, b, c), .5 + s * .20 * (1 - t * .5)), [-side * .025, 0, 0]); }, (t) => .020 * (1 - t * .6), { steps: 22, around: 5, up: up_, look: [.85, .55, .5, 0] });
    }
    // The broad cap and its rolled edges.
    plank.sheet(150, 5, (u, v) => { const z = mix(-22.2, 13.9, u); return [side * mix(inside(z) - .04, half(z, 1) - .02, v), cap(z) + .035 * Math.sin(v * Math.PI) + .01, z]; }, { flip: side < 0, uv: (u, v) => [u * 9, v * .31 + .02], look: (u, v) => [1, 0, .5, 0] });
    for (const x of [0, 1]) metal.sweep((t) => { const z = mix(-22.0, 13.9, t); return [side * mix(inside(z) - .04, half(z, 1) - .06, x), cap(z) - .005, z]; }, () => .042, { steps: 120, around: 7, tile: [.7, .5], look: [1, .6, .5, 0] });
    // The rail, on turned posts.
    const line = (z) => { const top = mix(.30, .76, ease(-21.5, -12, z)); return [side * mix(inside(z), half(z, 1), .52), cap(z) + top, z]; };
    metal.sweep((t) => line(mix(-21.7, 13.9, t)), () => [.050, .068], { steps: 130, around: 10, tile: [.8, .4], look: (t, a) => [1, .35 + .6 * Math.max(Math.cos(a), 0), .5, 0] });
    metal.sweep((t) => { const z = mix(-21.2, 13.9, t), p = line(z); return [p[0], mix(cap(z), p[1], .52), z]; }, () => .018, { steps: 120, around: 5, tile: [.8, .4], look: [.9, .3, .5, 0] });
    for (let z = -20.8; z < 14; z += 1.48) { const p = line(z); metal.lathe(POST, { around: 9, turn: place([p[0], cap(z) + .02, z], [0, 0, 0], [1, p[1] - cap(z) - .03, 1]), look: (u) => [.9, .25 + .4 * u, .5, 0] }); }
  }

  // Around the stern the cap and rail go on in one bend.
  const rim = around(1, 13.4), w0 = .985;
  plank.sheet(90, 4, (u, v) => { const p = rim(mix(-w0, w0, u), mix(-1.40, -.02, v)); return [p[0], p[1] + .035 * Math.sin(v * Math.PI) + .01, p[2]]; }, { flip: true, uv: (u, v) => [u * 8, v * .70 + .02] });
  dark.sheet(90, 4, (u, v) => { const p = rim(mix(-w0, w0, u), -1.38); return [p[0], mix(QUARTER_(p[2]), p[1], v), p[2]]; }, { flip: true, uv: [8, .5], look: (u, v) => [mix(.5, .95, v), 0, .5, 0] });
  for (const [off, y, r, w] of [[-1.40, 0, .042, .6], [-.32, .84, .060, .8], [-.32, .44, .018, .3]]) metal.sweep((t) => add(rim(mix(-w0, w0, t), off), [0, y, 0]), () => r, { steps: 100, around: 8, look: (t, a) => [1, w * (.5 + .5 * Math.max(Math.cos(a), 0)), .5, 0] });
  for (let i = 0; i <= 22; i++) metal.lathe(POST, { around: 9, turn: place(add(rim(mix(-w0, w0, i / 22), -.32), [0, .02, 0]), [0, 0, 0], [1, .80, 1]), look: (u) => [.9, .25 + .4 * u, .5, 0] });

  cabin({ dark, metal, glow, plank }); rows({ glow, metal });
  for (const side of [-1, 1]) sponson(side, { dark, metal, plank });

  // The step the wheel stands on.
  plank.lathe([[0, 0], [1.75, 0], [1.75, .11], [1.70, .14], [0, .14]], { around: 40, turn: place([0, deck(14.4), 14.4]), tile: [4, 2], look: [.9, 0, .5, 0] }); metal.ring(1.74, .035, { turn: place([0, deck(14.4) + .12, 14.4], [Math.PI / 2, 0, 0]), steps: 60, look: [.9, .6, .5, 0] });

  // Cords lie across the planks from side to side, coils and pins wait at the masts.
  for (const z of [-17.4, -11.6, -7.2, 4.4]) for (const side of [-1, 1]) cord.sweep((t) => { const x = mix(.8, foot(z) - .1, t); return [side * x, deck(z) + .09, z + Math.sin(t * 2.4) * 1.1 + side * .2]; }, () => .032, { steps: 16, around: 5, tile: [.25, .12], look: [.8, 0, .5, 0] });
  for (const [m, z] of MASTS.map((q, i) => [i, q.z])) for (const side of [-1, 1]) {
    const x = side * 1.35, y = deck(z - 1); for (const e of [-.65, .65]) metal.lathe(POST, { around: 10, turn: place([x, y, z + e], [0, 0, 0], [1.4, .95, 1.4]), look: [.8, .4, .5, 0] });
    dark.block([.20, .12, 1.6], { turn: place([x, y + .90, z]), look: [.95, .3, .5, 0] });
    for (let i = 0; i < 5; i++) { metal.lathe([[0, -.22], [.022, -.2], [.022, .1], [.035, .14], [.03, .22], [0, .25]], { around: 6, turn: place([x, y + .97, z - .56 + i * .28]), look: [.9, .6, .5, 0] }); coil([x - side * .16, y + .62, z - .56 + i * .28], .13, 4, [0, 0, 1.45]); }
    for (const e of [1.5, -1.7]) if (m === 0 || e < 0) coil([side * 1.7, deck(z + e) + .12, z + e], .34, 5, [Math.PI / 2, 0, 0]);
  }
  /** A coil of cord. */
  function coil(at, r, turns, tip) { cord.sweep((t) => { const a = t * turns * TURN, k = r * (1 - .35 * t); return [Math.cos(a) * k, Math.sin(a) * k, t * .09 - .045]; }, () => .030, { steps: turns * 14, around: 5, tile: [.25, .12], turn: place(at, tip), look: [.75, 0, .5, 0] }); }

  const of = (shape, material) => { const it = kit.casts(new kit.THREE.Mesh(shape.geometry, material)); it.frustumCulled = false; ship.add(it); still.seen.push(it); };
  of(plank, skins.plank()); of(dark, skins.panel()); of(metal, skins.bronze()); of(bone, skins.bone()); of(cord, skins.cord()); of(glow, skins.glow());
  return {};
}
const QUARTER_ = (z) => deck(Math.max(z, BREAK + .1));

/** The windows in the bulwark: four flames in a bronze frame. */
function rows({ glow, metal }) {
  for (const side of [-1, 1]) ROWS.forEach((_, i) => {
    const { at, look } = row(i, side), along = cross([0, 1, 0], look), y = [0, 1, 0]; glow.carry('aLamp', i + (side > 0 ? 5 : 0));
    // On the round foot the row bends with it.
    const spot = (a, b, off) => { const bend = i === 2 ? a * a / (2 * GUN.wide) : 0; return add(add(add(at, along, a), y, b), look, off - bend); };
    for (const k of [-.50, -.24, .12, .38]) {
      const m = k + .06, arch = (x) => Math.sqrt(1 - x * x);
      glow.sheet(6, 8, (u, v) => { const x = u * 2 - 1; return spot(m + x * .072, mix(-.12 - arch(x) * .06, .12 + arch(x) * .06, v), .015); }, { uv: [1, 1] });
      metal.sweep((t) => { const a = t * TURN, c = Math.cos(a), s = Math.sin(a); return spot(m + c * .092, s * .08 + Math.sign(s) * .12 * Math.min(1, Math.abs(s) * 3), .02); }, () => .018, { steps: 28, around: 5, up: look, tile: [.4, .4], look: [.8, .5, .5, 0] });
    }
    metal.sweep((t) => { const a = t * TURN, c = Math.cos(a), s = Math.sin(a), e = .42; return spot(Math.sign(c) * Math.pow(Math.abs(c), e) * .68, Math.sign(s) * Math.pow(Math.abs(s), e) * .30, .025); }, () => .030, { steps: 44, around: 6, up: look, tile: [.5, .5], look: [.8, .55, .5, 0] });
  });
}

/** The round foot of a gun, as high as the bulwark. */
function sponson(side, { dark, metal, plank }) {
  const y0 = deck(GUN.z), y1 = cap(GUN.z) + .07, r = GUN.wide, turn = place([side * GUN.x, y0, GUN.z]), h = y1 - y0;
  dark.lathe([[r + .10, 0], [r + .08, .08], [r - .02, .16], [r - .04, .4 * h], [r - .03, .8 * h], [r + .02, h - .1], [r + .06, h - .03]], { around: 48, turn, tile: [2, 1], look: (u) => [.45 + .5 * u, 0, .5, 0] });
  plank.lathe([[r + .06, h - .03], [r + .02, h], [.02, h + .02]], { around: 48, turn, tile: [4, 2], look: [1, .2, .5, 0] });
  for (const [q, y, k] of [[r + .09, .05, .05], [r + .0, .20, .028], [r + .01, h - .16, .028], [r + .08, h - .02, .045]]) metal.ring(q, k, { turn: place([side * GUN.x, y0 + y, GUN.z], [Math.PI / 2, 0, 0]), steps: 56, around: 7, look: [.9, .55, .5, 0] });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TURN + .16; metal.sweep((t) => [side * GUN.x + Math.sin(a + Math.sin(t * 5) * .10) * (r + .01), y0 + mix(.2, h - .16, t), GUN.z + Math.cos(a + Math.sin(t * 5) * .10) * (r + .01)], (t) => .018 + .02 * Math.pow(Math.abs(t * 2 - 1), 3), { steps: 16, around: 5, up: [Math.sin(a), 0, Math.cos(a)], look: [.8, .4, .5, 0] }); }
  // A low rail of its own.
  const ry = y1 + .30; metal.ring(r - .06, .028, { turn: place([side * GUN.x, ry, GUN.z], [Math.PI / 2, 0, 0]), steps: 56, around: 7, look: [1, .8, .5, 0] });
  for (let i = 0; i < 14; i++) { const a = i / 14 * TURN; metal.lathe([[.0, 0], [.045, 0], [.02, .06], [.017, .2], [.03, .26], [.02, .3]], { around: 6, turn: place([side * GUN.x + Math.sin(a) * (r - .06), y1, GUN.z + Math.cos(a) * (r - .06)]), look: [.9, .5, .5, 0] }); }
}

/** The front of the quarterdeck: a wall with a door and lit windows, a short rail over it, and steps on both sides. */
function cabin({ dark, metal, glow, plank }) {
  const z = BREAK, y0 = deck(z - .1), y1 = deck(z + .1) + .02, wide = foot(z) + .1;
  dark.sheet(30, 8, (u, v) => [mix(-wide, wide, u), mix(y0, y1, v), z - .02], { flip: true, uv: [2.4, .6], look: (u, v) => [mix(.4, .85, v), 0, .5, 0] });
  metal.sweep([[-wide, y1 + .02, z - .05], [0, y1 + .02, z - .05], [wide, y1 + .02, z - .05]], () => .06, { steps: 20, around: 8, look: [1, .6, .5, 0] });
  for (const x of [-3.3, -2.0, -.72, .72, 2.0, 3.3]) metal.lathe(POST, { around: 10, turn: place([x, y0, z - .10], [0, 0, 0], [1.7, y1 - y0, 1.7]), look: [.8, .35, .5, 0] });
  for (const side of [-1, 1]) {
    glow.carry('aLamp', CABIN[side < 0 ? 0 : 1]);
    for (const k of [0, 1]) { const m = side * (1.17 + k * .44); glow.sheet(5, 8, (u, v) => { const x = u * 2 - 1; return [m - x * .13, mix(y0 + 1.0, y0 + 1.62 + .22 * Math.sqrt(1 - x * x), v), z - .05]; }, { flip: true, uv: [1, 1] }); metal.sweep((t) => { const a = t * TURN; return [m + Math.cos(a) * .17, y0 + 1.4 + Math.sin(a) * .47, z - .06]; }, () => .028, { steps: 28, around: 6, up: [0, 0, 1], look: [.8, .5, .5, 0] }); }
    for (let i = 0; i < 8; i++) { const t = (i + .5) / 8, h = mix(y0, y1, t); plank.block([1.15, .07, .30], { turn: place([side * 3.35, h + .12, z - .2 - (1 - t) * 1.9]), tile: 2, look: [.8, .2, .5, 0] }); }
  }
  const top = y1 + .62; metal.sweep([[-2.5, top, z + .06], [0, top + .02, z + .06], [2.5, top, z + .06]], () => .05, { steps: 16, around: 8, look: [1, .7, .5, 0] });
  for (let x = -2.5; x <= 2.51; x += .5) metal.lathe(POST, { around: 8, turn: place([x, y1, z + .06], [0, 0, 0], [.8, .62, .8]), look: [.9, .4, .5, 0] });
}
