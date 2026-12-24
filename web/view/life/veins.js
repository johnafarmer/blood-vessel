// The veins of a small sail, grown once the way real ones do: spots all over the cloth ask for blood, the nearest vein reaches toward them, and a spot that is reached is still.
// What feeds more is thicker. `veins` gives a picture of 6.6 by 5.8 meters with the low front corner of the sail near its origin.
const SIDE = 512, STEP = .011, SEES = .16, REACHED = .017, SPOTS = 1500;

export function veins(kit) {
  const { THREE } = kit, dice = kit.random(208), spots = [], x = [.02], y = [.02], from = [-1];
  // The corners of the cloth: low in front, high behind, and the free one. A little over the edge, so no vein stops short of it.
  const inside = (p, q) => q > p * .02 - .02 && q < p * 1.42 + .10 && q < 1.10 - (p - .70) * 3.6;
  for (let tries = 0; spots.length < SPOTS * 2 && tries < SPOTS * 9; tries++) { const p = dice() * 1.02, q = dice() * 1.02; if (inside(p, q)) spots.push(p, q); }
  const near = new Map(), key = (p, q) => Math.floor(p / SEES) * 64 + Math.floor(q / SEES), add = (i) => { const k = key(x[i], y[i]); if (!near.has(k)) near.set(k, []); near.get(k).push(i); }; add(0);
  for (let round = 0; round < 170 && spots.length; round++) {
    const pull = new Map();
    for (let s = spots.length - 2; s >= 0; s -= 2) {
      const p = spots[s], q = spots[s + 1]; let best = -1, least = round < 6 ? 9 : SEES * SEES;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of near.get(key(p + a * SEES, q + b * SEES)) ?? []) { const d = (x[i] - p) ** 2 + (y[i] - q) ** 2; if (d < least) { least = d; best = i; } }
      if (best < 0) continue;
      if (least < REACHED * REACHED) { spots.splice(s, 2); continue; }
      const d = Math.sqrt(least), g = pull.get(best) ?? [0, 0]; g[0] += (p - x[best]) / d; g[1] += (q - y[best]) / d; pull.set(best, g);
    }
    if (!pull.size) break;
    for (const [i, [gx, gy]] of pull) {
      // It keeps some of its way, so it bends and does not break.
      const up = from[i], ox = up < 0 ? 0 : (x[i] - x[up]) / STEP, oy = up < 0 ? 0 : (y[i] - y[up]) / STEP, d = Math.hypot(gx, gy) || 1, vx = gx / d + ox * .55 + (dice() - .5) * .35, vy = gy / d + oy * .55 + (dice() - .5) * .35, l = Math.hypot(vx, vy) || 1;
      x.push(x[i] + vx / l * STEP); y.push(y[i] + vy / l * STEP); from.push(i); add(x.length - 1);
    }
  }
  const feeds = new Float32Array(x.length).fill(1); for (let i = x.length - 1; i > 0; i--) feeds[from[i]] += feeds[i];
  const at = new Uint8Array(SIDE * SIDE);
  for (let i = 1; i < x.length; i++) {
    const thick = .00085 * Math.pow(feeds[i], .37) * SIDE, r = Math.max(thick, .6), light = 255 * Math.min(.35 + thick * .45, 1);
    for (let n = 0; n < 6; n++) {
      const cx = (x[i] + (x[from[i]] - x[i]) * n / 6) * SIDE, cy = (y[i] + (y[from[i]] - y[i]) * n / 6) * SIDE, k = Math.ceil(r + 1);
      for (let b = Math.max(Math.floor(cy) - k, 0); b <= Math.min(cy + k, SIDE - 1); b++) for (let a = Math.max(Math.floor(cx) - k, 0); a <= Math.min(cx + k, SIDE - 1); a++) { const v = Math.min(Math.max(r + .5 - Math.hypot(a + .5 - cx, b + .5 - cy), 0), 1) * light; if (v > at[b * SIDE + a]) at[b * SIDE + a] = v; }
    }
  }
  const it = new THREE.DataTexture(at, SIDE, SIDE, THREE.RedFormat); it.minFilter = THREE.LinearMipmapLinearFilter; it.magFilter = THREE.LinearFilter; it.generateMipmaps = true; it.anisotropy = 4; it.needsUpdate = true; return it;
}
