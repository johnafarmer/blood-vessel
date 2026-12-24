// The amber lights of the ship: where each one is, and in which order they go out. They go from the bow aft, and the last are the two rows nearest the wheel.
import { deck, foot, height, inside } from './form.js';
import { mix } from './shape.js';

/** Where the rows of windows in the bulwark are, along her. The third looks out of the round foot of the gun. */
export const ROWS = [-13.6, -8.2, -3, 1.9, 6.2];
export const GUN = { x: 3.9, z: -3, wide: 1.12 };
/** The middle of a row: a place, and the way it looks. */
export function row(i, side) {
  const z = ROWS[i], y = i === 4 ? 4.05 : deck(z) + .66;
  if (i === 2) { const a = .62; return { at: [side * (GUN.x - Math.sin(a) * (GUN.wide + .01)), 3.62, z + Math.cos(a) * (GUN.wide + .01)], look: [-side * Math.sin(a), 0, Math.cos(a)] }; }
  const t = (y - deck(z)) / (height(z, 1) - deck(z)), x = mix(foot(z), inside(z), t), e = .5, lean = (inside(z + e) - inside(z - e)) / (2 * e), l = Math.hypot(1, lean);
  return { at: [side * (x - .02), y, z], look: [-side / l, 0, lean / l] };
}

/** x, y, z, how strong, and its turn in going out. */
const PLACES = [
  ...[-1, 1].flatMap((side) => ROWS.map((_, i) => { const { at, look } = row(i, side); return [at[0] + look[0] * .22, at[1], at[2] + look[2] * .22, 1, 6 + i * 2.4 + (side + 1) / 2]; })),
  [0, 7.20, 14.12, .34, 11.6], [-2.1, 4.35, 10.35, .9, 4], [2.1, 4.35, 10.35, .9, 5],
  [-2.4, 3.0, 21.3, .8, 0], [2.4, 3.0, 21.3, .8, 1], [-2.4, 5.2, 22.1, .8, 2], [2.4, 5.2, 22.1, .8, 3], [0, 5.75, 11.9, .65, 8.8],
  // The hanging lanterns. lanterns.js moves them.
  [-4, 5, -10.4, .75, 5.6], [4, 5, -10.4, .75, 6.6], [-4, 5, 4, .75, 9.6], [4, 5, 4, .75, 10.4],
];
export const COMPASS = 10, CABIN = [11, 12], GALLERY = [13, 14, 15, 16], WAY = 17, LANTERNS = 18;
/** Which light a window of the outer skin goes out with. */
export const near = (z, side) => { let best = 0; ROWS.forEach((r, i) => { if (Math.abs(r - z) < Math.abs(ROWS[best] - z)) best = i; }); return best + (side > 0 ? 5 : 0); };

export function lights(glow) {
  PLACES.forEach(([x, y, z], i) => glow[i].set(x, y, z, 0));
  return { update(s) {
    // How many turns have gone out, and a flame each that leans a little and thins before it goes.
    const gone = (1 - s.slits) * 18.6;
    PLACES.forEach(([, , , strong, turn], i) => {
      const left = Math.min(Math.max((turn + 1 - gone) / .8, 0), 1), flame = .93 + .05 * Math.sin(s.time * 7.3 + i * 2.1) * Math.sin(s.time * 3.1 + i) + .02 * Math.sin(s.time * 17 + i * 5);
      // By day the compass hardly shows its flame. Sealed, the rows on deck are all the light there is, and are turned up.
      const much = i === COMPASS ? .2 + .8 * Math.min(Math.max((s.lamps - .45) / .5, 0), 1) : i < COMPASS || i >= WAY ? 1 + 2.2 * s.fold : 1;
      glow[i].w = strong * much * s.lamps * left * flame * (1 - s.shudder * .3 * (Math.sin(s.time * 43 + i * 3) > 0 ? 1 : 0));
    });
  } };
}
