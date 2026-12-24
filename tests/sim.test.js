import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POSES } from '../web/poses.js';
import { KEYS, SIDE, SIZE } from '../web/sim.js';
import { begin, wait } from './ocean.js';

/** Half a minute of somebody playing. */
function play(sim) {
  wait(sim, 3); sim.key(KEYS.starboard, 1); wait(sim, 2); sim.key(KEYS.starboard, 0); sim.look(.4, .1); sim.click(); wait(sim, 2);
  sim.key(KEYS.down, 1); wait(sim, .2); sim.key(KEYS.down, 0); wait(sim, 12); sim.look(-.8, -.1); sim.click(); sim.key(KEYS.swap, 1); sim.key(KEYS.swap, 0); wait(sim, 9);
}

test('the same seed and the same hands give the same act, and another seed another sea', async () => {
  const [a, b, c] = [await begin(7), await begin(7), await begin(8)]; for (const sim of [a, b, c]) play(sim);
  assert.deepEqual(a.row, b.row); assert.deepEqual(a.places, b.places); assert.notDeepEqual(a.places, c.places);
});

test('it does not matter how the time is cut into frames', async () => {
  const [a, b] = [await begin(), await begin()];
  wait(a, 4); for (let i = 0; i < 60; i++) b.frame(4 / 60);
  assert.deepEqual(a.state.ship_pos, b.state.ship_pos); assert.deepEqual(a.slopes, b.slopes);
});

test('the sea answers with the height that lies in its tiles', async () => {
  const sim = await begin(); wait(sim, 3);
  const half = (h) => { const e = (h >> 10) & 31, m = h & 1023, s = h & 32768 ? -1 : 1; return s * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * m / 1024); };
  const at = (tile, part, x, z) => {
    const u = (x / SIZE[tile] - Math.floor(x / SIZE[tile])) * SIDE, v = (z / SIZE[tile] - Math.floor(z / SIZE[tile])) * SIDE, i = Math.floor(u), j = Math.floor(v);
    const p = (a, b) => half(sim.places[(tile * SIDE * SIDE + (b % SIDE) * SIDE + (a % SIDE)) * 4 + part]), mix = (a, b, t) => a + (b - a) * t;
    return mix(mix(p(i, j), p(i + 1, j), u - i), mix(p(i, j + 1), p(i + 1, j + 1), u - i), v - j);
  };
  // The long waves over the tiles, as gl/sea_shape.glsl adds them: sideways along x, up, sideways along z.
  const long = (x, z) => {
    const r = sim.state.rollers, out = [0, 0, 0];
    for (let i = 0; i < 20; i += 4) { const turn = r[i] * x + r[i + 1] * z - r[i + 3], k = Math.hypot(r[i], r[i + 1]), side = -Math.sin(turn) * r[i + 2] * 1.25 / k; out[0] += r[i] * side; out[1] += Math.cos(turn) * r[i + 2]; out[2] += r[i + 1] * side; }
    return out;
  };
  const all = (part, x, z) => at(0, part, x, z) + at(1, part, x, z) + at(2, part, x, z) + long(x, z)[part];
  let most = 0;
  for (let n = 0; n < 400; n++) {
    // A corner of the mesh that lies at (x, z) when the sea is flat is drawn here, so the sea has to say the same height there.
    const x = n * 5.3 - 900, z = 700 - n * 7.7, [dx, y, dz] = [all(0, x, z), all(1, x, z), all(2, x, z)];
    most = Math.max(most, Math.abs(sim.height(x + dx, z + dz) - y));
  }
  assert.ok(most < .12, `${most} m apart`);
});

test('every pose can be reached and stands', async () => {
  for (const [name, { number }] of Object.entries(POSES)) {
    const sim = await begin(); sim.pose(number); const { beat } = sim.state; wait(sim, 4);
    assert.equal(sim.state.beat, beat, name); for (const n of sim.row) assert.ok(Number.isFinite(n), name);
  }
});
