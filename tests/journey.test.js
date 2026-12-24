import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { NAMES } from '../web/state.js';
import { fingers, fixture, middle, pad, PAD, push, read, SEED, visit } from './voyage-browser.js';

const PHONE = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };
const switches = ['Invert horizontal', 'Invert vertical', 'Reduce motion'];
const sliders = ['Volume', 'Look sensitivity'];
const glass = (it, name) => it.frame.locator(`#glass [data-does="${name}"]`);
const row = (it, name) => it.frame.getByRole('slider', { name, exact: true });
const on = (it) => it.frame.evaluate(() => document.activeElement?.dataset.thing);
async function focus(it, name) {
  await it.frame.waitForFunction((name) => document.activeElement?.dataset.thing === name, name);
}

async function hand(it, kind) {
  const { page, frame, button } = it;
  const touch = kind === 'touch' ? await fingers(page) : null;
  const press = (key) => page.keyboard.press(key);
  async function select(name, thing) {
    if (touch) return touch.tap(await middle(button(name)));
    if (kind === 'keys') {
      for (let i = 0; i < 6 && await on(it) !== thing; i++) await press('ArrowDown');
      await focus(it, thing);
      return press('Enter');
    }
    for (let i = 0; i < 6 && await on(it) !== thing; i++) await push(it, PAD.down);
    await focus(it, thing);
    return push(it, PAD.a);
  }
  async function adjust(name, thing, value) {
    if (touch) {
      const slider = row(it, name), current = +(await slider.inputValue()) / 100;
      await touch.down(1, await middle(slider, Math.min(.97, current)));
      await touch.move(1, await middle(slider, value));
      await touch.up(1);
    } else if (kind === 'pad') {
      if (await on(it) !== thing) await push(it, PAD.down);
      await focus(it, thing);
      await push(it, PAD.left);
    } else {
      if (await on(it) !== thing) await press('ArrowDown');
      await focus(it, thing);
      await press('ArrowLeft');
    }
  }
  async function toggle(name, thing) {
    if (touch) return touch.tap(await middle(frame.getByRole('switch', { name })));
    if (kind === 'pad') { await push(it, PAD.down); await focus(it, thing); return push(it, PAD.a); }
    await press('ArrowDown'); await focus(it, thing); await press('Space');
  }
  async function hold(action) {
    const key = { steer: 'KeyD', trim: 'KeyS', down: 'KeyC', up: 'Space' }[action];
    if (kind === 'keys') {
      await page.keyboard.down(key);
      return () => page.keyboard.up(key);
    }
    if (kind === 'pad') {
      const input = {
        steer: { axes: [1, 0, 0, 0] }, trim: { axes: [0, 1, 0, 0] },
        down: { down: [PAD.b] }, up: { down: [PAD.a] },
      }[action];
      await pad(it, input);
      return () => pad(it, {});
    }
    const helm = action === 'steer' || action === 'trim';
    const [x, y] = await middle(glass(it, helm ? 'helm' : action));
    await touch.down(1, [x, y]);
    if (helm) await touch.move(1, action === 'steer' ? [x + 56, y] : [x, y + 56]);
    return () => touch.up(1);
  }
  const sea = [430, 170];
  async function look(condition) {
    if (touch) {
      await touch.down(1, sea); await touch.move(1, [510, 130]); await touch.up(1);
    } else if (kind === 'pad') {
      await pad(it, { axes: [0, 0, .9, -.45] });
      await it.until('the right stick turns the view', condition);
      await pad(it, {});
    } else {
      await page.mouse.move(...sea); await page.mouse.down(); await page.mouse.move(510, 130); await page.mouse.up();
    }
    return it.until('the drag follows the inverted axes', condition);
  }
  const fire = () => touch ? touchControl('fire') : kind === 'pad' ? push(it, PAD.x) : page.mouse.click(...sea);
  const swap = () => touch ? touchControl('view') : kind === 'pad' ? push(it, PAD.y) : press('KeyV');
  const pause = (dark = false) => touch ? (dark ? touch.tap(sea) : touchControl('pause')) : kind === 'pad' ? push(it, PAD.start) : press(dark ? 'KeyP' : 'Escape');
  const touchControl = async (name) => touch.tap(await middle(glass(it, name)));
  const back = () => touch ? select('Back', 'back') : kind === 'pad' ? push(it, PAD.b) : press('Escape');
  return { select, adjust, toggle, hold, look, fire, swap, pause, back, touch };
}

async function settings(it, controls) {
  await controls.select('Settings', 'settings');
  await it.view('settings');
  for (const [i, thing] of ['sound', 'sense'].entries()) {
    const slider = row(it, sliders[i]), before = await slider.inputValue();
    await controls.adjust(sliders[i], thing, .25);
    assert.ok(+(await slider.inputValue()) < +before, sliders[i]);
  }
  for (const [i, thing] of ['flip_x', 'flip_y', 'calm'].entries()) {
    const toggle = it.frame.getByRole('switch', { name: switches[i] }), before = await toggle.getAttribute('aria-checked');
    await controls.toggle(switches[i], thing);
    assert.notEqual(await toggle.getAttribute('aria-checked'), before, switches[i]);
  }
  await controls.back();
  await focus(it, 'settings');
}

async function heldUntil(it, h, action, condition) {
  const letGo = await h.hold(action);
  try { return await it.until(action, condition); }
  finally { await letGo(); }
}

async function frozen(it, h) {
  const counts = () => it.frame.evaluate(() => [meter.paints, meter.frames]);
  // The frame which noticed Start may finish. Start comparing once the menu is up.
  await it.beat(2);
  const bits = await it.bytes(), before = await counts();
  assert.ok(before[0] > 0, 'the probe sees the finished game draw');
  const picture = async () => {
    const menu = it.frame.locator('#menu');
    await menu.evaluate((e) => { e.style.setProperty('display', 'none', 'important'); });
    try { return await it.page.screenshot({ scale: 'css' }); }
    finally { await menu.evaluate((e) => e.style.removeProperty('display')); }
  };
  const was = await picture();
  await h.select('Settings', 'settings');
  await it.view('settings');
  await h.back();
  await focus(it, 'settings');
  await it.beat(4);
  assert.deepEqual(await counts(), before, 'pause sends no picture or simulation frames');
  assert.deepEqual(await it.bytes(), bits, 'the entire view block stands still');
  assert.ok(was.equals(await picture()), 'the paused picture stands still');
  return bits;
}

const opening = (s) => ({
  time: s.time, seed: s.seed, beat: s.beat, hour: s.hour, eye: s.eye_mode,
  heading: s.heading, pos: [...s.ship_pos], sail: s.sail, fold: s.fold, depth: s.depth,
});

test('each hand takes the packed voyage from the title back to port', { timeout: 175_000 }, async (t) => {
  const { browser, file } = await fixture(t);
  const old = process.env.VOYAGE_BASELINE;
  if (old) {
    await t.test('same seed as main at the start', async (t) => {
      const base = await visit(t, browser, pathToFileURL(resolve(old)).href);
      await base.frame.waitForFunction(() => meter.starts.length);
      const oldStart = await base.frame.evaluate(() => meter.starts[0]);
      // Main's view row has no title flag. The opening fields end before the new camera offset.
      oldStart.splice(NAMES.findIndex(([name]) => name === 'title'), 0, 0);
      const start = await visit(t, browser, file);
      await start.clear();
      await start.button('Set sail').click();
      await start.mode('sailing');
      assert.deepEqual(opening(read(await start.frame.evaluate(() => meter.starts[0]))), opening(read(oldStart)));
    });
  }
  for (const kind of ['keys', 'touch', 'pad']) await t.test(kind, async (t) => {
    const it = await visit(t, browser, file, { ...(kind === 'touch' ? PHONE : {}), fakePads: kind === 'pad' });
    const h = await hand(it, kind), { frame, page } = it;
    await it.mode('title'); await it.clear();
    assert.equal(await page.title(), 'Blood Vessel');
    await settings(it, h);
    await h.select('Controls', 'controls');
    await it.view('controls');
    assert.match(await frame.locator('#menu dl').innerText(), { keys: /Mute sound/, touch: /Helm/, pad: /Left stick/ }[kind]);
    await h.back(); await focus(it, 'controls');
    await h.select('Set sail', 'sail');
    await it.mode('sailing'); await it.clear();
    const first = read(await frame.evaluate(() => meter.starts[0]));
    assert.ok(first.time < .1 && first.beat === 0 && first.eye_mode === 0 && first.hour >= 6 && first.hour < 8);
    assert.equal(first.seed, SEED);
    t.diagnostic(`first voyage picture at ${first.time.toFixed(3)} s, hour ${first.hour.toFixed(2)}`);

    await heldUntil(it, h, 'steer', (s) => s.wheel > .4);
    await heldUntil(it, h, 'trim', (s) => s.sail < .7);
    const before = await it.now();
    await h.look((s) => s.look[0] < before.look[0] - .07 && s.look[1] < before.look[1] - .04);
    await h.fire();
    await it.until('one harpoon is fired', (s) => s.cue_harpoon === before.cue_harpoon + 1);

    await h.pause(); await it.mode('paused'); await frozen(it, h);
    await h.select('Resume', 'resume'); await it.mode('sailing');
    await heldUntil(it, h, 'down', (s) => s.sealed === 1 && s.depth >= 12);
    const below = await it.now();
    await h.look((s) => s.look[0] < below.look[0] - .07);
    await heldUntil(it, h, 'down', (s) => s.depth > below.depth + 5);
    await h.pause(); await it.mode('paused');
    const beforeHome = await frozen(it, h);
    await frame.evaluate(() => { meter.kept = new Uint8Array(meter.memory.buffer, meter.at, meter.size).slice(); });
    await h.select('Main menu', 'home'); await it.mode('title'); await it.clear();
    const title = await it.now();
    await it.until('the title keeps moving while the voyage waits', (s) => s.title && s.time > title.time + .2);
    assert.deepEqual(await frame.locator('#menu button:visible').allTextContents(), ['Resume voyage', 'Settings', 'Controls']);
    await frame.evaluate((titleIndex) => { meter.captureRestore = true; meter.titleIndex = titleIndex; }, NAMES.findIndex(([name]) => name === 'title'));
    await h.select('Resume voyage', 'resume'); await it.mode('sailing'); await it.clear();
    const { restore: restored, sameVoyage, size } = await frame.evaluate(() => ({ restore: meter.restore, sameVoyage: meter.sameVoyage, size: meter.size }));
    assert.ok(restored, 'there is a restored picture before sailing on');
    assert.equal(sameVoyage, true, 'the full world returns bit for bit before unpausing');
    t.diagnostic(`${size} world bytes restored exactly`);
    const different = restored.flatMap((v, i) => v === beforeHome[i] ? [] : [i]);
    // The paint at time zero reports the duration of that paint, and carries no simulated time.
    assert.deepEqual(different.filter((i) => i !== 1), [], 'the kept voyage comes back bit for bit');
    t.diagnostic(`${different.length} view words changed on restore (word 1 is frame duration)`);
    await it.until('the voyage carries on', (s) => s.time > read(beforeHome).time + .1);
    await heldUntil(it, h, 'up', (s) => s.fold < .05 && s.depth === 0);
    await h.swap(); const outside = await it.until('outside the ship', (s) => s.eye_mode > .95);
    await h.look((s) => Math.abs(s.look[0] - outside.look[0]) > .07);
    await h.swap(); await it.until('back at the wheel', (s) => s.eye_mode < .05);

    await it.pose('closing');
    // Start near the last light, then let the packed game itself run through it.
    await frame.evaluate(() => { for (let i = 0; i < 165; i++) meter.e.ocean_frame(meter.at, 1, 4 / 60); });
    await it.until('the end goes black', (s) => s.beat === 9 && s.beat_part === 1, 35_000);
    const atEnd = (await it.now()).time;
    await it.until('time goes on behind the last black', (s) => s.time > atEnd + .2);
    assert.equal(await frame.locator('#black').evaluate((it) => getComputedStyle(it).opacity), '1');
    await h.pause(true); await it.mode('paused');
    await h.select('Main menu', 'home'); await it.mode('title'); await it.clear();
    assert.deepEqual(await frame.locator('#menu button:visible').allTextContents(), ['Set sail', 'Settings', 'Controls']);
    await h.select('Set sail', 'sail'); await it.mode('sailing'); await it.clear();
    const starts = await frame.evaluate(() => meter.starts);
    assert.equal(starts.length, 2);
    assert.deepEqual(opening(read(starts[1])), opening(first));
    assert.deepEqual(it.requests, [file]);
    assert.deepEqual(await frame.evaluate(() => [meter.locks, meter.storage, !!document.pointerLockElement]), [0, [], false]);
    assert.deepEqual(it.errors, []);
  });
});

test('interruption leaves one running voyage and releases the hands across scene changes', { timeout: 55_000 }, async (t) => {
  const { browser, file } = await fixture(t);
  const it = await visit(t, browser, file, { ...PHONE, fakePads: true });
  const { page, frame } = it, touch = await fingers(page);
  const cdp = await page.context().newCDPSession(page);
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize; };
  await it.mode('title'); await it.clear();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await touch.tap(await middle(it.button('Set sail')));
  await it.mode('sailing');
  assert.ok(await frame.locator('#dark').evaluate((e) => +getComputedStyle(e).opacity > 0));
  await page.keyboard.press('KeyP');
  await it.mode('paused');
  const duringLift = await it.bytes();
  await it.clear();
  assert.equal(await frame.getByRole('dialog', { name: 'Paused' }).count(), 1);
  assert.deepEqual(await it.bytes(), duringLift);
  await it.button('Resume').click(); await it.mode('sailing');
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // The same hint follows a pad, a mouse, a finger and then a key.
  const using = (name) => frame.locator(`html[data-hand="${name}"]`).waitFor({ state: 'attached' });
  const line = frame.locator('#line');
  await it.until('the steering hint appears', (s) => s.say === 1 && s.say_seen > .5);
  await push(it, PAD.x);
  await using('pad');
  await line.getByRole('img', { name: 'Left stick' }).waitFor();
  await page.mouse.click(410, 175); await using('keys');
  assert.deepEqual(await line.locator('kbd').allTextContents(), ['A', 'D']);
  await touch.tap([440, 150]); await using('touch');
  await line.getByRole('img', { name: 'Helm, steer and sail' }).waitFor();
  await page.keyboard.press('KeyP'); await it.mode('paused'); await using('keys');
  await page.keyboard.press('Escape'); await it.mode('sailing');
  assert.deepEqual(await line.locator('kbd').allTextContents(), ['A', 'D']);

  await pad(it, { axes: [1, 0, 0, 0] });
  await using('pad');
  await it.until('the first pad turns right', (s) => s.wheel > .4);
  await pad(it, { axes: [-1, 0, 0, 0] }, 1);
  await pad(it, null);
  await it.until('the second pad can take over when the first is unplugged', (s) => s.wheel < -.4);
  await pad(it, null, 1);
  await it.until('the wheel returns with both unplugged', (s) => Math.abs(s.wheel) < .15);
  await page.mouse.move(400, 180); await page.mouse.down(); await page.mouse.move(475, 160);
  await using('keys');
  await touch.down(3, [440, 150]); await using('touch');
  await touch.move(3, [500, 140]); await touch.up(3);
  await page.mouse.up();
  await glass(it, 'helm').waitFor();
  await page.keyboard.down('KeyD');
  await using('keys');
  await it.until('a live key turns the wheel', (s) => s.wheel > .4);
  await frame.evaluate(() => dispatchEvent(new Event('blur')));
  await it.until('blur releases a key before it comes up', (s) => Math.abs(s.wheel) < .15);
  await page.keyboard.up('KeyD');

  await pad(it, {});
  await pad(it, { down: [PAD.start], axes: [1, 0, .8, 0] });
  await it.mode('paused');
  const held = await it.bytes();
  await it.beat(4);
  assert.deepEqual(await it.bytes(), held);
  await pad(it, {});
  // Unplug the stick during menu navigation. Focus has to stay where it landed.
  await pad(it, { axes: [0, 1, 0, 0] });
  await focus(it, 'settings');
  await pad(it, null);
  await it.beat(4);
  await focus(it, 'settings');
  await page.keyboard.press('Escape');
  await it.mode('sailing');
  await frame.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const hidden = await it.bytes();
  await it.beat(5);
  assert.deepEqual(await it.bytes(), hidden);
  await frame.evaluate(() => {
    delete document.hidden; document.dispatchEvent(new Event('visibilitychange'));
  });
  await it.until('the clock carries on once visible', (s) => s.time > read(hidden).time);

  // Turn the screen with a thumb on the helm and two other fingers elsewhere on the glass.
  await touch.down(3, [440, 150]); await touch.move(3, [485, 130]);
  await glass(it, 'helm').waitFor();
  const [hx, hy] = await middle(glass(it, 'helm'));
  await touch.down(4, [hx, hy]); await touch.move(4, [hx + 58, hy]);
  await touch.down(5, await middle(glass(it, 'down')));
  await page.setViewportSize({ width: 390, height: 844 });
  await it.beat(3);
  assert.equal(await frame.locator('#glass button.held').count(), 0);
  await touch.cancel();
  await page.setViewportSize(PHONE.viewport);
  await it.beat(2);

  await page.keyboard.press('KeyP'); await it.mode('paused');
  await it.button('Settings').click();
  const [sx, sy] = await middle(row(it, 'Volume'));
  await touch.down(1, [sx, sy]); await touch.move(1, [sx - 35, sy]);
  await page.keyboard.press('Escape');
  await it.view('pause');
  await touch.up(1);
  await it.view('pause');
  assert.equal(await on(it), 'settings');

  // Losing the card while the game is stopped must still leave a paused voyage.
  const beforeLoss = await it.now();
  await frame.evaluate(() => {
    const canvas = document.querySelector('#ocean');
    meter.card = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
    canvas.addEventListener('webglcontextlost', () => { meter.lost = true; }, { once: true });
    canvas.addEventListener('webglcontextrestored', () => { meter.restored = true; }, { once: true });
    meter.card.loseContext();
  });
  await frame.waitForFunction(() => meter.lost);
  await frame.evaluate(() => meter.card.restoreContext());
  await frame.waitForFunction(() => meter.restored);
  await it.beat(2);
  assert.equal((await it.now()).time, beforeLoss.time);
  await it.mode('paused');
  const beforeResize = await frame.evaluate(() => meter.paints);
  await page.setViewportSize({ width: 852, height: 393 });
  await it.beat(3);
  assert.equal(await frame.evaluate(() => meter.paints), beforeResize + 1);
  assert.equal((await it.now()).time, beforeLoss.time);

  let before;
  for (let i = 0; i < 10; i++) {
    await it.button('Main menu').click();
    // Inputs during the dark hit both the destination and the scene that was left.
    if (i === 0) {
      await page.keyboard.press('Enter');
      await page.keyboard.press('Escape');
      await page.mouse.click(410, 180);
      await touch.tap([440, 150]);
      await pad(it, { down: [PAD.a, PAD.start] });
    }
    await it.mode('title');
    await pad(it, {});
    await it.clear();
    await it.button('Resume voyage').click();
    await it.mode('sailing');
    await it.clear();
    await page.keyboard.press('KeyP');
    await it.mode('paused');
    if (i === 0) before = await heap();
  }
  const after = await heap();
  const [peak, pending, same, starts, titles] = await frame.evaluate(() => [meter.peak, meter.pending, meter.memorySame, meter.starts.length, meter.titles]);
  t.diagnostic(`10 return trips, JS heap ${before} to ${after} bytes after collection`);
  assert.ok(after - before < 1_048_576, 'ten visits do not pile up retained JS objects');
  assert.deepEqual([peak, pending, same, starts, titles], [1, 1, true, 1, 11]);
  assert.deepEqual(it.errors, []);
});
