// Long runs. Use node --test tests/act.test.mjs tests/ending.test.mjs tests/rise.test.mjs.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { availableParallelism } from 'node:os';
import { test } from 'node:test';
import { Worker } from 'node:worker_threads';
import { PerspectiveCamera, Vector3 } from 'three';
import { BEATS } from '../tools/play.mjs';
import { player, STYLES } from '../tools/players.mjs';
import { KEYS } from '../web/sim.js';
import { begin } from './ocean.js';

const pace = [.022, .025, .030, .050, .028, .048, .012, .002, .001, .001];
const strait = [80, -2600];
const hooks = [[-420, 0, -2650], [-122, 322, -2650], [430, 0, -2560], [388, 116, -2560]];
const wrap = (radians) => Math.atan2(Math.sin(radians), Math.cos(radians));

const jobs = Number(process.env.OCEAN_TEST_JOBS ?? Math.min(8, availableParallelism()));
test('every play style on seeds 7, 8 and 9', { concurrency: jobs, timeout: 1_200_000 }, async (t) => {
  const rescues = [];
  await Promise.all(Object.keys(STYLES).flatMap((style) => [7, 8, 9].map((seed) =>
    t.test(`${style} seed ${seed}`, async (sub) => {
      const worker = new Worker(new URL('../tools/play.mjs', import.meta.url), { workerData: { play: true }, execArgv: [] });
      try {
        worker.postMessage({ style, seed });
        const [r] = await once(worker, 'message', { signal: sub.signal });
        sub.diagnostic(JSON.stringify(r));
        if (r.ended && (style === 'good' || style === 'eager')) rescues.push(r.saved);
        // This style is meant to see the rise below the surface.
        const faults = style === 'under' ? r.wrong.filter((why) => !/^the rise was seen for .* from the surface$/.test(why)) : r.wrong;
        assert.deepEqual(faults, []);
      } finally {
        await worker.terminate();
      }
    }))));
  assert.equal(Math.max(...rescues), 5, 'the strongest sailing and shots should be able to save all five');
});

function frameHooks(s) {
  const camera = new PerspectiveCamera(s.eye_fov * 180 / Math.PI, 16 / 9, .12, 14000);
  camera.position.fromArray(s.eye_pos);
  camera.quaternion.fromArray(s.eye_quat);
  camera.updateMatrixWorld();
  return hooks.map((point) => {
    const p = new Vector3(...point), ahead = p.clone().applyMatrix4(camera.matrixWorldInverse).z < 0;
    return { ahead, ndc: p.project(camera).toArray().map((v) => Number(v.toFixed(3))) };
  });
}

async function trace(style, seed, { outside = false, sailAway = false, reverse = false, replay = false } = {}) {
  const sim = await begin(seed), s = sim.state, marks = [], faults = new Map();
  const second = replay ? await begin(seed) : null;
  const hand = { state: s };
  for (const method of ['key', 'look', 'click', 'frame']) hand[method] = (...args) => {
    sim[method](...args);
    second?.[method](...args);
  };
  const hands = player(hand, style, seed);
  const seen = { sunset: 0, moon: 0, dawn: 0, morning: 0, rescueUnder: 0, boatOnLine: 0, briefing: [], frames: [] };
  const sample = () => ({ beat: BEATS[s.beat], time: +s.time.toFixed(2), hour: +s.hour.toFixed(2), depth: +s.depth.toFixed(2),
    pos: Array.from(s.ship_pos, (n) => +n.toFixed(1)), heading: +s.heading.toFixed(3) });
  const fail = (why, extra = {}) => { if (!faults.has(why)) faults.set(why, { ...sample(), ...extra }); };
  const dt = 1 / 30;
  let oldBeat = -1, oldHour = s.hour, oldTime = s.time, oldSay = 0, oldHits = 0, duskHits = 0, highestRate = 0;
  let big, rise, rescue, closing, ended, final, maxAway = -Infinity, minAway = Infinity;
  while (s.time < 1400) {
    const beat = s.beat;
    if (sailAway && beat >= 7 && beat < 9) {
      const heading = Math.atan2(s.ship_pos[0] - s.void_pos[0], s.void_pos[2] - s.ship_pos[2]);
      const turn = wrap(heading - s.heading);
      hand.key(KEYS.port, turn < -.08);
      hand.key(KEYS.starboard, turn > .08);
      hand.key(KEYS.less, 0);
      hand.key(KEYS.more, 1);
    } else if (reverse && beat === 5) {
      const turn = wrap(-Math.PI / 2 - s.heading);
      hand.key(KEYS.port, turn < -.13); hand.key(KEYS.starboard, turn > .13); hand.key(KEYS.more, 1);
    } else hands.move(dt);
    if (outside && beat === 6 && oldBeat === 5) { hand.key(KEYS.swap, 1); hand.key(KEYS.swap, 0); }
    // Record the dusk prey immediately before the transition, to distinguish a continuous swim from a respawn.
    if (beat === 3 && s.prey[3].kind === 3) big = { x: s.prey[3].pos[0], z: s.prey[3].pos[2], health: s.prey[3].hurt, dying: s.prey[3].dying };
    hand.frame(dt);
    const elapsed = s.time - oldTime, delta = s.hour - oldHour + (oldHour > 20 && s.hour < 4 ? 24 : 0);
    const rate = delta / (elapsed * Math.max(pace[beat], pace[s.beat]));
    highestRate = Math.max(highestRate, rate);
    if (delta < 0) fail('clock ran backward', { from: oldHour });
    if (rate > 4.06) fail('clock exceeded four times its beat pace', { rate });
    oldHour = s.hour;
    oldTime = s.time;
    if (s.say === 8 && oldSay !== 8) seen.briefing.push(sample());
    oldSay = s.say;
    if (s.beat === 3) duskHits += s.cue_hit - oldHits;
    oldHits = s.cue_hit;
    if (s.beat === 3 && s.depth < 1 && s.hour >= 17 && s.hour <= 19.4) seen.sunset += elapsed;
    if (s.beat === 4 && s.depth < 1 && s.night > .75 && s.moon_dir[1] > 0) seen.moon += elapsed;
    if (s.beat === 6 && s.hour >= 5.3 && s.hour <= 6.15) seen.dawn += elapsed;
    if (s.beat >= 6 && s.hour >= 6.6 && s.hour < 12) seen.morning += elapsed;
    if (s.beat === 8 && s.depth > 9) seen.rescueUnder += elapsed;
    if (s.beat === 7 && s.beat_part > .3 && s.beat_part < .302) seen.frames.push(frameHooks(s));
    if (s.beat === 8) {
      if (s.boats.some((boat) => boat.state === 3)) seen.boatOnLine += elapsed;
      const dx = s.ship_pos[0] - s.void_pos[0], dz = s.ship_pos[2] - s.void_pos[2];
      const away = (s.ship_vel[0] * dx + s.ship_vel[2] * dz) / Math.hypot(dx, dz);
      maxAway = Math.max(maxAway, away);
      minAway = Math.min(minAway, away);
    }
    if (s.beat !== beat || !marks.length) {
      if (second) assert.deepEqual(sim.row, second.row, 'same seed and hands reproduce each beat');
      marks.push(sample());
      if (s.beat === 4 && (!big || s.prey[3].kind !== 3 || Math.hypot(s.prey[3].pos[0] - big.x, s.prey[3].pos[2] - big.z) > 3)) {
        fail('the big skate was replaced or missing as dusk turned to night', { before: big, after: [...s.prey[3].pos] });
      }
      if (s.beat === 7) rise = { ...sample(), distance: Math.hypot(s.ship_pos[0] - strait[0], s.ship_pos[2] - strait[1]), frame: frameHooks(s), eye: s.eye_mode };
      if (s.beat === 8) rescue = sample();
      if (s.beat === 9) closing = sample();
    }
    if (s.beat === 9 && s.beat_part === 1) {
      ended ??= sample();
      if (s.time >= ended.time + 5) {
        if (second) assert.deepEqual(sim.row, second.row, 'same seed and hands reproduce the ending');
        final = { ...sample(), fold: s.fold, slits: s.slits, eye: s.eye_mode, closing: s.beat_part };
        break;
      }
    }
    // Use the pre-step beat so the entry above is still visible on the next iteration.
    oldBeat = beat;
  }
  return { style, seed, marks, seen, faults: Object.fromEntries(faults), duskHits, highestRate, rise, rescue, closing, ended, final,
    saved: s.boats.filter((b) => b.state === 4).length, lines: s.boats.map((b) => b.state), maxAway, minAway };
}

for (const [style, seed, options] of [
  ['eager', 7, { replay: true }], ['average', 8, {}], ['under', 7, {}], ['wide', 7, { outside: true }],
  ['good', 7, { sailAway: true, reverse: true }],
]) {
  test(`${style} seed ${seed}: clock, rising coast, rescue and inevitable end`, async (t) => {
    const r = await trace(style, seed, options);
    t.diagnostic(JSON.stringify(r));
    assert.deepEqual(r.faults, {});
    assert.deepEqual(r.marks.map((m) => m.beat), BEATS, 'all ten beats in order');
    assert.ok(r.duskHits < 5, 'the eager player must not wear out the big skate before night');
    assert.ok(Math.abs(r.rise.distance - 1100) <= 30, `rise at ${r.rise.distance.toFixed(1)} m`);
    assert.ok(r.rise.hour >= 6.55, `rise started at ${r.rise.hour} h before morning`);
    for (const mark of r.rise.frame) assert.ok(mark.ahead && Math.abs(mark.ndc[0]) <= 1 && Math.abs(mark.ndc[1]) <= 1,
      `neither hook should leave the picture: ${JSON.stringify(r.rise)}`);
    assert.ok(r.seen.dawn > 1 && r.seen.morning > 1, 'dawn and morning actually pass');
    if (style === 'average') assert.ok(r.seen.sunset > 1 && r.seen.moon > 1, 'coming up at dusk gives sunset and moonlit water');
    if (style === 'under') assert.ok(r.rise.depth > 9 && r.seen.briefing.length === 1 && r.seen.briefing[0].beat === 'dusk');
    if (style === 'under' || style === 'wide') assert.ok(r.seen.boatOnLine > 0, 'the rescue can be played from this approach');
    if (options.sailAway) {
      assert.equal(r.saved, 0);
      assert.ok(r.maxAway > 0 && r.minAway < 0, 'a full sail beats the pull until the pull wins');
    }
    assert.ok(r.final?.fold === 1 && r.final.slits === 0 && r.final.eye === 0 && r.final.closing === 1);
  });
}
