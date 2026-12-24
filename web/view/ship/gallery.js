// The stern: two tiers of ivory tracery around rows of small amber windows, from quarter to quarter, on a post like a wishbone.
import { around, skin, away } from './form.js';
import { GALLERY } from './lights.js';
import { Shape, add, clamp, ease, mix, path } from './shape.js';

/** Low and high edge of each tier, as heights of the skin. */
const TIERS = [{ low: .485, high: .665, cells: 9 }, { low: .715, high: .905, cells: 9 }], REACH = .985;

export function create({ ship, kit, skins, still }) {
  const bone = new Shape(), glow = new Shape().carry('aLamp', 0), metal = new Shape(), dark = new Shape(), levels = new Map();
  /** A place around the stern at a height of the skin. */
  const at = (w, v, off) => { const key = Math.round(clamp(v, .05, 1) * 200); let go = levels.get(key); if (!go) levels.set(key, go = around(key / 200)); return go(clamp(w, -1, 1), off); };
  const spot = (w, v, off) => { const k = clamp(v, .05, 1) * 200, a = Math.floor(k), t = k - a, p = at(w, a / 200, off), q = at(w, Math.min(a + 1, 200) / 200, off); return p.map((x, c) => mix(x, q[c], t)); };

  // The bands stand out like shelves, most of all at the corners, and run out along her sides.
  const shelf = (v, big, off) => bone.sweep((t) => { const w = mix(-REACH, REACH, t), corner = Math.exp(-Math.pow((Math.abs(w) - .50) / .10, 2)); return spot(w, v + .006 * Math.cos(w * 3), off + corner * .16); },
    (t) => { const e = ease(0, .16, Math.min(t, 1 - t)); return [big * (.35 + .65 * e), big * (.55 + 1.05 * e)]; }, { steps: 120, around: 12, tile: [2, 1], look: (t, a) => [1, Math.max(Math.cos(a), 0) * .7, .5, 0] });
  shelf(.455, .15, .16); shelf(.69, .16, .17); shelf(.945, .19, .17);
  for (const v of [.482, .665, .716, .915]) metal.sweep((t) => spot(mix(-.9, .9, t), v, .10), () => .035, { steps: 90, around: 6, look: [.7, .3, .5, 0], tile: [.5, .5] });

  TIERS.forEach(({ low, high, cells }, tier) => {
    const edge = (k) => mix(-.86, .86, k / cells), tall = (high - low);
    for (let k = 0; k <= cells; k++) {
      // The mullions draw in at the waist and spread into the shelves.
      const w = edge(k), big = k === 0 || k === cells ? 1.5 : 1;
      bone.sweep((t) => spot(w, mix(low - .02, high + .02, t), .22 - .13 * Math.sin(t * Math.PI)), (t) => (.075 + .125 * Math.pow(Math.abs(t * 2 - 1), 2.4)) * big, { steps: 16, around: 9, up: [1, 0, .01], look: [.95, .35, .5, 0] });
    }
    for (let k = 0; k < cells; k++) {
      const a = edge(k), b = edge(k + 1), mid = (a + b) / 2, lamp = GALLERY[(tier ? 2 : 0) + (mid > 0 ? 1 : 0)];
      glow.carry('aLamp', lamp);
      // One pointed arch over a pair of lancets.
      bone.sweep((t) => { const x = t * 2 - 1, w = mix(a, b, .5 + x * .42); return spot(w, low + tall * (.40 + .56 * Math.pow(1 - Math.pow(Math.abs(x), 1.7), .62)), .10); }, () => .054, { steps: 18, around: 6, up: [0, 1, 0], look: [.85, .3, .5, 0] });
      for (const s of [-1, 1]) {
        const m = mix(a, b, .5 + s * .185), wide = (b - a) * .088, arch = (x) => .28 + .34 * Math.pow(1 - Math.pow(Math.abs(x), 1.5), .7);
        glow.sheet(6, 8, (u, v) => { const x = u * 2 - 1; return spot(m + x * wide, low + tall * mix(.12, arch(x) + .06, v), .065); }, { uv: [1, 1] });
        bone.sweep((t) => { const n = t * 3; if (n < 1) return spot(m - wide, low + tall * mix(.09, .36, n), .085); if (n > 2) return spot(m + wide, low + tall * mix(.36, .09, n - 2), .085); const x = (n - 1) * 2 - 1; return spot(m + x * wide, low + tall * (arch(x) + .06), .085); }, () => .036, { steps: 24, around: 5, up: [0, .3, 1], look: [.8, .25, .5, 0] });
      }
      metal.sweep((t) => spot(mix(a, b, t), low + tall * .09, .05), () => .022, { steps: 6, around: 5, look: [.7, .4, .5, 0] });
    }
  });

  // Behind the tracery it is dark, so the windows sit deep.
  dark.sheet(90, 14, (u, v) => spot(mix(-.95, .95, u), mix(.47, .925, v), .035), { uv: [6, 2], look: [.45, 0, .5, 0] });

  for (const side of [-1, 1]) {
    // One great curved arm holds the quarter: from the taffrail down in front of the galleries to the water.
    const line = path([[17.9, 1.0, .12], [16.2, .955, .22], [15.0, .82, .27], [14.6, .66, .27], [14.75, .48, .24], [15.0, .32, .18], [15.0, .16, .06]].map(([z, v, off]) => skin(z, v, side, off)));
    bone.sweep(line, (t) => [.13 + .27 * Math.sin(Math.PI * Math.pow(clamp(t * .96 + .04), .8)), .11 + .15 * Math.sin(Math.PI * Math.pow(t * .97 + .02, .75))], { steps: 46, around: 14, up: (t) => { const o = away(15, mix(.95, .2, t), side); return [0, .15, 1 - Math.abs(o[2])]; }, look: (t) => [1, .45, .5, .2] });
    // The wishbone under the middle.
    bone.sweep(path([spot(side * .40, .455, .18), spot(side * .24, .415, .14), spot(side * .10, .35, .12), spot(side * .03, .25, .16), spot(side * .012, .12, .14), spot(side * .01, .05, .02)]), (t) => .15 + .07 * t, { steps: 28, around: 10, up: [side, .2, .1], look: [1, .4, .5, 0] });
    metal.lathe([[.0, 0], [.10, .02], [.13, .10], [.05, .18], [.05, .24], [.17, .30], [.18, .34], [.02, .36]], { turn: new kit.THREE.Matrix4().makeTranslation(...add(spot(side * .5, .98, -.05), [0, .1, 0])), look: [1, .5, .5, 0] });
  }
  const of = (shape, material) => { const it = kit.casts(new kit.THREE.Mesh(shape.geometry, material)); it.frustumCulled = false; ship.add(it); still.seen.push(it); };
  of(bone, skins.bone()); of(metal, skins.bronze()); of(dark, skins.sinew()); of(glow, skins.glow());
  return {};
}
