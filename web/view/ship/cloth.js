// Cloth that lives: a net of points held by threads, pushed by the wind, pulled along by what it hangs on. All cloths share one small picture of where their points are,
// and gl/ship_cloth.glsl lays a smooth surface through them.
import * as THREE from 'three';

/** Points along each side, the number of the last one, and the side of a cloth's place in the picture. */
export const SIDE = 17, LAST = SIDE - 1, ROOM = SIDE + 2;
const STEP = 1 / 60, MANY = SIDE * SIDE;

export function cloths(many) {
  const data = new Float32Array(ROOM * ROOM * many * 4), picture = new THREE.DataTexture(data, ROOM, ROOM * many, THREE.RGBAFormat, THREE.FloatType); picture.needsUpdate = true;
  let used = 0;
  /**
   * `flat(u, v)` is the cloth spread out in meters. `hold(p, held, time)` puts the points that are held where they belong and marks them in `held`, on every step.
   * `ease` makes the threads longer than they lie flat, which gives it its belly. `soft` is how easily it creases, `heavy` how much it hangs, `drag` how much the wind takes it along where it only strokes it.
   */
  function cloth({ flat, hold, ease = 1.03, soft = .15, heavy = 2.2, rounds = 4, still = .985, drag = .06 }) {
    const row = used++, p = new Float32Array(MANY * 3), was = new Float32Array(MANY * 3), held = new Uint8Array(MANY), lines = [], spot = (i, j) => j * SIDE + i, spread = Array.from({ length: MANY }, (_, a) => flat((a % SIDE) / LAST, Math.floor(a / SIDE) / LAST));
    const tie = (a, b, k) => lines.push([a, b, Math.hypot(spread[a][0] - spread[b][0], spread[a][1] - spread[b][1]) * ease, k]);
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
      if (i < LAST) tie(spot(i, j), spot(i + 1, j), 1); if (j < LAST) tie(spot(i, j), spot(i, j + 1), 1);
      if (i < LAST && j < LAST) tie((i + j) % 2 ? spot(i + 1, j) : spot(i, j), (i + j) % 2 ? spot(i, j + 1) : spot(i + 1, j + 1), .4);
      if (i < LAST - 1 && j % 2 === 0) tie(spot(i, j), spot(i + 2, j), soft); if (j < LAST - 1 && i % 2 === 0) tie(spot(i, j), spot(i, j + 2), soft);
    }
    const m = lines.length, from = new Int32Array(m), to = new Int32Array(m), rest = new Float32Array(m), firm = new Float32Array(m), near = new Uint8Array(m), flaw = new Float32Array(SIDE * 3);
    lines.forEach(([a, b, l, k], i) => { from[i] = a * 3; to[i] = b * 3; rest[i] = l; firm[i] = k; near[i] = Math.abs(a - b) < 3 ? 1 : 0; });
    let late = 0;

    function push(t) {
      const { gust, rough } = it, wx = it.wind[0], wy = it.wind[1], wz = it.wind[2], pace = STEP * STEP;
      // The wind is never even: gusts run over the cloth, faster toward the free edge.
      for (let i = 0; i < SIDE; i++) { const x = i * 1.25; flaw[i * 3] = Math.sin(x * .55 - t * 5.1) * .6; flaw[i * 3 + 1] = x * .23 - t * 3.3; flaw[i * 3 + 2] = Math.sin(x * 1.1 - t * 11.7) * .35 * rough; }
      for (let j = 0; j < SIDE; j++) {
        const down = j > 0 ? -SIDE * 3 : 0, up = j < LAST ? SIDE * 3 : 0;
        for (let i = 0, k = j * SIDE; i < SIDE; i++, k++) {
          if (held[k]) continue; const a = k * 3, l = i > 0 ? a - 3 : a, r = i < LAST ? a + 3 : a, d = a + down, u = a + up;
          const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[u] - p[d], by = p[u + 1] - p[d + 1], bz = p[u + 2] - p[d + 2];
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const s = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= s; ny *= s; nz *= s;
          const x = p[a], y = p[a + 1], z = p[a + 2], vx = x - was[a], vy = y - was[a + 1], vz = z - was[a + 2], blow = 1 + gust * (flaw[i * 3] + Math.sin(flaw[i * 3 + 1] + j * .76) * .5 + flaw[i * 3 + 2]);
          const press = ((wx * blow - vx * 60) * nx + (wy * blow - vy * 60) * ny + (wz * blow - vz * 60) * nz) * pace; was[a] = x; was[a + 1] = y; was[a + 2] = z;
          p[a] = x + vx * still + nx * press + (wx - vx * 60) * drag * pace; p[a + 1] = y + vy * still + ny * press + ((wy - vy * 60) * drag - heavy) * pace; p[a + 2] = z + vz * still + nz * press + (wz - vz * 60) * drag * pace;
        }
      }
    }
    function pull() {
      const draw = it.draw;
      for (let i = 0; i < m; i++) {
        const a = from[i], b = to[i], x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d2 = x * x + y * y + z * z, want = near[i] ? rest[i] * draw : rest[i], ha = held[a / 3], hb = held[b / 3]; if (ha && hb) continue;
        // Threads pull, and hardly push.
        const d = Math.sqrt(d2) + 1e-6, off = (d - want) / d * firm[i] * (d < want ? .3 : 1), ka = ha ? 0 : hb ? off : off * .5, kb = hb ? 0 : ha ? off : off * .5;
        p[a] += x * ka; p[a + 1] += y * ka; p[a + 2] += z * ka; p[b] -= x * kb; p[b + 1] -= y * kb; p[b + 2] -= z * kb;
      }
    }
    const it = {
      row, p, held, spot, wind: [0, 0, 0], gust: 0, rough: 1, draw: 1,
      /** Puts every point somewhere at once. `place(u, v)` answers where. */
      start(place) { for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) p.set(place(i / LAST, j / LAST), spot(i, j) * 3); was.set(p); },
      step(seconds, time) {
        late = Math.min(late + seconds, STEP * 3);
        while (late >= STEP * .999) { late -= STEP; push(time - late); hold(p, held, time - late); for (let q = 0; q < rounds; q++) pull(); }
      },
      /** Writes the points into the picture, with one more on every side so that the surface ends where the cloth does. */
      show() {
        const base = row * ROOM * ROOM * 4, at = (i, j) => base + ((j + 1) * ROOM + i + 1) * 4;
        for (let j = 0; j < SIDE; j++) { let a = j * SIDE * 3, b = at(0, j); for (let i = 0; i < SIDE; i++, a += 3, b += 4) { data[b] = p[a]; data[b + 1] = p[a + 1]; data[b + 2] = p[a + 2]; } }
        const past = (o, a, b) => { for (let c = 0; c < 3; c++) data[o + c] = 2 * data[a + c] - data[b + c]; };
        for (let k = 0; k < SIDE; k++) { past(at(-1, k), at(0, k), at(1, k)); past(at(SIDE, k), at(LAST, k), at(LAST - 1, k)); }
        for (let k = -1; k <= SIDE; k++) { past(at(k, -1), at(k, 0), at(k, 1)); past(at(k, SIDE), at(k, LAST), at(k, LAST - 1)); }
        picture.needsUpdate = true;
      },
      at(u, v) { const k = spot(Math.round(u * LAST), Math.round(v * LAST)) * 3; return [p[k], p[k + 1], p[k + 2]]; },
    };
    return it;
  }
  return { cloth, picture };
}
