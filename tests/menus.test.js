// The title, the pause and what lies between them: Blood's side without a page, and the menus on the finished file.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { webkit } from 'playwright-core';
import { launch } from '../tools/browser.mjs';
import { pack } from '../tools/pack.mjs';
import { KEYS } from '../web/sim.js';
import { state } from '../web/state.js';
import { begin, peek, seen, wait } from './ocean.js';

const whole = (sim) => Buffer.from(sim.keep());

test('the title leaves nothing behind, and a voyage comes back to the bit', async () => {
  const [a, b] = [await begin(7), await begin(7)];
  a.title(); wait(a, 3); a.begin(7);
  assert.ok(whole(a).equals(whole(b)), 'a new voyage is the same after the title as after nothing');
  for (const sim of [a, b]) { sim.key(KEYS.starboard, 1); wait(sim, 4); sim.key(KEYS.starboard, 0); sim.key(KEYS.down, 1); wait(sim, 6); }
  a.pause(true); const kept = a.keep(), was = whole(a);
  a.title(); wait(a, 5); a.restore(kept);
  assert.ok(whole(a).equals(was), 'kept and restored');
  a.pause(false); for (const sim of [a, b]) wait(sim, 5);
  assert.deepEqual(a.row, b.row); assert.deepEqual(a.places, b.places);
});

test('what the page says of its shape and of less movement holds in every scene', async () => {
  const sim = await begin(7), kept = sim.keep(), other = await begin(7); other.aspect(.5); wait(other, .1);
  sim.aspect(.5); sim.calm(true);
  for (const scene of [() => sim.title(), () => sim.begin(8), () => sim.restore(kept)]) { scene(); wait(sim, .1); assert.equal(sim.state.calm, 1); assert.ok(Math.abs(sim.state.eye_fov - (sim.state.title ? 1.2375 : other.state.eye_fov)) < .001); }
});

// That she may sail for hours, and is set back to the beginning of her water unseen, is proven in blood/title_tests.blood.
test('the title stays as it is: the ship, the moon, the hour, and nothing else', async () => {
  const sim = await begin(7), { state: s } = sim; sim.title(); sim.frame(0);
  const { hour } = s, moon = [...s.moon_dir], far = () => Math.hypot(...[0, 1, 2].map((i) => s.eye_pos[i] - s.ship_pos[i])), least = [Infinity, 0];
  sim.key(KEYS.starboard, 1); sim.key(KEYS.down, 1); sim.key(KEYS.swap, 1); sim.look(1, 1); sim.click();
  for (let i = 0; i < 120 * 15; i++) {
    sim.frame(4 / 60);
    if (i % 5) continue;
    least[0] = Math.min(least[0], far()); least[1] = Math.max(least[1], far());
    assert.ok(s.eye_under < -1.2, 'the eye stays dry'); assert.ok(Math.abs(s.pitch) < .16 && Math.abs(s.heading - .5) < .001);
  }
  assert.ok(least[0] > 66 && least[1] < 72, `the eye was ${least} from her`);
  assert.equal(s.hour, hour); assert.deepEqual([...s.moon_dir], moon);
  assert.equal(s.say, 0); assert.equal(s.trail_len, 0); assert.equal(s.cue_harpoon, 0); assert.equal(s.fold, 0); assert.ok(s.prey.every((p) => p.kind === 0));
});

let browser, room, file;
/** Once, by the first test that needs a page. */
async function opened() {
  if (browser) return;
  room = mkdtempSync(join(tmpdir(), 'blood-vessel-menus-')); file = pathToFileURL(join(room, 'index.html')).href;
  writeFileSync(new URL(file), (await pack()).page); browser = await launch();
}
after(async () => { await browser?.close(); if (room) rmSync(room, { recursive: true, force: true }); });

/** Keeps hold of Blood's doors too, and counts the pictures. */
function spy() {
  const real = WebAssembly.instantiate;
  WebAssembly.instantiate = async (...a) => { const made = await real.apply(WebAssembly, a); window.doors = made.instance.exports; return made; };
  window.pictures = 0; const clear = WebGL2RenderingContext.prototype.blitFramebuffer; WebGL2RenderingContext.prototype.blitFramebuffer = function (...a) { window.pictures++; return clear.apply(this, a); };
}
async function visit(t, { by, ...options } = {}) {
  await opened();
  const page = await (by ?? browser).newPage({ viewport: { width: 960, height: 540 }, ...options }), wrong = []; t.after(() => page.close());
  page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); }); page.on('pageerror', (e) => wrong.push(e.message));
  await page.addInitScript(spy); await page.addInitScript(peek); await page.goto(file);
  await page.waitForFunction(() => document.querySelector('#menu').classList.contains('open') && document.querySelector('#dark').style.opacity === '0', null, { timeout: 60_000 });
  return { page, wrong };
}
const now = async (page) => state(await seen(page));
const on = (page) => page.evaluate(() => { const it = document.activeElement; return it.dataset.thing ? it.getAttribute('aria-label') ?? (it.closest('label') ?? it).textContent : it.id; });
const press = async (page, ...keys) => { for (const key of keys) await page.keyboard.press(key); };
async function until(page, ask, what) { for (let i = 0; i < 160; i++) { if (ask(await now(page))) return; await page.waitForTimeout(50); } assert.fail(what); }
const mode = (page, name) => page.waitForFunction((n) => document.documentElement.dataset.mode === n, name);

test('one focus goes round, in every view, and Back returns to where one came from', async (t) => {
  const { page, wrong } = await visit(t);
  assert.equal(await on(page), 'Set sail');
  await press(page, 'ArrowUp'); assert.equal(await on(page), 'Controls');
  await press(page, 'KeyS'); assert.equal(await on(page), 'Set sail');
  await press(page, 'Tab', 'Tab', 'Tab', 'Tab'); assert.equal(await on(page), 'Settings');
  await press(page, 'Shift+Tab'); assert.equal(await on(page), 'Set sail');
  await press(page, 'Escape'); assert.equal((await now(page)).title, 1);
  await press(page, 'ArrowDown', 'Enter'); assert.equal(await on(page), 'Volume');
  assert.ok(await page.getByRole('region', { name: 'Settings' }).isVisible());
  await press(page, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown'); assert.equal(await on(page), 'Back');
  await press(page, 'Space'); assert.equal(await on(page), 'Settings');
  await press(page, 'ArrowDown', 'Enter'); assert.equal(await on(page), 'Back');
  assert.ok(await page.getByRole('region', { name: 'Controls' }).isVisible());
  await press(page, 'Escape'); assert.equal(await on(page), 'Controls');
  // The mouse takes the same focus along.
  const box = await page.getByRole('button', { name: 'Set sail' }).boundingBox();
  await page.mouse.move(box.x + 20, box.y + 20); await page.mouse.move(box.x + 40, box.y + 22); assert.equal(await on(page), 'Set sail');
  assert.deepEqual(wrong, []);
});

test('the settings are real controls, work at once, and hold until the page is left', async (t) => {
  const { page, wrong } = await visit(t), slider = (name) => page.getByRole('slider', { name }), toggle = (name) => page.getByRole('switch', { name });
  await press(page, 'ArrowDown', 'Enter');
  assert.equal(await slider('Volume').inputValue(), '100'); assert.equal(await slider('Look sensitivity').inputValue(), '50');
  await press(page, 'ArrowLeft', 'KeyA'); assert.equal(await slider('Volume').inputValue(), '90');
  await press(page, 'ArrowDown', 'ArrowRight'); assert.equal(await slider('Look sensitivity').inputValue(), '55');
  const bar = await slider('Volume').boundingBox(); await page.mouse.move(bar.x + bar.width * .5, bar.y + bar.height * .3); await page.mouse.down(); await page.mouse.move(bar.x + bar.width * .2, bar.y - 30, { steps: 5 }); await page.mouse.up();
  assert.equal(await slider('Volume').inputValue(), '20');
  assert.equal(await toggle('Reduce motion').getAttribute('aria-checked'), 'false');
  await toggle('Reduce motion').click(); assert.equal(await toggle('Reduce motion').getAttribute('aria-checked'), 'true');
  await until(page, (s) => s.calm === 1, 'less movement did not reach the ship');
  await press(page, 'ArrowLeft'); assert.equal(await toggle('Reduce motion').getAttribute('aria-checked'), 'false');
  await press(page, 'ArrowUp', 'Enter'); assert.equal(await toggle('Invert vertical').getAttribute('aria-checked'), 'true');
  await press(page, 'Escape', 'Enter'); assert.equal(await slider('Volume').inputValue(), '20'); assert.equal(await toggle('Invert vertical').getAttribute('aria-checked'), 'true');
  assert.deepEqual(wrong, []);
});

test('a held voyage stands still, waits behind the title, and goes on from the same moment', async (t) => {
  const { page, wrong } = await visit(t);
  await press(page, 'Enter'); await mode(page, 'sailing'); assert.equal(await page.locator('#menu').isVisible(), false, 'the title is gone before the morning comes up'); await until(page, (s) => s.time > 1.2, 'she sails'); await press(page, 'Escape');
  const a = await now(page); assert.equal(await on(page), 'Resume'); assert.ok(await page.getByRole('dialog', { name: 'Paused' }).isVisible());
  const drawn = await page.evaluate(() => window.pictures); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.pictures), drawn, 'no picture is drawn while she is held'); assert.equal((await now(page)).time, a.time);
  await page.setViewportSize({ width: 700, height: 540 }); await page.waitForFunction((n) => window.pictures > n, drawn); await page.waitForTimeout(200);
  const once = await page.evaluate(() => window.pictures); await page.waitForTimeout(200); assert.equal(await page.evaluate(() => window.pictures), once, 'a new size is drawn once'); assert.equal((await now(page)).time, a.time);
  await press(page, 'ArrowUp', 'Enter'); await mode(page, 'title');
  assert.equal(await on(page), 'Resume voyage'); assert.equal((await now(page)).title, 1);
  assert.deepEqual(await page.locator('#menu .entry').allInnerTexts(), ['Resume voyage', 'Settings', 'Controls']);
  await press(page, 'Enter'); await mode(page, 'sailing');
  const b = await now(page); assert.ok(b.time >= a.time && b.time < a.time + 1, `${a.time} went on at ${b.time}`); assert.equal(b.seed, a.seed); assert.equal(await on(page), 'ocean');
  await press(page, 'KeyP', 'KeyP'); await until(page, (s) => s.time > b.time + .3, 'P goes on as well');
  assert.deepEqual(wrong, []);
});

test('after the end there is nothing to go back to', async (t) => {
  const { page, wrong } = await visit(t);
  await press(page, 'Enter'); await mode(page, 'sailing');
  await page.evaluate(() => { const { memory, at } = window.seen; doors.ocean_pose(at, 1, 12); for (let i = 0; i < 220; i++) doors.ocean_frame(at, 1, 4 / 60); return memory; }).catch(() => {});
  await until(page, (s) => s.beat === 9 && s.beat_part >= 1, 'the end');
  await press(page, 'Escape'); assert.equal(await on(page), 'Resume');
  await press(page, 'ArrowUp', 'Enter'); await mode(page, 'title'); assert.equal(await on(page), 'Set sail');
  assert.equal(await page.locator('#black').evaluate((it) => it.style.opacity), '0');
  assert.deepEqual(wrong, []);
});

test('the sound has one truth: M and the slider say the same, and moving the slider is always heard', async (t) => {
  const { page, wrong } = await visit(t), slider = page.getByRole('slider', { name: 'Volume' });
  await press(page, 'ArrowDown', 'Enter', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft'); assert.equal(await slider.inputValue(), '85');
  await press(page, 'KeyM'); assert.equal(await slider.inputValue(), '0');
  await press(page, 'KeyM'); assert.equal(await slider.inputValue(), '85');
  await press(page, 'KeyM', 'ArrowRight'); assert.equal(await slider.inputValue(), '5');
  await press(page, 'KeyM', 'Escape', 'KeyM', 'Enter'); assert.equal(await slider.inputValue(), '5', 'M is heard in every view');
  assert.deepEqual(wrong, []);
});

test('Back is where it was when another hand takes over, and hears its first touch', async (t) => {
  for (const [width, height] of [[393, 852], [1280, 720], [375, 375]]) {
    const { page, wrong } = await visit(t, { viewport: { width, height }, hasTouch: true }), back = page.getByRole('button', { name: 'Back' }), open = () => page.getByRole('region', { name: 'Controls' }).isVisible();
    for (const [first, then] of [['keys', 'touch'], ['touch', 'keys'], ['touch', 'mouse']]) {
      if (first === 'keys') { while (await on(page) !== 'Controls') await press(page, 'ArrowUp'); await press(page, 'Enter'); } else await page.getByRole('button', { name: 'Controls' }).tap();
      assert.ok(await open());
      const was = await back.boundingBox(), at = [was.x + was.width / 2, was.y + was.height / 2];
      if (then === 'touch') await page.touchscreen.tap(...at); else if (then === 'mouse') await page.mouse.click(...at);
      else { await press(page, 'ArrowDown'); assert.deepEqual(await back.boundingBox(), was, `Back moved at ${width}x${height}`); await press(page, 'Enter'); }
      assert.equal(await open(), false, `${first} to ${then} at ${width}x${height}`);
    }
    assert.deepEqual(wrong, []); await page.close();
  }
});

/** Nothing to press lies over another. */
function apart(all, view, where) { const things = all.filter((b) => b.thing); for (const a of things) for (const b of things) assert.ok(a === b || a.r <= b.x + 1 || b.r <= a.x + 1 || a.b <= b.y + 1 || b.b <= a.y + 1, `${view}, ${a.what} lies over ${b.what} at ${where}`); }

// Width, height, and what a notch and a home bar take on the left, the right and below.
const SMALL = [[667, 375], [360, 640], [844, 390], [390, 844], [768, 1024], [568, 320], [375, 375], [667, 320, 28], [600, 320, 28, 28, 14], [568, 320, 28], [852, 393, 59, 59, 21], [393, 852, 0, 0, 34]];
test('fingers: a tap does it, the words follow the hand, and nothing on a small screen is out of reach', { timeout: 300_000 }, async (t) => {
  for (const [width, height, left = 0, right = 0, bottom = 0] of SMALL) {
    const { page, wrong } = await visit(t, { viewport: { width, height }, hasTouch: true, isMobile: true });
    if (left || right || bottom) { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left, right, bottom } }); await page.waitForTimeout(100); }
    const where = `${width}x${height}${left ? ` with ${left} px of notch` : ''}`;
    const fits = async (view) => {
      for (const [x, r] of await page.locator('#menu .spear').evaluateAll(async (all) => { await Promise.all(all.flatMap((it) => it.getAnimations().map((a) => a.finished.catch(() => {})))); return all.map((it) => { const b = it.getBoundingClientRect(); return [b.left, b.right]; }); })) assert.ok(x >= left && r <= width - right, `${view}, a spear lies under the notch at ${where}: ${x} to ${r}`);
      const all = await page.locator('#menu [data-thing], #menu .row > *, #menu h1').evaluateAll((all) => all.map((it) => { const r = it.getBoundingClientRect(); return { what: it.textContent || it.dataset.thing, x: r.left, y: r.top, r: r.right, b: r.bottom, h: r.height, thing: !!it.dataset.thing, size: parseFloat(getComputedStyle(it).fontSize) }; }));
      for (const b of all) {
        assert.ok(b.x >= left && b.y >= 0 && b.r <= width - right && b.b <= height - bottom, `${view}, ${b.what} is cut off at ${where}: ${JSON.stringify(b)}`);
        if (b.thing) assert.ok(b.h >= 44, `${view}, ${b.what} is ${b.h} high at ${where}`);
        if (b.what) assert.ok(b.size >= 16, `${view}, ${b.what} has words of ${b.size} at ${where}`);
      }
      apart(all, view, where);
    };
    await fits('title');
    await page.getByRole('button', { name: 'Settings' }).tap(); await fits('settings'); await page.getByRole('button', { name: 'Back' }).tap();
    await page.getByRole('button', { name: 'Controls' }).tap(); await fits('controls'); assert.match(await page.locator('#menu dl').innerText(), /Helm/);
    await page.getByRole('button', { name: 'Back' }).tap(); await press(page, 'ArrowDown', 'ArrowUp', 'Enter'); assert.match(await page.locator('#menu dl').innerText(), /C \/ Space[\s\S]*Mute sound/); await fits('controls by keys');
    await page.getByRole('button', { name: 'Back' }).tap(); await page.getByRole('button', { name: 'Set sail' }).tap(); await mode(page, 'sailing');
    await press(page, 'Escape'); await fits('pause');
    assert.deepEqual(wrong, []); await page.close();
  }
});

// A phone on its side with the browser's bars showing: width, height, and what a home bar takes.
for (const engine of ['Chromium', 'WebKit']) test(`${engine}: in a window hardly higher than a hand everything is in reach, and a tap on Back is heard`, { timeout: 300_000 }, async (t) => {
  let other; if (engine === 'WebKit') { try { other = await webkit.launch(); } catch (error) { return t.skip(`no WebKit here: ${error.message.split('\n')[0]}`); } t.after(() => other.close()); }
  for (const [width, height, foot = 0] of [[568, 244], [568, 272], [640, 290, 16], [480, 230]]) {
    const { page, wrong } = await visit(t, { by: other, viewport: { width, height }, hasTouch: true }), where = `${width}x${height}`, named = (name) => page.getByRole('button', { name });
    await page.evaluate((px) => document.querySelector('#menu').style.setProperty('--foot', `${px}px`), foot);
    const fits = async (view) => {
      const all = await page.locator('#menu [data-thing], #menu .row > *, #menu h1').evaluateAll((all_) => all_.map((it) => { const r = it.getBoundingClientRect(); return { what: it.textContent || it.dataset.thing, x: r.left, y: r.top, r: r.right, b: r.bottom, thing: !!it.dataset.thing, over: it.scrollWidth - it.clientWidth, size: parseFloat(getComputedStyle(it).fontSize) }; }));
      for (const b of all) {
        assert.ok(b.x >= 0 && b.y >= 0 && b.r <= width && b.b <= height - foot, `${view}, ${b.what} is cut off at ${where}: ${JSON.stringify(b)}`);
        assert.ok(b.size >= 16 && (!b.thing || b.b - b.y >= 44), `${view}, ${b.what} is too small at ${where}: ${JSON.stringify(b)}`);
      }
      apart(all, view, where);
      const rows = await page.locator('#menu .row').evaluateAll((all_) => all_.map((it) => { const [a, b] = [...it.children].map((c) => c.getBoundingClientRect()); return b.left - a.right; })); assert.ok(rows.every((gap) => gap >= 0), `${view}, a word runs into what stands beside it at ${where}: ${rows}`);
    };
    await fits('title');
    for (const name of ['Settings', 'Controls']) {
      await named(name).tap(); assert.ok(await page.getByRole('region', { name }).isVisible()); await fits(name);
      const b = await named('Back').boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); assert.ok(await named('Set sail').isVisible(), `Back out of ${name} at ${where}`);
    }
    await named('Set sail').tap(); await mode(page, 'sailing'); await press(page, 'Escape'); await fits('pause'); await press(page, 'ArrowDown', 'ArrowDown', 'Enter'); await fits('controls by keys');
    assert.deepEqual(wrong, []); await page.close();
  }
});
