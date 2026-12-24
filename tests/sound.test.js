import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { launch } from '../tools/browser.mjs';
import { pack } from '../tools/pack.mjs';
import { watchIn } from '../tools/watch.mjs';
import { loopJoins, soundProbe } from './audio.js';

const SIX = ['deep', 'harpoon', 'hit', 'jaw', 'seal', 'surface'];
let browser, room, file, damaged;
before(async () => {
  room = mkdtempSync(join(tmpdir(), 'blood-vessel-sound-'));
  const { page } = await pack();
  file = pathToFileURL(join(room, 'index.html'));
  damaged = pathToFileURL(join(room, 'damaged.html'));
  writeFileSync(file, page);
  writeFileSync(damaged, page.replace(/(<script type="audio\/mpeg" id="sound-deep">)[^<]+/, '$1YmFkLWF1ZGlv'));
  browser = await launch();
});
after(async () => { await browser?.close(); if (room) rmSync(room, { recursive: true, force: true }); });

async function play(t, url = file) {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } }), errors = [];
  t.after(() => page.close());
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(soundProbe);
  await watchIn(page, { style: 'good', seed: 7 });
  await page.goto(url.href);
  await page.waitForFunction(() => watch.ready(), null, { polling: 100 });
  await page.evaluate(() => watch.draw());
  return { page, errors };
}

test('the first gesture starts precisely the six packed sounds and both loops join cleanly', async (t) => {
  const { page, errors } = await play(t);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('script[type="audio/mpeg"]')].map((tag) => tag.id.slice(6)).sort()), SIX);
  assert.equal(await page.evaluate(() => heard.contexts.length), 0);
  await page.keyboard.press('KeyW');
  await page.waitForFunction(() => heard.decoded.length === 6 && heard.started.length === 2, null, { polling: 100 });
  assert.deepEqual(await page.evaluate(() => heard.decoded.map(({ name }) => name).sort()), SIX);
  assert.equal(await page.evaluate(() => heard.contexts[0].context.state), 'running');
  const joins = await page.evaluate(loopJoins);
  assert.ok(joins.length >= 2);
  for (const seam of joins) t.diagnostic(JSON.stringify(seam));
  for (const seam of joins) {
    assert.ok(seam.before > .0003 && seam.after > .0003, `${seam.name} channel ${seam.channel}: silence at the seam`);
    assert.ok(seam.jump <= seam.floor, `${seam.name} channel ${seam.channel}: jump ${seam.jump} exceeds ${seam.floor}`);
  }
  assert.deepEqual(errors, []);
});

test('depth crossfades the real loops, hits play on cue, and M, pause and hiding silence the output', async (t) => {
  const { page, errors } = await play(t);
  await page.keyboard.press('KeyW');
  await page.waitForFunction(() => heard.started.length === 2, null, { polling: 100 });
  const gains = () => page.evaluate(() => Object.fromEntries(heard.started.filter((bit) => bit.loop).map(({ name, gain }) => [name, heard.target(gain)])));
  await page.evaluate(() => watch.draw());
  assert.ok((await gains()).surface > .99 && (await gains()).deep < .01);
  // Through the morning, into the actual dive and on through the first hunt.
  await page.evaluate(() => { watch.until(85, { stopOnBeat: false }); watch.draw(); });
  assert.ok((await gains()).surface < .01 && (await gains()).deep > .99);
  await page.evaluate(() => { watch.until(125, { stopOnBeat: false }); watch.draw(); });
  const cues = await page.evaluate(() => heard.started.filter((bit) => !bit.loop).map(({ name }) => name));
  for (const name of ['seal', 'harpoon', 'hit']) assert.ok(cues.includes(name), `${name} did not play`);
  const quiet = () => page.waitForFunction(() => heard.master().value < .01, null, { polling: 50 });
  const loud = () => page.waitForFunction(() => heard.master().value > .99, null, { polling: 50 });
  await page.keyboard.press('KeyM');
  assert.equal(await page.evaluate(() => heard.target(heard.master())), 0);
  await quiet();
  await page.keyboard.press('KeyM');
  await loud();
  await page.keyboard.press('KeyP');
  await page.waitForFunction(() => heard.contexts[0].context.state === 'suspended', null, { polling: 50 });
  assert.ok(await page.evaluate(() => heard.master().value < .02));
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Resume');
  await page.keyboard.press('Enter');
  await loud();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForFunction(() => heard.contexts[0].context.state === 'suspended', null, { polling: 50 });
  assert.ok(await page.evaluate(() => heard.master().value < .02));
  assert.deepEqual(errors, []);
});

test('a broken sound decodes as silence while the other five still load', async (t) => {
  const { page, errors } = await play(t, damaged);
  await page.keyboard.press('KeyW');
  await page.waitForFunction(() => heard.bad === 1 && heard.decoded.length === 5, null, { polling: 100 });
  assert.deepEqual(await page.evaluate(() => heard.decoded.map(({ name }) => name).sort()), SIX.slice(1));
  assert.deepEqual(await page.evaluate(() => heard.started.map(({ name }) => name)), ['surface']);
  assert.deepEqual(errors, []);
});
