// The eye follows the hand: on the built game, through the doors a hand has.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { player } from '../tools/players.mjs';
import { KEYS } from '../web/sim.js';
import { begin, wait } from './ocean.js';

const D = Math.PI / 180, TURN = Math.PI * 2, near = (a) => a - TURN * Math.floor(a / TURN + .5);
const heading = (v) => Math.atan2(v[0], -v[2]), climb = (v) => Math.atan2(v[1], Math.hypot(v[0], v[2])), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const between = (a, b) => 2 * Math.asin(Math.min(Math.hypot(...sub(a, b)) / 2, 1));
/** A place on the ship, in the world. */
function on({ state: { ship_pos: p, ship_quat: [x, y, z, w] } }, v) { const u = [x, y, z], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], t = cross(u, v).map((n) => n * 2), s = cross(u, t); return v.map((n, i) => n + t[i] * w + s[i] + p[i]); }
const tap = (sim, key, seconds = .1) => { sim.key(KEYS[key], 1); wait(sim, seconds); sim.key(KEYS[key], 0); };

/** The four homes of the eye: at the wheel and outside, on the sea and folded in the deep. */
const HOMES = Object.fromEntries([['at the wheel', 0, 0], ['at the wheel, folded', 1, 0], ['outside', 0, 1], ['outside, folded', 1, 1]].map(([name, down, out]) => [name, async () => {
  const sim = await begin(); sim.calm(true); if (down) tap(sim, 'down'); if (out) tap(sim, 'swap'); wait(sim, down ? 16 : 2); return sim;
}]));

for (const [home, open] of Object.entries(HOMES)) {
  test(`${home}: to the right is to starboard, and up is up`, async () => {
    const sim = await open(), still = await open(), { state: s } = sim;
    sim.look(.3, 0); wait(sim, .5); wait(still, .5);
    const right = near(heading(s.aim_dir) - heading(still.state.aim_dir)); assert.ok(right > .2 && right < .4, `${right}`);
    sim.look(0, .1); wait(sim, .5); wait(still, .5);
    const up = climb(s.aim_dir) - climb(still.state.aim_dir); assert.ok(up > .07 && up < .13, `${up}`);
  });

  test(`${home}: ten seconds of steering and trimming leave the look where it was`, async () => {
    const sim = await open(); sim.look(.5, -.2); wait(sim, 1); const was = [...sim.state.look];
    sim.key(KEYS.port, 1); sim.key(KEYS.less, 1); wait(sim, 4); sim.key(KEYS.port, 0); sim.key(KEYS.less, 0); sim.lean(.7, .5); wait(sim, 6);
    for (const i of [0, 1]) assert.ok(Math.abs(sim.state.look[i] - was[i]) < 1e-4, `${was} became ${sim.state.look}`);
  });

  test(`${home}: a slow pan of many small steps lands where the sum says`, async () => {
    const sim = await open(), from = [...sim.state.look], n = 900;
    for (let i = 0; i < n; i++) { sim.look(.0011, -.0003); sim.frame(1 / 60); }
    wait(sim, .5); const [yaw, pitch] = sim.state.look;
    assert.ok(Math.abs(yaw - from[0] - .0011 * n) < .001 && Math.abs(pitch - from[1] + .0003 * n) < .001, `${yaw - from[0]} ${pitch - from[1]}`);
    wait(sim, 8); assert.deepEqual([...sim.state.look].map((v) => +v.toFixed(4)), [yaw, pitch].map((v) => +v.toFixed(4)), 'and stays there');
  });

  test(`${home}: down, across and back makes no step larger than the hand's`, async () => {
    const sim = await open(), still = await open(), { state: s } = sim, STEP = .012; sim.key(KEYS.look, 1);
    let was = null, before = null, most = 0, far = 0;
    const pan = (yaw, pitch, n) => { for (let i = 0; i < n; i++) {
      const rest = [...still.state.aim_dir]; sim.look(yaw, pitch); sim.frame(1 / 60); still.frame(1 / 60);
      // What the ship herself does to the view in that step is not the hand's.
      const at = sub(s.eye_pos, s.ship_pos), own = between(rest, still.state.aim_dir);
      if (was) { most = Math.max(most, between(was, s.aim_dir) - own); far = Math.max(far, Math.hypot(...sub(at, before))); }
      was = [...s.aim_dir]; before = at;
    } };
    pan(0, -STEP, 90); pan(STEP, 0, 170); pan(-STEP, 0, 340); pan(STEP, 0, 170); pan(0, STEP, 160); pan(0, -STEP, 70);
    assert.ok(most < STEP * 1.25, `${most / D} degrees in a step, and the hand made ${STEP / D}`); assert.ok(far < 1.5, `the eye moved ${far} m in a step`);
  });

  test(`${home}: a limit holds, and turning back answers at once`, async () => {
    const sim = await open(), { state: s } = sim;
    for (const way of [-1, 1]) {
      for (let i = 0; i < 400; i++) { sim.look(0, way * .02); sim.frame(1 / 60); }
      const end = s.look[1]; wait(sim, 1); assert.ok(Math.abs(s.look[1] - end) < .02, 'nothing springs back');
      const held = s.look[1]; sim.look(0, way * -.05); wait(sim, .2); assert.ok((held - s.look[1]) * way > .035, `${held} to ${s.look[1]}`);
    }
  });
}

test('outside, a fast pan to a limit keeps the ship in the picture, also while the finger stays down', async () => {
  for (const [home, way] of [['outside', 1], ['outside, folded', -1]]) {
    const sim = await HOMES[home](), { state: s } = sim; if (way < 0) { sim.key(KEYS.up, 1); wait(sim, 2); sim.key(KEYS.up, 0); wait(sim, 1); }
    sim.key(KEYS.look, 1); sim.look(0, way * 2); wait(sim, 2.5);
    const to = sub(on(sim, [0, way < 0 ? 2 : 9, 0]), s.eye_pos), off = Math.abs(climb(to) - climb(s.aim_dir));
    assert.ok(off < 14 * D, `${home}: she is ${off / D} degrees off the middle, ${s.depth} deep`);
  }
});

test('outside, a flick to a limit keeps the ship in the picture in every frame', async () => {
  for (const aspect of [844 / 390, 16 / 9]) for (const [home, way, middle] of [['outside', 1, 9], ['outside', -1, 9], ['outside, folded', -1, 2], ['outside, folded', 1, 2]]) {
    const sim = await HOMES[home](), { state: s } = sim; sim.aspect(aspect); if (middle < 9) { sim.key(KEYS.up, 1); wait(sim, 1); sim.key(KEYS.up, 0); }
    sim.key(KEYS.look, 1); sim.look(-.44, way * 1.31);
    for (let i = 0; i < 120; i++) {
      wait(sim, 1 / 60); const off = Math.abs(climb(sub(on(sim, [0, middle, 0]), s.eye_pos)) - climb(s.aim_dir));
      assert.ok(off < s.eye_fov / 2 * .9, `${home}, ${aspect.toFixed(2)} wide, frame ${i}: she is ${(off / D).toFixed(1)} degrees off the middle, and the picture ends at ${(s.eye_fov / 2 / D).toFixed(1)}`);
    }
  }
});

test('at the wheel the look goes 110 degrees to each side, 57 down and 66 up, whichever way it looks', async () => {
  for (const home of ['at the wheel', 'at the wheel, folded']) {
    const sim = await HOMES[home](), { state: s } = sim, to = (yaw, pitch) => { sim.look(yaw, pitch); wait(sim, .8); return s.look.map((v) => Math.round(v / D) + 0); };
    assert.deepEqual([...to(-9, -9)], [-110, -57]); assert.deepEqual([...to(1.92, 0)], [0, -57]); assert.deepEqual([...to(9, 0)], [110, -57]); assert.deepEqual([...to(0, 9)], [110, 66]);
  }
});

test('folded, what swims low under the bow or alongside comes into the middle of the view', async () => {
  const sim = await HOMES['at the wheel, folded'](), { state: s } = sim;
  for (const place of [[0, -14, -16], [-9, -12, -14], [18, -14, 6], [-20, -16, 8]]) {
    let off = 9; for (let i = 0; i < 120; i++) { const to = sub(on(sim, place), s.eye_pos); sim.look(near(heading(to) - heading(s.aim_dir)) * .2, (climb(to) - climb(s.aim_dir)) * .2); sim.frame(1 / 60); off = between(to.map((v) => v / Math.hypot(...to)), s.aim_dir); }
    assert.ok(off < 1 * D, `${place} is ${off / D} degrees off the middle, looking ${s.look.map((v) => v / D)}`);
  }
});

test('the coast rises and the boats go by, and only the hand turns a view it is on', { timeout: 600_000 }, async (t) => {
  const sim = await begin(), { state: s } = sim, hand = player(sim, 'good', 7);
  while (s.beat < 7 && s.time < 1300) { hand.move(1 / 30); sim.frame(1 / 30); }
  assert.equal(s.beat, 7);
  // Everything Blood knows, to come back to this second.
  const all = new Uint8Array(sim.row.buffer), kept = all.slice();
  for (const outside of [false, true]) {
    all.set(kept); sim.calm(true); if (outside) { tap(sim, 'swap'); wait(sim, 1.2); }
    sim.key(KEYS.look, 1); sim.look(-.8, .12); wait(sim, 1); const was = [...s.look]; let most = 0;
    while (s.beat < 9 && s.time < 1500) { sim.key(KEYS.starboard, s.time % 9 < 3 ? 1 : 0); sim.frame(1 / 60); if (s.beat < 9) most = Math.max(most, Math.abs(near(s.look[0] - was[0])), Math.abs(s.look[1] - was[1])); }
    t.diagnostic(`${outside ? 'outside' : 'at the wheel'}: ${(most / D).toFixed(3)} degrees by itself until ${s.time.toFixed(0)} s`);
    assert.equal(s.beat, 9); assert.ok(most < .1 * D, `${most / D} degrees`);
  }
  // A hand that lets go keeps its view for two and a half seconds, and then the coast draws it.
  all.set(kept); sim.look(-1.2, 0); wait(sim, .5); const was = s.look[0]; wait(sim, 1.8); assert.ok(Math.abs(s.look[0] - was) < 1e-3); wait(sim, 6); assert.ok(Math.abs(s.look[0] - was) > .5);
});

test('half a stick is half the wheel, keys and stick are never more than all of it, and a pause lets go', async () => {
  const [half, whole, both] = [await begin(), await begin(), await begin()];
  half.lean(.5, 0); whole.key(KEYS.starboard, 1); both.key(KEYS.starboard, 1); both.lean(.8, 0);
  for (const sim of [half, whole, both]) wait(sim, 2);
  assert.ok(Math.abs(half.state.rudder - .5) < .01 && Math.abs(whole.state.rudder - 1) < .01); assert.equal(both.state.rudder, whole.state.rudder);
  half.pause(true); half.lean(1, 1); half.pause(false); wait(half, 4); assert.ok(Math.abs(half.state.rudder) < .2);
});

test('a tall screen opens the view, and a wide one stays as it is', async () => {
  const sim = await begin(), across = (w, h) => { sim.aspect(w / h); sim.frame(1 / 60); const high = Math.tan(sim.state.eye_fov / 2); return [high, high * w / h].map((v) => Math.round(2 * Math.atan(v) / D)); };
  assert.deepEqual(across(1600, 900), [49, 78]); assert.deepEqual(across(1024, 768), [63, 78]);
  assert.deepEqual(across(768, 1024), [80, 65]); assert.deepEqual(across(390, 844), [90, 49]);
});
