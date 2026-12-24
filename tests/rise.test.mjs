// Compare the real wheel view with the same frame drawn without the ship.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';

const run = promisify(execFile);
const labels = ['great hook', 'broken hook', 'great tip', 'broken tip'];
test('the sails leave the rising hooks visible from the wheel', { concurrency: 3 }, async (t) => {
  await Promise.all(['good', 'average', 'wide'].map((style) => t.test(`${style} seed 7`, async (t) => {
    const out = await mkdtemp(join(tmpdir(), `blood-rise-${style}-`));
    try {
      await run(process.execPath, [new URL('../tools/watch.mjs', import.meta.url).pathname, '--rise',
        '--style', style, '--seed', '7', '--every', '1', '--size', '1280x720', '--out', out], { timeout: 900_000 });
      const rows = JSON.parse(await readFile(join(out, 'hooks.json'), 'utf8'));
      const rise = rows.filter((row) => row.beat === 'rise');
      const visible = (withShip, withoutShip) => withShip >= Math.max(5, withoutShip * .15);
      for (const row of rows) {
        const picture = labels.map((name, i) => {
          const [withShip, withoutShip] = [row.withShip[i], row.withoutShip[i]];
          const status = withoutShip < 5 ? 'out of view' : visible(withShip, withoutShip) ? 'visible' : 'covered';
          return `${name} ${status} (${withShip}/${withoutShip} pixels)`;
        });
        t.diagnostic(`${row.beat} ${row.time.toFixed(2)} s: ${picture.join(', ')}`);
      }
      assert.ok(rows[0]?.beat === 'passage' && rows.at(-1)?.beat === 'rescue');
      assert.ok(rise.length >= 25, 'at least one sample per second of the rise');
      const onset = rise[0];
      assert.ok(onset.withoutShip.every((value) => value >= 5), 'both hooks and both tips start inside the view');
      // Somebody who turns away no longer looks at it: what counts is the time her bow still points there.
      const facing = rise.slice(0, rise.findIndex((row) => row.off > .4) >>> 0);
      assert.ok(facing.length >= (style === 'good' ? 3 : 14), `faces the strait for ${facing.length} s of the rise`);
      // The gust takes the sails as the coast breaks loose, and they need half a second to give way. After that a wave may put the mast or a torn edge before a hook
      // for a moment, but nothing of hers stays there from one second to the next.
      const hidden = (row, i) => row.withoutShip[i] >= 5 && !visible(row.withShip[i], row.withoutShip[i]), open = facing.filter((row) => row.time > onset.time + .5);
      const covered = open.slice(1).flatMap((row, n) => labels.flatMap((label, i) => (hidden(row, i) && hidden(open[n], i) ? [`${label} at ${row.time} s`] : [])));
      assert.deepEqual(covered, [], 'a hook in the frame was covered by the ship');
    } finally {
      await rm(out, { recursive: true, force: true });
    }
  })));
});
