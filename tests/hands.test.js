// Mouse, keys, fingers and pads on the finished file, from a disk and in the frame it is played in. Fingers come through the browser's own protocol. The pad is a
// made up one behind `navigator.getGamepads`. No real device is touched.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { launch } from '../tools/browser.mjs';
import { pack } from '../tools/pack.mjs';
import { course, factor, follow, natural } from '../web/hands/feel.js';
import { POSES } from '../web/poses.js';
import { KEYS } from '../web/sim.js';
import { LONG, state } from '../web/state.js';

let browser, room, file, host, home;
before(async () => {
  const made = await pack();
  room = mkdtempSync(join(tmpdir(), 'blood-vessel-hands-'));
  file = pathToFileURL(join(room, 'index.html')).href;
  writeFileSync(new URL(file), made.page);
  browser = await launch();
  const around = '<!doctype html><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width"><iframe src="/game" sandbox="allow-scripts allow-forms allow-popups allow-downloads" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>';
  host = createServer((req, res) => res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(req.url === '/game' ? made.page : around));
  await new Promise((done) => host.listen(0, '127.0.0.1', done));
  home = `http://127.0.0.1:${host.address().port}`;
});
after(async () => { await browser?.close(); host?.close(); if (room) rmSync(room, { recursive: true, force: true }); });

/** Runs before the game: keeps hold of Blood, writes down what the hands tell it, counts asks for the mouse, and lends a pad that a test can hold. */
function spy() {
  const real = WebAssembly.instantiate, told = { look: [], click: 0, key: [], lean: [0, 0] };
  WebAssembly.instantiate = async (...a) => {
    const { module, instance } = await real.apply(WebAssembly, a), e = instance.exports;
    const exports = {
      ...e, blood_alloc(size, align) { const at = e.blood_alloc(size, align) >>> 0; window.blood = { e, at, told }; return at; },
      ocean_look(at, n, x, y) { told.look.push([x, y]); return e.ocean_look(at, n, x, y); },
      ocean_click(at, n) { told.click++; return e.ocean_click(at, n); },
      ocean_key(at, n, key, down) { told.key[key] = down; return e.ocean_key(at, n, key, down); },
    };
    exports.ocean_lean = (at, n, x, y) => { told.lean = [x, y]; return e.ocean_lean?.(at, n, x, y); };
    return { module, instance: { exports } };
  };
  window.locks = 0;
  Element.prototype.requestPointerLock = function () { window.locks++; };
  // axes and the numbers of the buttons that are down. A row of them is several pads, null is none, 'throws' a browser that forbids it.
  window.pad = null; window.asked = 0;
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value() {
    window.asked++;
    if (window.pad === 'throws') throw new DOMException('Not allowed', 'SecurityError');
    if (!window.pad) return [null, null, null, null];
    const all = [null, null, null, null];
    for (const { axes = [0, 0, 0, 0], down = [], index = 0, id = 'Made up pad' } of [window.pad].flat()) all[index] = { index, id, connected: true, mapping: 'standard', axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), touched: false, value: down.includes(i) ? 1 : 0 })) };
    return all;
  } });
}

async function visit(t, { sandbox = false, sail = true, ...options } = {}) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, ...options }), wrong = [];
  t.after(() => page.close());
  page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); });
  page.on('pageerror', (e) => wrong.push(e.message));
  await page.addInitScript(spy);
  await page.goto(sandbox ? home : file);
  const frame = sandbox ? page.frames().find((f) => f.url() === `${home}/game`) : page.mainFrame();
  await frame.waitForFunction(() => window.blood && document.querySelector('#glass'), null, { timeout: 60_000 });
  const it = { page, frame, wrong, now: () => now(frame), told: () => frame.evaluate(() => window.blood.told), forget: () => frame.evaluate(() => { blood.told.look.length = 0; blood.told.click = 0; }) };
  it.pose = (name) => frame.evaluate((n) => blood.e.ocean_pose(blood.at, 1, n), POSES[name].number);
  it.pad = (pad) => frame.evaluate((p) => { window.pad = p; }, pad);
  /** Waits until the game has read the hands twice at least, however long a frame takes here. */
  it.beat = () => frame.evaluate(() => new Promise((done) => { let left = 4; const next = () => (left-- ? requestAnimationFrame(next) : done()); next(); }));
  /** Presses buttons of the pad for a moment. */
  it.tap = async (...down) => { await it.pad({ down }); await it.beat(); await it.pad({}); await it.beat(); };
it.menu = () => frame.evaluate(() => document.querySelector('#menu').classList.contains('open'));
  if (sail) await setSail(it, options.hasTouch);
  return it;
}
async function setSail({ page, frame }, touch) {
  const start = frame.getByRole('button', { name: 'Set sail' });
  await start.waitFor(); if (touch) await start.tap(); else await start.click();
  await until(frame, (s) => s.time > .5 && s.time < 60);
  await frame.waitForFunction(() => document.activeElement?.id === 'ocean');
  await page.waitForTimeout(100);
}
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const now = async (frame) => state(Float32Array.from(await frame.evaluate((long) => [...new Float32Array(blood.e.memory.buffer, blood.at, long)], LONG)));
async function until(frame, condition) {
  for (let i = 0; i < 160; i++) { const s = await now(frame); if (condition(s)) return s; await wait(50); }
  assert.fail(`This did not come in eight seconds: ${condition}`);
}
const sum = (rows, i) => rows.reduce((n, r) => n + r[i], 0);
const near = (a, b, far, what) => assert.ok(Math.abs(a - b) <= far, `${what}: ${a} is not ${b}`);

async function drag(page, from, by, steps = 8) {
  await page.mouse.move(...from); await page.mouse.down();
  await page.mouse.move(from[0] + by[0], from[1] + by[1], { steps }); await page.mouse.up();
}

/** Fingers by name, through the browser's own protocol. */
async function fingers(page) {
  const cdp = await page.context().newCDPSession(page), on = new Map();
  const send = (type, some = on) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...some].map(([id, [x, y]]) => ({ id, x, y })) });
  return {
    cdp,
    async down(id, x, y) { on.set(id, [x, y]); await send('touchStart'); },
    async move(id, x, y) { const from = on.get(id); for (let i = 1; i <= 6; i++) { on.set(id, [from[0] + (x - from[0]) * i / 6, from[1] + (y - from[1]) * i / 6]); await send('touchMove'); } },
    // An end names the fingers that are lifted, or none for all of them.
    async up(id) { const at = on.get(id); on.delete(id); await send('touchEnd', [[id, at]]); },
    async lift() { on.clear(); await send('touchEnd'); },
    async cancel() { on.clear(); await send('touchCancel'); },
  };
}
const middle = async (frame, name) => { const b = await frame.locator(`#glass [data-does=${name}]`).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 };

test('how it feels: speed for every picture, a drag from rest, a helm that leans toward steering', () => {
  for (const [w, h] of [[1920, 1080], [1280, 800], [844, 390], [390, 844], [768, 1024], [2560, 1080]]) {
    const turn = natural(w, h) * w / 2 / Math.PI * 180;
    assert.ok(turn > 70 && turn < 125, `half of ${w}x${h} turns ${turn} degrees`);
  }
  near(factor(.5), 1, 1e-9, 'natural'); near(factor(0), .4, 1e-9, 'slowest'); near(factor(1), 2.5, 1e-9, 'quickest');
  const at = (x, y, t) => ({ clientX: x, clientY: y, timeStamp: t }), one = follow(at(0, 0, 0), 4);
  assert.equal(one.move(at(3, 0, 5)), null); assert.ok(one.click(at(3, 0, 90)));
  near(one.move(at(4.5, 0, 9))[0], .5, 1e-9, 'the first step of a drag');
  assert.deepEqual(one.move(at(6.5, -1, 12)), [2, -1]);
  one.move(at(9, 0, 15)); one.move(at(0, 0, 18)); assert.equal(one.click(at(0, 0, 20)), false, 'back where it began it is still a drag');
  assert.equal(follow(at(0, 0, 0), 10).tap(at(0, 0, 90)), true); assert.equal(follow(at(0, 0, 0), 10).tap(at(0, 0, 900)), false, 'a long touch is no tap');
  assert.deepEqual(course(0, 0, [.12, .26]).map(Math.abs), [0, 0]);
  assert.deepEqual(course(1, 0, [.12, .26]), [1, 0]); assert.deepEqual(course(0, -1, [.12, .26]), [0, -1]);
  for (const slant of [.3, .45, .55]) assert.equal(course(1, slant, [.12, .26])[1], 0, 'a turn does not trim');
  assert.ok(course(.4, .92, [.12, .26])[1] > .5, 'a clear up trims');
});

for (const sandbox of [false, true]) test(`${sandbox ? 'in the frame' : 'from disk'}: the first drag looks where it goes, everywhere, and a click fires once`, async (t) => {
  const it = await visit(t, { sandbox }), { page, frame } = it;
  if (sandbox) assert.equal(await frame.evaluate(() => origin), 'null');
  for (const [name, pose] of [['at the wheel', null], ['outside', 'surface'], ['folded, below', 'helm'], ['outside, below', 'dive']]) {
    if (pose) await it.pose(pose);
    await it.beat(); await it.forget();
    const a = await it.now();
    await drag(page, [400, 300], [160, -70]);
    const b = await until(frame, (s) => s.look[0] > a.look[0] + .25 && s.look[1] > a.look[1] + .08), { look, click } = await it.told();
    assert.equal(click, 0, `${name}: a drag does not fire`);
    near(sum(look, 0), Math.PI / 960 * 160, .03, `${name}: how far it turns`);
    assert.ok(look.every(([x, y]) => x >= 0 && y >= 0), `${name}: never the other way`);
    assert.equal(b.cue_harpoon, a.cue_harpoon);
  }
  await it.pose('wheel'); await it.beat(); await it.forget();
  const a = await it.now();
  await page.mouse.move(480, 200); await page.mouse.down(); await page.mouse.move(482, 201); await page.mouse.up();
  await until(frame, (s) => s.cue_harpoon === a.cue_harpoon + 1);
  let told = await it.told();
  assert.equal(told.click, 1); assert.deepEqual(told.look, [], 'the shake of a click does not move the aim');
  await drag(page, [480, 200], [10, 0], 1);
  told = await it.told();
  assert.equal(told.click, 1, 'a short, quick drag does not fire'); assert.ok(sum(told.look, 0) > 0);
  assert.equal(await frame.evaluate(() => locks), 0);
  // The first click brought the keys into the frame.
  await page.keyboard.down('KeyD'); await until(frame, (s) => s.wheel > .5); await page.keyboard.up('KeyD');
  assert.deepEqual(it.wrong, []);
});

test('a mouse that leaves, a second button and a lost window: nothing sticks', async (t) => {
  const it = await visit(t), { page, frame } = it;
  await it.forget();
  await page.mouse.move(700, 300); await page.mouse.down();
  assert.equal((await it.told()).key[KEYS.look], 1);
  await page.mouse.move(1300, 300, { steps: 6 });
  near(sum((await it.told()).look, 0), Math.PI / 960 * 596, .02, 'the drag goes on outside the window');
  await page.mouse.down({ button: 'right' }); await page.mouse.up({ button: 'right' });
  assert.equal((await it.told()).key[KEYS.look], 1, 'the right button does not end it');
  await page.mouse.up();
  assert.equal((await it.told()).key[KEYS.look], 0);
  await page.mouse.move(400, 300); await it.forget();
  await page.mouse.click(400, 300, { button: 'right' }); await page.mouse.click(400, 300, { button: 'middle' });
  assert.equal((await it.told()).click, 0);
  // Held keys and a drag, and the window goes away.
  await page.keyboard.down('KeyW'); await page.keyboard.down('ArrowLeft'); await page.mouse.down(); await page.mouse.move(450, 300, { steps: 3 });
  await frame.evaluate(() => dispatchEvent(new Event('blur')));
  let told = await it.told();
  assert.ok(!told.key.some(Boolean), `held after a blur: ${told.key}`);
  await it.forget();
  await page.mouse.move(600, 300, { steps: 3 }); await page.mouse.up();
  told = await it.told();
  assert.deepEqual([told.look.length, told.click], [0, 0], 'what was held is over');
  await page.keyboard.up('KeyW'); await page.keyboard.up('ArrowLeft');
  // Two keys for one thing: the last one up ends it.
  await page.keyboard.down('KeyA'); await page.keyboard.down('ArrowLeft'); await page.keyboard.up('KeyA');
  assert.equal((await it.told()).key[KEYS.port], 1);
  await page.keyboard.up('ArrowLeft'); assert.equal((await it.told()).key[KEYS.port], 0);
  // A hidden page.
  await page.keyboard.down('KeyC');
  await frame.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
  assert.equal((await it.told()).key[KEYS.down], 0);
  assert.deepEqual(it.wrong, []);
});

test('three fingers steer, look and fire at once, and each lets go of its own', async (t) => {
  const it = await visit(t, PHONE), { page, frame } = it, hand = await fingers(page);
  await page.touchscreen.tap(420, 120); await it.beat();
  assert.ok(await frame.locator('#glass').isVisible(), 'the first touch brings the controls');
  assert.equal(await frame.locator('#glass [data-does=up]').isVisible(), false, 'no way up while she is up');
  await it.forget();
  const [hx, hy] = await middle(frame, 'helm'), [fx, fy] = await middle(frame, 'fire'), a = await it.now();
  // The thumb lands off the middle, and nothing jumps.
  await hand.down(1, hx - 22, hy + 14); await it.beat();
  assert.deepEqual((await it.told()).lean.map(Math.abs), [0, 0]);
  await hand.move(1, hx + 2, hy + 14); await it.beat();
  const half = (await it.told()).lean;
  assert.ok(half[0] > .2 && half[0] < .8, `analog: ${half}`); assert.equal(Math.abs(half[1]), 0);
  // It slides far outside the ring, and keeps the helm.
  await hand.move(1, hx + 140, hy + 20); await it.beat();
  near((await it.told()).lean[0], 1, .02, 'all the way');
  await hand.down(2, 500, 200); await hand.move(2, 560, 170);
  let told = await it.told();
  assert.equal(told.key[KEYS.look], 1); assert.ok(sum(told.look, 0) > .1 && sum(told.look, 1) > .05);
  await hand.down(3, fx, fy);
  told = await it.told();
  assert.equal(told.click, 1, 'the harpoon goes at touch down');
  await it.forget(); await hand.move(3, fx - 60, fy);
  assert.ok(sum((await it.told()).look, 0) < -.1, 'and the same finger turns the view');
  await until(frame, (s) => s.wheel > .5 && s.cue_harpoon > a.cue_harpoon);
  await hand.up(2); await it.beat();
  told = await it.told();
  assert.equal(told.key[KEYS.look], 1, 'the third finger still looks'); near(told.lean[0], 1, .02, 'the first still steers');
  await hand.up(3); await it.beat();
  told = await it.told();
  assert.equal(told.key[KEYS.look], 0); near(told.lean[0], 1, .02, 'the first still steers');
  assert.equal(told.click, 0, 'lifting fires nothing');
  await hand.cancel(); await it.beat();
  assert.deepEqual((await it.told()).lean.map(Math.abs), [0, 0], 'a cancel lets go');
  // Up and down is the sail.
  await hand.down(1, hx, hy); await hand.move(1, hx + 4, hy - 60); await it.beat();
  told = await it.told();
  assert.ok(told.lean[1] > .9 && Math.abs(told.lean[0]) < .1, `trim: ${told.lean}`);
  await hand.lift(); await it.beat();
  assert.deepEqual((await it.told()).lean.map(Math.abs), [0, 0]);
  // A short tap on open space fires once, with none of the mouse's echoes.
  await it.forget(); await page.touchscreen.tap(420, 150); await wait(400);
  told = await it.told();
  assert.deepEqual([told.click, told.look.length], [1, 0]);
  assert.ok(await frame.locator('#glass').isVisible());
  assert.deepEqual(it.wrong, []);
});

test('down and up are held, the way up is there below, and pause, rotation and another hand let go', async (t) => {
  const it = await visit(t, { ...PHONE, sandbox: true }), { page, frame } = it, hand = await fingers(page), glass = frame.locator('#glass');
  await page.touchscreen.tap(420, 120); await it.beat();
  await hand.down(1, ...await middle(frame, 'down'));
  assert.equal((await it.told()).key[KEYS.down], 1);
  await until(frame, (s) => s.fold > .05); await frame.locator('#glass [data-does=up]').waitFor();
  await hand.lift(); assert.equal((await it.told()).key[KEYS.down], 0);
  await it.pose('helm'); await it.beat();
  await hand.down(1, ...await middle(frame, 'up')); assert.equal((await it.told()).key[KEYS.up], 1);
  // The device turns over in the middle of a hold.
  const [hx, hy] = await middle(frame, 'helm');
  await hand.down(2, hx, hy); await hand.move(2, hx + 60, hy); await it.beat();
  assert.ok((await it.told()).lean[0] > .9);
  await page.setViewportSize({ width: 390, height: 844 }); await wait(300);
  let told = await it.told();
  assert.deepEqual([told.key[KEYS.up], ...told.lean.map(Math.abs)], [0, 0, 0]);
  await hand.lift();
  await page.setViewportSize({ width: 844, height: 390 }); await wait(300);
  // Out and back with the eye.
  const mode = (await it.now()).eye_mode;
  await page.touchscreen.tap(...await middle(frame, 'view')); await until(frame, (s) => Math.abs(s.eye_mode - mode) > .9);
  // A finger that slides off a small button did not press it.
  const [px, py] = await middle(frame, 'pause');
  await hand.down(1, px, py); await hand.move(1, px - 120, py + 90); await hand.lift(); await it.beat();
  assert.equal(await it.menu(), false);
  // Pause in the middle of a turn.
  await hand.down(1, hx, hy); await hand.move(1, hx - 60, hy); await it.beat();
  await hand.down(2, px, py); await hand.up(2);
  await frame.waitForFunction(() => document.querySelector('#glass').hidden);
  assert.ok(await it.menu());
  told = await it.told();
  assert.deepEqual([...told.lean.map(Math.abs), ...told.key.filter(Boolean)], [0, 0]);
  await hand.lift();
  await frame.getByRole('button', { name: 'Resume' }).tap(); await glass.waitFor();
  await wait(400); assert.equal((await it.told()).lean[0], 0);
  // The mouse, a key and a finger again.
  await page.keyboard.press('KeyV'); await glass.waitFor({ state: 'hidden' });
  await page.touchscreen.tap(420, 150); await glass.waitFor();
  await page.mouse.click(420, 150); await glass.waitFor({ state: 'hidden' });
  // A click without a finger, as a screen reader makes it.
  await page.touchscreen.tap(420, 150); await glass.waitFor(); await it.forget();
  await frame.evaluate(() => document.querySelector('#glass [data-does=fire]').click());
  assert.equal((await it.told()).click, 1);
  assert.deepEqual(it.wrong, []);
});

test('the controls have room on every screen, and go with the last light', async (t) => {
  const it = await visit(t, PHONE), { page, frame } = it;
  await it.pose('helm');
  await page.touchscreen.tap(420, 120);
  const names = { helm: 'Helm, steer and sail', fire: 'Fire harpoon', down: 'Dive deeper', up: 'Rise higher', view: 'Change view', pause: 'Pause voyage' };
  for (const [width, height] of [[1024, 768], [768, 1024], [844, 390], [667, 375], [390, 844], [360, 640]]) {
    await page.setViewportSize({ width, height }); await wait(250);
    const all = [];
    for (const [does, name] of Object.entries(names)) {
      const it = frame.getByRole('button', { name, exact: true }), b = await it.boundingBox();
      assert.equal(await it.getAttribute('data-does'), does);
      assert.ok(b.width >= 44 && b.height >= 44 && b.x >= 8 && b.y >= 8 && b.x + b.width <= width - 8 && b.y + b.height <= height - 8, `${does} at ${width}x${height}: ${JSON.stringify(b)}`);
      const drawing = await it.locator('svg').evaluate((e) => { const r = e.querySelector('path').getBoundingClientRect(); return Math.max(r.width, r.height); });
      assert.ok(drawing > b.width * (does === 'helm' ? .75 : .28), `the drawing of ${does} is ${drawing} in ${b.width}`);
      all.push({ does, x: b.x + b.width / 2, y: b.y + b.height / 2, r: b.width / 2 });
    }
    for (const a of all) for (const b of all) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r + 8, `${a.does} and ${b.does} at ${width}x${height}`);
    const helm = all.find((c) => c.does === 'helm').r * 2, fire = all.find((c) => c.does === 'fire').r * 2;
    assert.ok(helm >= 119 && helm <= 151 && fire >= 71 && fire <= 85);
  }
  await it.pose('closing');
  await until(frame, (s) => s.beat_part > .72);
  const pale = Number(await frame.locator('#glass').evaluate((e) => getComputedStyle(e).opacity));
  assert.ok(pale > 0 && pale < .6, `${pale}`);
  await until(frame, (s) => s.beat_part >= 1).catch(() => {}); await until(frame, (s) => s.beat_part >= 1);
  assert.equal(await frame.locator('#glass').isVisible(), false);
  assert.equal(await it.menu(), false);
  await page.touchscreen.tap(200, 300);
  await frame.getByRole('dialog', { name: 'Paused' }).waitFor();
  assert.deepEqual(it.wrong, []);
});

test('a pad sails, looks, dives and fires, and what it held is gone when it is gone', async (t) => {
  const it = await visit(t), { frame } = it;
  await it.pad({}); await it.beat();
  const quiet = (axes) => ({ axes }), told = async () => { await it.beat(); return it.told(); };
  await it.pad(quiet([.1, -.1, .08, .08])); await it.forget();
  let now_ = await told();
  assert.deepEqual([...now_.lean.map(Math.abs), now_.look.length], [0, 0, 0], 'a stick that trembles does nothing');
  await it.pad(quiet([.5, 0, 0, 0])); const some = (await told()).lean[0];
  await it.pad(quiet([1, .1, 0, 0])); now_ = await told();
  assert.ok(some > .15 && some < .6 && now_.lean[0] > .97 && now_.lean[1] === 0, `analog: ${some}, ${now_.lean}`);
  await it.pad(quiet([0, -1, 0, 0])); assert.ok((await told()).lean[1] > .97, 'up is more sail');
  await it.pad({ down: [14] }); assert.equal((await told()).lean[0], -1);
  await it.pad({ down: [13] }); assert.equal((await told()).lean[1], -1);
  await it.pad(quiet([0, 0, 1, -1])); now_ = await told();
  assert.ok(now_.key[KEYS.look] === 1 && sum(now_.look, 0) > 0 && sum(now_.look, 1) > 0, 'right is right and up is up');
  await it.pad({}); assert.equal((await told()).key[KEYS.look], 0);
  for (const [button, key] of [[1, 'down'], [6, 'down'], [0, 'up'], [3, 'swap']]) {
    await it.pad({ down: [button] }); assert.equal((await told()).key[KEYS[key]], 1, key);
    await it.pad({}); assert.equal((await told()).key[KEYS[key]], 0, key);
  }
  await it.forget();
  for (const button of [7, 2]) { await it.pad({ down: [button] }); await wait(350); await it.pad({}); await it.beat(); }
  assert.equal((await it.told()).click, 2, 'held is one shot');
  // It goes in the middle of a turn, comes back with a button down, and another one takes over.
  await it.pad({ axes: [1, 0, 1, 0], down: [1] }); await told(); await it.pad(null); now_ = await told();
  assert.deepEqual([...now_.lean.map(Math.abs), now_.key[KEYS.down], now_.key[KEYS.look]], [0, 0, 0, 0]);
  await it.pad({ down: [1] }); assert.equal((await told()).key[KEYS.down], 0, 'down since before it came back');
  await it.pad({}); await told(); await it.pad({ down: [1] }); assert.equal((await told()).key[KEYS.down], 1);
  await it.pad({ index: 2, id: 'Another', axes: [-1, 0, 0, 0] }); now_ = await told();
  assert.equal(now_.key[KEYS.down], 0); assert.ok(now_.lean[0] < -.97);
  // A blur in the middle of a hold: what is down has to be pressed again.
  await it.pad({ down: [1] }); await told(); await frame.evaluate(() => dispatchEvent(new Event('blur')));
  assert.equal((await told()).key[KEYS.down], 0);
  // Forbidden: asked once, and not again before a pad announces itself.
  await it.pad('throws'); await it.beat();
  const asked = await frame.evaluate(() => window.asked); await wait(250);
  assert.equal(await frame.evaluate(() => window.asked), asked); assert.deepEqual((await it.told()).lean.map(Math.abs), [0, 0]);
  await it.pad({}); await frame.evaluate(() => dispatchEvent(new Event('gamepadconnected'))); await told();
  await it.pad(quiet([1, 0, 0, 0])); assert.ok((await told()).lean[0] > .97, 'and then it is back');
  assert.deepEqual(it.wrong, []);
});

test('a stick that was tilted across a change of scene rests once before it counts again', async (t) => {
  const it = await visit(t), told = async () => { await it.beat(); await it.beat(); return it.told(); };
  // All the way, and barely out of the dead middle, each through Start, the menu and Resume.
  for (const far of [1, .25]) {
    const axes = [far, 0, far, 0];
    await it.pad({ axes }); let now_ = await told();
    assert.ok(now_.lean[0] > 0 && sum(now_.look, 0) > 0 && now_.key[KEYS.look] === 1, `both sticks count at ${far}`);
    await it.pad({ axes, down: [9] }); await it.beat(); assert.equal(await it.menu(), true);
    await it.pad({ axes }); await it.beat(); await it.pad({ axes, down: [0] }); await it.beat(); assert.equal(await it.menu(), false);
    await it.forget(); await it.pad({ axes }); now_ = await told();
    assert.deepEqual([now_.look.length, now_.key[KEYS.look], ...now_.lean.map(Math.abs)], [0, 0, 0, 0], `still tilted at ${far}`);
    // The one that came to rest counts, and the other one waits on.
    await it.pad({ axes: [far, 0, 0, 0] }); await told(); await it.pad({ axes }); now_ = await told();
    assert.ok(sum(now_.look, 0) > 0); assert.equal(Math.abs(now_.lean[0]), 0);
    await it.pad({}); await told(); await it.pad({ axes }); assert.ok((await told()).lean[0] > 0);
    await it.pad({}); await told();
  }
  // A blur lets go of the sticks like of everything else.
  await it.pad({ axes: [1, 0, 1, 0] }); await told(); await it.frame.evaluate(() => dispatchEvent(new Event('blur')));
  await it.forget(); const now_ = await told();
  assert.deepEqual([now_.look.length, now_.key[KEYS.look], ...now_.lean.map(Math.abs)], [0, 0, 0, 0]);
  assert.deepEqual(it.wrong, []);
});

test('a press on another pad takes over at once from one that holds its sticks', async (t) => {
  const it = await visit(t), told = async () => { await it.beat(); return it.told(); };
  const one = { axes: [1, 0, 1, 0], down: [1] }, two = (down = [], axes) => ({ index: 1, id: 'Another', down, axes });
  await it.pad([one, two()]); let now_ = await told();
  assert.ok(now_.lean[0] > .97 && now_.key[KEYS.down] === 1 && now_.key[KEYS.look] === 1);
  await it.pad([one, two([3])]); now_ = await told();
  assert.deepEqual([now_.key[KEYS.swap], now_.key[KEYS.down], now_.key[KEYS.look], ...now_.lean.map(Math.abs)], [1, 0, 0, 0, 0], 'the first one is let go');
  // It does not come back by holding on, only by doing something new.
  await it.pad([one, two()]); now_ = await told(); await it.forget();
  assert.deepEqual([now_.key[KEYS.swap], now_.key[KEYS.down], ...now_.lean.map(Math.abs)], [0, 0, 0, 0]);
  await it.pad([one, two([7], [-1, 0, 0, 0])]); now_ = await told();
  assert.ok(now_.lean[0] < -.97); assert.deepEqual([now_.click, now_.look.length], [1, 0]);
  await it.pad([{ ...one, down: [1, 0] }, two([], [-1, 0, 0, 0])]); now_ = await told();
  assert.equal(now_.key[KEYS.up], 1, 'and back again'); assert.equal(Math.abs(now_.lean[0]), 0);
  // In a menu too: the first one holds the stick down, Start on the other goes back to the voyage.
  await it.pad([{}, two()]); await told(); await it.tap(9); assert.equal(await it.menu(), true);
  const low = { axes: [0, 1, 0, 0] };
  await it.pad([low, two()]); await it.beat(); await it.pad([low, two([9])]); await it.beat();
  assert.equal(await it.menu(), false);
  assert.deepEqual(it.wrong, []);
});

test('the settings turn each axis over and set the speed, and a pad moves through the menus', async (t) => {
  const it = await visit(t, { sail: false }), { page, frame } = it, on = () => frame.evaluate(() => document.activeElement?.dataset.thing ?? document.activeElement?.id);
  const at = async (name) => { for (let i = 0; i < 60 && (await on()) !== name; i++) await wait(50); assert.equal(await on(), name); };
  const flat = () => frame.waitForFunction(() => document.querySelector('#menu').classList.contains('open') && getComputedStyle(document.querySelector('#dark')).opacity === '0');
  await flat(); await it.pad({}); await it.beat();
  // The title: down with the D-pad and round with the stick, in to the settings, down to the switches.
  await at('sail'); await it.tap(13); await at('settings'); await it.tap(12); await at('sail');
  await it.pad({ axes: [0, 1, 0, 0] }); await it.beat(); await it.pad({}); await at('settings');
  assert.equal(await frame.evaluate(() => document.documentElement.dataset.hand), 'pad');
  // Held it steps once, waits, and goes on steadily.
  await it.pad({ down: [13] }); await wait(250); await at('controls'); await wait(300); assert.notEqual(await on(), 'controls'); await it.pad({}); await it.beat();
  while ((await on()) !== 'settings') await it.tap(13);
  await it.tap(0); await at('sound'); await it.tap(13); await at('sense');
  for (let i = 0; i < 4; i++) await it.tap(15);
  assert.equal(await frame.evaluate(() => document.activeElement.value), '70');
  await it.tap(13); await at('flip_x'); await it.tap(0);
  assert.equal(await frame.getByRole('switch', { name: 'Invert horizontal' }).getAttribute('aria-checked'), 'true');
  // Back, and A held down on Set sail neither rises nor fires in the voyage.
  await it.tap(1); await at('settings'); await it.tap(12); await at('sail');
  await it.pad({ down: [0, 7] }); await until(frame, (s) => s.time > .5 && s.time < 60); await at('ocean'); await wait(300);
  let told = await it.told();
  assert.deepEqual([told.key[KEYS.up], told.click], [0, 0], 'what was down in the menu does nothing here');
  await it.pad({}); await it.forget(); await it.beat();
  await drag(page, [400, 300], [100, -50]); told = await it.told();
  near(sum(told.look, 0), -Math.PI / 960 * 100 * factor(.7), .06, 'turned over, and quicker'); assert.ok(sum(told.look, 1) > 0);
  // Start holds the voyage, the pads are still read, and the other axis goes over.
  await it.tap(9); assert.equal(await it.menu(), true); const time = (await it.now()).time;
  await at('resume'); await it.tap(13); await it.tap(0); await at('sound'); await it.tap(12); await it.tap(12); await it.tap(12); await at('flip_y'); await it.tap(15);
  await it.tap(12); await at('flip_x'); await it.tap(14);
  await it.tap(1); await at('settings'); assert.equal((await it.now()).time, time);
  await it.tap(1); await at('ocean'); assert.equal((await it.told()).key[KEYS.down], 0, 'the B that went back does not dive');
  await it.forget(); await drag(page, [400, 300], [100, -50]); told = await it.told();
  assert.ok(sum(told.look, 0) > 0 && sum(told.look, 1) < 0);
  // Esc opens the pause and does not close it again with the same press.
  await page.keyboard.press('Escape'); await it.beat(); assert.equal(await it.menu(), true);
  await page.keyboard.press('Escape'); await it.beat(); assert.equal(await it.menu(), false);
  // Forbidden and gone in a menu too.
  await it.tap(9); await it.pad('throws'); await it.beat(); await it.pad({}); await frame.evaluate(() => dispatchEvent(new Event('gamepadconnected'))); await it.beat();
  await it.tap(13); await at('settings');
  assert.deepEqual(it.wrong, []);
});

test('a browser with no pads at all sails on', async (t) => {
  const it = await visit(t);
  await it.frame.evaluate(() => { Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: undefined }); });
  const a = await it.now(); await until(it.frame, (s) => s.time > a.time + .3);
  assert.deepEqual(it.wrong, []);
});
