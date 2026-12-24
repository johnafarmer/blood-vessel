import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { LONG, NAMES } from '../web/state.js';
import { begin, wait } from './ocean.js';

const text = readFileSync(new URL('../blood/view.blood', import.meta.url), 'utf8');

/** The fields of a struct in blood/view.blood, the way web/state.js writes them. */
function fields(name) {
  const body = text.match(new RegExp(`pub struct ${name} \\{([\\s\\S]*?)\\n\\}`))[1];
  return [...body.matchAll(/^ {4}pub (\w+): (?:\[(\w+); (\d+)\]|(\w+)) =/gm)].map(([, field, of, many, one]) => {
    const kind = of ?? one, count = Number(many ?? 1);
    return kind === 'f32' ? [field, count] : [field, count, fields(kind)];
  });
}

test('both sides name the same parts, in the same order and size', () => { assert.deepEqual(fields('View'), NAMES); });

test('every part reads what Blood wrote there', async () => {
  const sim = await begin(), { state: s } = sim; wait(sim, 2);
  assert.equal(sim.row.length, LONG);
  assert.ok(Math.abs(s.time - 2) < .001); assert.equal(s.seed, 7); assert.ok(s.hour > 6.6 && s.hour < 7);
  for (const way of [s.sun_dir, s.moon_dir, s.ship_quat, s.eye_quat, s.aim_dir, s.prey[9].quat, s.boats[4].quat]) assert.ok(Math.abs(Math.hypot(...way) - 1) < .001);
  assert.equal(s.boats.length, 5); assert.equal(s.prey[15].kind, 4); assert.equal(s.guns[1].loaded, 1); assert.equal(s.stones[3], -32); assert.equal(s.slits, 1);
  assert.ok(s.loud_surface > .99 && s.loud_deep < .1); for (const n of sim.row) assert.ok(Number.isFinite(n));
});
