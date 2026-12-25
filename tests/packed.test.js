import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { launch } from '../tools/browser.mjs';
import { pack } from '../tools/pack.mjs';
import { LONG, state } from '../web/state.js';
import { peek, seen } from './ocean.js';

let browser, room, file, made, host;
before(async () => {
  made = await pack();
  room = mkdtempSync(join(tmpdir(), 'blood-vessel-'));
  file = pathToFileURL(join(room, 'index.html')).href;
  writeFileSync(new URL(file), made.page);
  browser = await launch();
  const around = '<!doctype html><link rel="icon" href="data:,"><iframe src="/game" sandbox="allow-scripts allow-forms allow-popups allow-downloads" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe><button style="position:fixed;right:0;top:0">Outside the game</button>';
  host = createServer((req, res) => res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(req.url === '/game' ? made.page : around));
  await new Promise((done) => host.listen(0, '127.0.0.1', done));
});
after(async () => { await browser?.close(); host?.close(); if (room) rmSync(room, { recursive: true, force: true }); });

function audit() {
  window.audit = { locks: 0, storage: [], firstPicture: null };
  const lock = Element.prototype.requestPointerLock;
  if (lock) Element.prototype.requestPointerLock = function (...args) { window.audit.locks++; return lock.apply(this, args); };
  for (const name of ['localStorage', 'sessionStorage', 'indexedDB', 'caches']) {
    const descriptor = Object.getOwnPropertyDescriptor(window, name);
    if (!descriptor?.get) continue;
    Object.defineProperty(window, name, { ...descriptor, get() { window.audit.storage.push(name); return descriptor.get.call(this); } });
  }
  const cookie = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
  Object.defineProperty(Document.prototype, 'cookie', {
    ...cookie, get() { window.audit.storage.push('read cookie'); return cookie.get.call(this); },
    set(value) { window.audit.storage.push('write cookie'); cookie.set.call(this, value); },
  });
  // The gauge asks for frames while the game opens. The game's own first request comes once its first picture is drawn and the title is put up.
  const schedule = window.requestAnimationFrame;
  window.requestAnimationFrame = (callback) => {
    if (document.documentElement.dataset.mode) window.audit.firstPicture ??= performance.now();
    return schedule.call(window, callback);
  };
}

async function visit(t, { sandbox = false, sail = true, ...options } = {}) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, ...options }), wrong = [], asked = [];
  t.after(() => page.close());
  page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); });
  page.on('pageerror', (e) => wrong.push(e.message));
  page.on('request', (r) => asked.push(r.url()));
  await page.addInitScript(peek);
  await page.addInitScript(audit);
  const home = `http://127.0.0.1:${host.address().port}`;
  await page.goto(sandbox ? home : file);
  const frame = sandbox ? page.frames().find((f) => f.url() === `${home}/game`) : page;
  // The gauge has left too, so what a test sees is the game.
  await frame.waitForFunction(() => window.audit.firstPicture !== null && !document.querySelector('#loading') && window.seen &&
    new Float32Array(window.seen.memory.buffer, window.seen.at, 1)[0] > .5, null, { timeout: 60_000 });
  if (sail) await setSail(frame);
  return { page, frame, wrong, asked, home };
}
/** The title gives way to the morning. */
async function setSail(frame) {
  await frame.getByRole('button', { name: 'Set sail' }).click();
  await until(frame, (s) => s.title === 0 && s.time > .3);
}
const now = async (frame) => state(await seen(frame));
async function until(frame, condition) {
  for (let i = 0; i < 100; i++) {
    const s = await now(frame);
    if (condition(s)) return s;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.fail('The ship did not respond to the input within five seconds.');
}

async function hasPicture(page) {
  const png = await page.locator('#ocean').screenshot();
  return page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
    const pic = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const ctx = new OffscreenCanvas(32, 18).getContext('2d');
    ctx.drawImage(pic, 0, 0, 32, 18);
    pic.close();
    const pixels = ctx.getImageData(0, 0, 32, 18).data;
    return new Set(pixels.filter((_, i) => i % 4 === 0)).size > 8;
  }, png.toString('base64'));
}

test('the single file opens from disk into the title, and Set sail opens the morning at the wheel', async (t) => {
  assert.ok(made.sizes.all - made.sizes.sound < 6_000_000);
  const { page, wrong, asked } = await visit(t, { sail: false });
  assert.equal(await page.title(), 'Blood Vessel');
  assert.ok(await page.getByRole('heading', { name: 'Blood Vessel' }).isVisible());
  assert.doesNotMatch(await page.locator('body').innerText(), /loading|play|start/i);
  assert.equal((await now(page)).title, 1);
  assert.ok(await hasPicture(page));
  t.diagnostic(`initial draw submitted ${Math.round(await page.evaluate(() => audit.firstPicture))} ms after navigation`);
  await setSail(page);
  const a = await now(page);
  assert.ok(a.time < 3 && a.beat === 0 && a.eye_mode === 0 && a.hour < 7, 'no second of the voyage goes by in the dark');
  assert.equal(await page.locator('#menu').isVisible(), false);
  assert.ok(await hasPicture(page));
  await page.keyboard.down('KeyD');
  const b = await until(page, (s) => s.wheel > .5);
  await page.keyboard.up('KeyD');
  assert.equal((await seen(page)).length, LONG);
  assert.ok(b.time > a.time && b.ship_pos[2] < a.ship_pos[2]);
  const pause = page.getByRole('dialog', { name: 'Paused' });
  await page.keyboard.press('KeyP');
  assert.ok(await pause.isVisible());
  const c = await now(page);
  await page.waitForTimeout(250);
  assert.equal((await now(page)).time, c.time);
  await pause.getByRole('button', { name: 'Resume' }).click();
  await until(page, (s) => s.time > c.time);
  await page.waitForFunction(() => getComputedStyle(document.querySelector('#menu')).visibility === 'hidden');
  assert.deepEqual(wrong, []);
  assert.deepEqual(asked, [file]);
  assert.deepEqual(await page.evaluate(() => audit.storage), []);
});

test('the opaque frame sails, drags with no shot, fires short clicks and never asks for the mouse', async (t) => {
  const { page, frame, wrong, asked, home } = await visit(t, { sandbox: true });
  assert.equal(await frame.evaluate(() => window.origin), 'null');
  const a = await now(frame);
  await page.mouse.move(600, 250);
  await page.mouse.down();
  await page.mouse.move(800, 230, { steps: 8 });
  await page.mouse.up();
  const b = await until(frame, (s) => s.look[0] > a.look[0] + .4);
  assert.equal(b.cue_harpoon, 0, 'a drag does not fire');
  await page.mouse.click(480, 270);
  await until(frame, (s) => s.cue_harpoon === 1);
  await page.mouse.click(480, 270);
  await until(frame, (s) => s.cue_harpoon === 2);
  const browserState = await frame.evaluate(() => ({ locks: audit.locks, locked: !!document.pointerLockElement, storage: audit.storage }));
  assert.equal(browserState.locks, 0, 'the page asked for the mouse');
  assert.equal(browserState.locked, false);
  assert.deepEqual(browserState.storage, []);
  await page.keyboard.down('KeyA');
  const c = await until(frame, (s) => s.wheel < -.5);
  // Remove focus using a real click in the top-level page, before the key comes up.
  await page.getByRole('button', { name: 'Outside the game' }).click();
  await until(frame, (s) => s.time > c.time && s.wheel > c.wheel + .2);
  await page.keyboard.up('KeyA');
  assert.equal(await frame.locator('#menu').isVisible(), false);
  assert.deepEqual(asked, [`${home}/`, `${home}/game`]);
  assert.deepEqual(wrong, []);
});

test('V, reduced motion, phone, 4:3 and ultrawide viewports', async (t) => {
  const { page, wrong } = await visit(t, { reducedMotion: 'reduce' });
  const calm = await now(page);
  assert.equal(calm.calm, 1);
  const [x, y, z, w] = calm.eye_quat;
  assert.ok(Math.abs(x * y + z * w) < .0001, 'camera right axis is horizontal');
  await page.keyboard.press('KeyV');
  await until(page, (s) => s.eye_mode > .99);
  await page.keyboard.press('KeyV');
  await until(page, (s) => s.eye_mode < .01);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await until(page, (s) => s.calm === 0);
  for (const [width, height] of [[390, 844], [800, 600], [1440, 450]]) {
    const time = (await now(page)).time;
    await page.setViewportSize({ width, height });
    const a = await until(page, (s) => s.time > time + .05);
    const size = await page.locator('#ocean').evaluate((canvas) => ({
      box: [canvas.clientWidth, canvas.clientHeight], pixels: canvas.width / canvas.height,
    }));
    assert.deepEqual(size.box, [width, height]);
    assert.ok(Math.abs(size.pixels - width / height) < .02);
    // Upright the view opens a little further up and down, as `shaped` in blood/eye.blood has it.
    const ratio = width / height, shape = ratio >= 1.1 ? ratio : 1.1 * (ratio / 1.1) ** .35;
    assert.ok(Math.abs(Math.tan(a.eye_fov / 2) - .81 / shape) < .01);
  }
  assert.deepEqual(wrong, []);
});

test('a hidden tab holds play without showing pause and visible play carries on', async (t) => {
  const { page } = await visit(t);
  // Headless Chromium keeps background tabs visible. Deliver the same visibility state and event.
  const change = (hidden) => page.evaluate((hidden) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await change(true);
  const a = await now(page);
  await page.waitForTimeout(300);
  assert.equal((await now(page)).time, a.time);
  assert.equal(await page.locator('#menu').isVisible(), false);
  await change(false);
  await until(page, (s) => s.time > a.time);
});

test('the picture returns after losing the WebGL context', async (t) => {
  const { page, wrong } = await visit(t);
  await page.evaluate(() => {
    const canvas = document.querySelector('#ocean'), gl = canvas.getContext('webgl2');
    window.lose = gl.getExtension('WEBGL_lose_context');
    canvas.addEventListener('webglcontextlost', () => { window.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { window.restored = true;  });
    lose.loseContext();
  });
  await page.waitForFunction(() => window.lost);
  await page.evaluate(() => lose.restoreContext());
  await page.waitForFunction(() => window.restored, null, { timeout: 12_000 });
  assert.ok(await hasPicture(page), 'the restored canvas shows the game');
  assert.deepEqual(wrong, []);
});
