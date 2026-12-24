// The hull: one dark skin with sinews over it, held by ivory: the sheer, the cheeks of the bow, the two needles with their cords, and the small lights in her side.
import { PAIRS, cap, ends, half, height, skin, up, away } from './form.js';
import { near } from './lights.js';
import { Shape, TURN, add, blend, clamp, cross, ease, mix, path, place, unit } from './shape.js';

/** The middle line of a needle, t 0 in the cheek of the bow to 1 at the tip. */
export const needle = (side) => path([[3.75, 4.18, -13.2], [3.35, 4.45, -16], [2.72, 4.80, -19.4], [2.28, 5.16, -23], [1.98, 5.62, -26.6], [1.58, 6.32, -30.2], [1.20, 7.30, -33.2], [.90, 8.60, -35.8]].map(([x, y, z]) => [x * side, y, z]));

/** Cord wound around a line, from t0 to t1. */
export function wound(shape, line, t0, t1, turns, off, thick, steps = 14) {
  return shape.sweep((k) => { const t = mix(t0, t1, k), e = .003, way = unit([0, 1, 2].map((c) => line(t + e)[c] - line(t - e)[c])), side = unit(cross(way, [0, 1, 0])), top = cross(side, way), a = k * turns * TURN, r = typeof off === 'function' ? off(t) : off;
    return add(add(line(t), side, Math.cos(a) * r), top, Math.sin(a) * r); }, () => thick, { steps: Math.round(turns * steps), around: 5, tile: [.22, .1], look: [.8, 0, .5, 0] });
}

export function create({ ship, kit, skins, still }) {
  const roll = kit.random(41), dark = new Shape(), bone = new Shape(), cord = new Shape(), metal = new Shape(), glow = new Shape().carry('aLamp', 0);
  for (const side of [-1, 1]) {
    // The skin. Folds of sinew run along it, from low at the bow to high at the stern.
    dark.sheet(190, 44, (u, v) => {
      const w = Math.pow(v, 1.0), [a, b] = ends(w), z = mix(a, b, .5 - .5 * Math.cos(u * Math.PI) * (1 - .25 * Math.sin(u * Math.PI)));
      const fold = Math.pow(1 - Math.abs(kit.noise(z * .16 + 3, w * 7 + z * .05, side * 5)), 4) * .11 + Math.pow(1 - Math.abs(kit.noise(z * .35, w * 15 - z * .07, side * 9)), 5) * .05;
      return half(z, w) < .05 ? [0, height(z, w), z] : skin(z, w, side, (fold - .06) * ease(14.4, 12, z) * ease(0, .25, w) * ease(1, .9, w) * ease(0, 1.5, half(z, w)));
    }, { uv: (u, v) => [u * 6, v * 2], flip: side > 0 });
    // Sinews that lie on it, drawn tight.
    for (let i = 0; i < 34; i++) {
      const z0 = mix(-15, 13, roll()), long = mix(6, 17, roll()), v0 = mix(.32, .82, roll()), lift = mix(-.10, .22, roll()), r = mix(.025, .085, roll() ** 2), wave = roll() * 9;
      dark.sweep((t) => { const z = Math.min(z0 + t * long, 17.5 - v0), v = clamp(v0 + lift * t + Math.sin(t * 5 + wave) * .018, .08, .93); return skin(z, v, side, r * .35 - .02); }, (t) => r * Math.sin(Math.PI * Math.pow(t, .7)) + .008, { steps: 26, around: 6, tile: [1.5, 1], look: [1, 0, .5, 0], up: (t) => away(z0 + t * long, .6, side) });
    }
    // The sheer, thicker where a rib goes by, and a second line under it that comes down from the stern.
    const thick = (z) => { let k = 0; for (const p of PAIRS) k = Math.max(k, Math.exp(-Math.pow((z - p + 1) / .9, 2))); return k; };
    const sheer = (z) => add(skin(z, .955, side, .07), [0, .02, 0]);
    bone.sweep((t) => sheer(mix(-20.6, 21.0, t)), (t) => { const z = mix(-20.6, 21, t), k = 1 + thick(z) * .22; return [.27 * k * ease(0, .06, t) * mix(1, .8, ease(12, 21, z)) + .03, .155 * k]; }, { steps: 200, around: 12, tile: [2, 1], look: (t, a) => [1, Math.max(Math.cos(a), 0) * .8, .5, 0], up: (t) => { const z = mix(-20.6, 21, t); return unit([0, 1, -(cap(z + .1) - cap(z - .1)) / .2]); } });
    const low = path([[20.2, .70], [16.5, .685], [13, .66], [9, .69], [5, .80], [1.8, .925]].map(([z, v]) => skin(z, v, side, .10)));
    bone.sweep(low, (t) => [.17 * (1 - t * .45), .12 * (1 - t * .4)], { steps: 60, around: 9, up: [0, 1, 0], look: (t, a) => [1, Math.max(Math.cos(a), 0) * .7, .5, 0] });
    // Bone grows out of each rib to both sides and into the sheer, and leaves pointed windows of dark between. Aft of the waist a lighter arch grows out of it toward the next.
    PAIRS.forEach((p, k) => { for (const way of [-1, 1]) {
      const reach = mix(1.9, 2.6, roll()), v = .66 + roll() * .05, near_ = p - .55, thickest = k === 0 ? .20 : .24;
      bone.sweep(path([skin(near_ - .1, v - .16, side, .20), skin(near_ + way * .42, v + .03, side, .19), skin(near_ + way * reach * .52, .865, side, .15), skin(near_ + way * reach * .95, .935, side, .11), skin(near_ + way * reach * 1.4, .96, side, .08)]), (t) => [.045 + thickest * Math.pow(1 - t, 1.25), .06 + .13 * (1 - t)], { steps: 20, around: 9, up: (t) => away(p, .85, side), look: (t, a) => [.95, .3 + .4 * Math.max(Math.cos(a), 0), .5, 0] });
    } });
    // Along the rail it goes on: a low arch from rib to rib, and a stay from each one's root up to the hand rail.
    for (let k = 0; k < 5; k++) { const a = PAIRS[k] - 1.3, b = PAIRS[k + 1] - 1.6; bone.sweep((t) => { const z = mix(a, b, t); return add(skin(z, 1, side, -.10), [0, .05 + .40 * Math.pow(Math.abs(t * 2 - 1), 2.6), 0]); }, (t) => [.035 + .075 * Math.pow(Math.abs(t * 2 - 1), 3), .05 + .05 * Math.pow(Math.abs(t * 2 - 1), 3)], { steps: 26, around: 7, look: (t, a) => [1, .4 + .4 * Math.max(Math.cos(a), 0), .5, 0] }); }
    // The cheeks of the bow: two arms from the first rib that leave an eye of dark between them and the sheer, and a strut down the stem.
    const cheek = (k) => path([skin(-13.2, .68 - k * .16, side, .18), skin(-15.2, .70 - k * .10, side, .19), skin(-17.6, .78 - k * .05, side, .18), skin(-20.0, .875, side, .15), add(needle(side)(.44), [0, -.24, 0])]), swell = (t, a, b) => a + b * Math.pow(Math.sin(Math.PI * clamp(t * .9 + .06)), .8);
    for (const [k, b] of [[0, .16], [1.15, .13]]) bone.sweep(cheek(k), (t) => [swell(t, .09, b) + .10 * Math.pow(1 - t, 3), .13], { steps: 36, around: 10, look: (t, a) => [1, Math.max(Math.cos(a), 0) * .7, .5, 0] });
    bone.sweep(path([skin(-19.6, .85, side, .15), skin(-19.1, .72, side, .18), skin(-17.7, .54, side, .18), skin(-16.1, .38, side, .14), skin(-14.9, .25, side, .05)]), (t) => [.08 + .27 * Math.sin(Math.PI * Math.pow(t, .62)), .14 * (1 - t * .4)], { steps: 26, around: 10, up: (t) => away(-16.5, .55, side), look: [1, .35, .5, 0] });
    for (const [z, a, b] of [[-15.9, .92, .62], [-17.6, .93, .66], [-19.2, .94, .74]]) bone.sweep(path([skin(z + .5, a, side, .13), skin(z - .1, mix(a, b, .5), side, .17), skin(z + .35, b, side, .15)]), (t) => .06 + .10 * Math.pow(Math.abs(t * 2 - 1), 1.6), { steps: 12, around: 8, look: [.95, .35, .5, 0] });
    // The needles.
    const line = needle(side), stout = (t) => .60 * Math.pow(Math.max(1 - Math.pow(t, 1.9), 0), .8) * ease(-.10, .20, t) + .012;
    bone.sweep(line, (t) => [stout(t), stout(t) * .84], { steps: 90, around: 16, tile: [2.4, 1.2], look: (t) => [1, .35 + .6 * ease(.7, 1, t), .5, ease(.6, 1, t)], bulge: (a, t) => 1 + .05 * Math.sin(t * 23 + a * 2) * (1 - t) - .05 * Math.pow(Math.max(Math.cos(a * 2 + 1), 0), 6) });
    // The barb: a short horn that leaves each one below, and looks back.
    const from = line(.60), to = line(.66); bone.sweep(path([line(.555), add(blend(from, to, .3), [side * .05, -.26, 0]), add(to, [side * .10, -.72, -.55])]), (t) => .20 * (1 - t) + .008, { steps: 14, around: 9, look: [1, .5, .5, 0] });
    // Black cord binds them to the bow.
    for (const [a, b, n, o] of [[.18, .215, 3, .05], [.31, .35, 4, .05], [.385, .47, 8, .05], [.49, .505, 2, .06]]) wound(cord, line, a, b, n, (t) => stout(t) + o * .6, .036);
    for (let i = 0; i < 9; i++) { const t = mix(.30, .47, i / 8), a = line(t), b = [side * .02, 5.45 - i * .05 + roll() * .1, mix(-20.8, -22.75, i / 8)], hang = .06 + roll() * .22; cord.sweep((k) => add(blend(a, b, k), [0, Math.sin(k * Math.PI) * -hang + stout(t) * (1 - k), 0]), () => .026 + roll() * .0, { steps: 9, around: 5, tile: [.2, .1] }); }
    // Slits of light low in her side, three to a frame.
    for (const z of [12.9, 8.9, 3.9, -1.5, -6.9, -11.4]) for (const more of z === 3.9 || z === -1.5 ? [0, 1.5] : [0]) {
      const y = 2.72 + (z > 10 ? .35 : z < -8 ? .35 : 0), at = z + more, v = up(at, y), o = away(at, v, side); glow.carry('aLamp', near(at, side));
      const slot = (k, off) => skin(at + k, up(at + k, y + (cap(at + k) - cap(at)) * .8), side, off);
      metal.sweep((t) => { const a = t * TURN, x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), .55) * .50, h = Math.sin(a) * .19; return add(slot(x, .085), [0, h, 0]); }, () => .035, { steps: 30, around: 6, up: o, tile: [.5, .5], look: [.8, .45, .5, 0] });
      for (const k of [-.29, 0, .29]) glow.sheet(4, 4, (u, w) => add(slot(k + (u - .5) * .22, .078), [0, (w - .5) * .25, 0]), { flip: side > 0, uv: [1, 1] });
    }
  }
  // The stem, and cords along it.
  cord.sweep((t) => { const v = mix(.3, .99, t), z = ends(v)[0]; return [0, height(z, v), z - .03]; }, (t) => .10 - t * .03, { steps: 24, around: 7, up: [1, 0, 0], tile: [.5, .2] });
  bone.lathe([[.0, -.1], [.17, 0], [.20, .12], [.12, .22], [.16, .32], [.09, .44], [0, .48]], { around: 12, turn: place([0, 5.36, -22.5], [0, 0, 0], .8), look: [1, .5, .5, 0] });
  const of = (shape, material) => { const it = kit.casts(new kit.THREE.Mesh(shape.geometry, material)); it.frustumCulled = false; ship.add(it); still.seen.push(it); return it; };
  of(dark, skins.sinew()); of(bone, skins.bone()); of(cord, skins.cord()); of(metal, skins.bronze()); of(glow, skins.glow());
  return {};
}
