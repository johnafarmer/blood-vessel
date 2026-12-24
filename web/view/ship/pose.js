// How far everything on the ship is at a moment of the fold, 0 open to 1 sealed. The one place that knows the order: the sails draw in, the masts bend down joint by
// joint from the top, the ribs grow and curl until their tips meet, the membrane between them tightens, and the fins open. It only looks at `fold`, so it runs backwards as well.
import { clamp, ease, mix } from './shape.js';
import { BREAK, MASTS, deck } from './form.js';

/** A move with weight: it starts slowly, comes near, and snaps home. */
function snap(x, near = .93, late = .84) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  if (x < late) return near * ease(0, 1, x / late);
  const t = (x - late) / (1 - late), over = 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
  return mix(near, 1, over);
}
const inout = (x) => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

/** The joints of each mast: how long each bone is and how thick at its foot. */
export const BONES = MASTS.map(({ high }, m) => {
  const n = m ? 12 : 15, sum = Array.from({ length: n }, (_, i) => 1.25 - i / n * .72).reduce((a, b) => a + b);
  return Array.from({ length: n }, (_, i) => { const t = i / n; return { long: high * (1.25 - t * .72) / sum, thick: (m ? .80 : 1) * (.60 * Math.pow(1 - t, .85) + .115 + .12 * Math.pow(1 - t, 9)) }; });
});

export function pose() {
  const it = { fold: 0, set: 1, down: 0, ribs: new Float32Array(6), window: 0, tight: 0, drawn: 0, fins: 0, masts: BONES.map((b) => new Float32Array((b.length + 1) * 4)) };

  /** Where every joint of a mast is: y, z, and how far its bone leans to the bow. The last one is the tip. */
  function mast(m, f, sway) {
    const bones = BONES[m], n = bones.length, out = it.masts[m], shrink = m ? .61 : .785; let y = MASTS[m].z > BREAK ? 5.5 : 3.1, z = MASTS[m].z, ly = y + .12, lz = z;
    for (let i = 0; i < n; i++) {
      const h = i / (n - 1), rest = m ? .035 + .05 * Math.sin(h * 2.6) : .10 + .15 * Math.sin(h * 2.9) * (1 - h * .35), go = inout((f - (.13 + .20 * (1 - h))) / .27), l = bones[i].long, s = mix(1, shrink * mix(1.18, .74, h), ease(.2, .62, f));
      // Where it will lie: along the deck, which rises to the bow.
      const nz = lz - l * shrink * mix(1.18, .74, h), ny = deck(nz) + .30 + bones[i].thick * .1, flat = Math.atan2(lz - nz, ny - ly); ly = ny; lz = nz;
      const a = mix(rest + sway * (h * h + .1), flat, go);
      out[i * 4] = y; out[i * 4 + 1] = z; out[i * 4 + 2] = a; out[i * 4 + 3] = s; y += Math.cos(a) * l * s; z -= Math.sin(a) * l * s;
    }
    out[n * 4] = y; out[n * 4 + 1] = z; out[n * 4 + 2] = out[n * 4 - 2]; out[n * 4 + 3] = 1;
  }

  it.update = (s) => {
    const f = s.fold; it.fold = f; it.set = 1 - ease(.0, .30, f); it.down = ease(.13, .60, f);
    for (let i = 0; i < 6; i++) { const late = (5 - i) * .018; it.ribs[i] = snap(clamp((f - .20 - late) / .70), .968, .82); }
    // The pair the eye at the wheel looks out between goes first, to catch the sails.
    it.window = snap(clamp((f - .10) / .56), .968, .82); it.drawn = ease(.34, .86, f); it.tight = snap(clamp((f - .60) / .38)); it.fins = ease(.62, .98, f);
    const breath = Math.sin(s.time * .7) * .006 + s.shudder * Math.sin(s.time * 31) * .02; mast(0, f, breath); mast(1, f, breath * 1.4);
  };
  /** The masts as they lie when all is done, whatever the fold is. */
  it.lie = () => { mast(0, 1, 0); mast(1, 1, 0); };
  /** A place on a mast, `h` 0 to 1 of its height, `ahead` meters before it. Port and starboard are 0. */
  it.on = (m, h, ahead = 0) => {
    const n = BONES[m].length, x = clamp(h) * n, i = Math.min(Math.floor(x), n - 1), t = x - i, o = it.masts[m], a = o[i * 4 + 2];
    return [0, mix(o[i * 4], o[i * 4 + 4], t) + Math.sin(a) * ahead, mix(o[i * 4 + 1], o[i * 4 + 5], t) - Math.cos(a) * ahead];
  };
  return it;
}
