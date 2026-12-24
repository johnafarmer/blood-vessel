import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { launch } from '../tools/browser.mjs';
import { pack } from '../tools/pack.mjs';
import { watchIn } from '../tools/watch.mjs';
import { soundProbe } from './audio.js';

async function maxChannel(page) {
  const png = await page.screenshot();
  return page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = new OffscreenCanvas(image.width, image.height), ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let max = 0;
    for (let i = 0; i < pixels.length; i += 4) max = Math.max(max, pixels[i], pixels[i + 1], pixels[i + 2]);
    return max;
  }, png.toString('base64'));
}

test('the packed act sounds the jaw twice, then its picture is black and stays black', async (t) => {
  const room = mkdtempSync(join(tmpdir(), 'blood-vessel-act-'));
  t.after(() => rmSync(room, { recursive: true, force: true }));
  const file = join(room, 'index.html');
  writeFileSync(file, (await pack()).page);
  const browser = await launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, reducedMotion: 'reduce' }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(soundProbe);
  await watchIn(page, { style: 'good', seed: 7 });
  await page.goto(pathToFileURL(file).href);
  await page.waitForFunction(() => watch.ready(), null, { polling: 100 });
  await page.evaluate(() => watch.draw());
  await page.keyboard.press('KeyW');
  await page.waitForFunction(() => heard.decoded.length === 6, null, { polling: 100 });
  const cdp = await page.context().newCDPSession(page);
  const memory = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    return { ...await cdp.send('Runtime.getHeapUsage'), ...await page.evaluate(() => watch.measure()) };
  };
  let s = await page.evaluate(() => watch.read());
  while (s.time < 30) s = await page.evaluate(() => { watch.until(Math.min(watch.read().time + 10, 30)); watch.draw(); return watch.read(); });
  const before = await memory();
  let jaws = [];
  while (!s.done && s.time < 900) {
    s = await page.evaluate(() => {
      const current = watch.read();
      watch.until(current.time + (current.beat >= 6 ? 1 : 8));
      watch.draw();
      return watch.read();
    });
    if (s.beat >= 7) {
      const played = await page.evaluate(() => heard.started.filter(({ name }) => name === 'jaw').map(({ gain }) => gain.value));
      if (jaws.length < played.length) {
        jaws = played;
        t.diagnostic(`jaw ${jaws.length} at ${s.time.toFixed(2)} s in beat ${s.beat}, volume ${jaws.at(-1)}`);
        assert.equal(s.beat, jaws.length === 1 ? 7 : 9);
      }
    }
  }
  assert.ok(s.done, JSON.stringify(s));
  assert.deepEqual(jaws.map((v) => +v.toFixed(2)), [1, .45]);
  assert.equal(await maxChannel(page), 0);
  await page.keyboard.press('KeyV');
  await page.mouse.click(480, 270, { button: 'left' });
  while (s.time < 900) {
    s = await page.evaluate(() => {
      watch.until(Math.min(watch.read().time + 15, 900));
      watch.draw();
      return watch.read();
    });
  }
  assert.equal(await maxChannel(page), 0);
  assert.equal(await page.locator('body').innerText(), '');
  const after = await memory();
  t.diagnostic(JSON.stringify({ before, after, seconds: s.time, rescues: s.saved }));
  assert.equal(after.wasmMiB, before.wasmMiB);
  assert.deepEqual(errors, []);
});
