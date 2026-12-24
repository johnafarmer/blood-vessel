// The lines of the ship: where her skin, decks and rail run, where her ribs and masts stand. Meters on the ship: bow -Z, starboard +X, up +Y, 0 at the waterline.
import { add, clamp, cross, ease, mix, sub, through, unit } from './shape.js';

/** The beat in which the coast rises, and how many seconds it takes. blood/act.blood says so. */
export const RISE = 7, RISING = 25;

export const BREAK = 9.8, MAIN = 3, QUARTER = 5.4;
/** Where the six pairs of ribs leave the keel, and how far forward each one leans by its tip. */
export const PAIRS = [-14.6, -9.4, -4.2, 1.2, 6.6, 11.6], LEAN = 1.5;
export const MASTS = [{ z: -2.6, high: 24 }, { z: 8.7, high: 17 }];

/** The broad cap of the bulwark, the ship's sheer: low in the waist, up to the bow, and up in one sweep to the stern. */
export const cap = through([[-22.6, 5.42], [-18, 4.86], [-12, 4.36], [-5, 4.12], [1, 4.12], [6, 4.50], [10, 5.50], [14, 6.22], [18, 7.45], [22.4, 9.15]]);
export const deck = (z) => (z > BREAK ? QUARTER + (z - BREAK) * .012 + ease(16.2, 21, z) * 1.5 : MAIN + ease(-9, -22, z) * 1.25);

/** The line of the keel: deepest amidships, and up to both ends. */
export const keel = through([[-18, -.9], [-15, -1.7], [-10, -2.6], [-3, -3], [5, -3], [11, -2.5], [16, -1.2], [22, .1]]);

const bow = through([[0, -11.8], [.12, -15.0], [.26, -17.2], [.42, -18.9], [.6, -20.3], [.8, -21.6], [1, -22.6]]);
const stern = through([[0, 12.8], [.12, 15.6], [.26, 17.0], [.38, 18.1], [.455, 19.9], [.50, 20.35], [.64, 20.55], [.70, 21.2], [.88, 21.5], [1, 22.4]]);
const wide = through([[0, .09], [.07, .34], [.17, .62], [.3, .86], [.42, .975], [.55, 1.02], [.72, 1.03], [.88, 1.0], [1, .985]]);

/** Half her width at a place along her, v 0 at the keel to 1 at the cap. */
export function half(z, v) {
  const f = clamp((z - bow(v)) / mix(16, 19.5, v)), fine = 1 - Math.pow(1 - f, 1.75);
  const run = clamp((stern(v) - z) / 13), low = 1 - Math.pow(1 - run, 1.9);
  const box = clamp((stern(v) - z) / 3.4), high = Math.pow(1 - Math.pow(1 - box, 2.4), .46) * (1 - ease(10, 23, z) * .13);
  return 5 * wide(v) * fine * mix(low, high, ease(.36, .50, v));
}
export const ends = (v) => [bow(v), stern(v)];
export const height = (z, v) => mix(keel(z), cap(z), v);
/** How far up the skin a height lies. */
export const up = (z, y) => (y - keel(z)) / (cap(z) - keel(z));

/** A place on her skin, `off` meters away from it. side is -1 to port and 1 to starboard. */
export function skin(z, v, side, off = 0) {
  const at = [half(z, v) * side, height(z, v), z];
  return off ? add(at, away(z, v, side), off) : at;
}
/** The way out from her skin. */
export function away(z, v, side) {
  const e = .02, a = sub(skin(z + e, v, side), skin(z - e, v, side)), b = sub(skin(z, Math.min(v + e, 1), side), skin(z, Math.max(v - e, 0), side)), n = unit(cross(b, a));
  return side > 0 ? n : [-n[0], -n[1], -n[2]];
}

/** Around the stern at a height: w -1 at the port quarter, 0 right aft, 1 at the starboard quarter. `off` as in `skin`. It goes even all the way around. */
export function around(v, from = 13.6) {
  const points = [], far = [0], z1 = stern(v);
  for (let i = 0; i <= 60; i++) { const z = mix(from, z1, 1 - Math.pow(1 - i / 60, 2.6)); points.push([half(z, v), z]); if (i) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])); }
  return (w, off = 0) => {
    const want = (1 - Math.abs(w)) * far[60], side = w < 0 ? -1 : 1; let i = 0; while (i < 59 && far[i + 1] < want) i++;
    const t = clamp((want - far[i]) / (far[i + 1] - far[i] || 1)), x = mix(points[i][0], points[i + 1][0], t), z = mix(points[i][1], points[i + 1][1], t), dx = points[i + 1][0] - points[i][0], dz = points[i + 1][1] - points[i][1], l = Math.hypot(dx, dz) || 1;
    return [(x + dz / l * off) * side, height(z, v), z - dx / l * off];
  };
}

/** The inside of the bulwark: x of the wall's foot and head at a place along her. */
export const inside = (z) => Math.max(half(z, 1) - .62, .02);
export const foot = (z) => Math.max(half(z, .92) - .95, .02);

/** Half her width where the sea stands, for a row of heights from below the waterline up. What web/view/kit.js holds as HULL is this, `at` meters of water over the waterline, from the bow aft. */
export function outline(high, z) { const v = clamp(up(z, high)), [a, b] = ends(v); return z <= a || z >= b ? 0 : half(z, v); }
