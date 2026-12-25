// What fires the harpoon and what does not: F, the click told from the pan by shapes that hands really make, and no shot that comes later than it was asked for.
// The time of an event is part of its shape, so the shapes are played into the packed page with times of their own.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { follow } from '../web/hands/feel.js';
import { open } from '../web/sim.js';
import { HANDS, LINES } from '../web/ui/words.js';
import { fingers, fixture, LIMIT, middle, pad, visit } from './voyage-browser.js';

/** Each is rows of milliseconds, x and y from where the button went down, the last being where it comes up, and whether it fires. */
const SHAPES = {
  'a clean click': [[[80, 0, 0]], 1],
  'a slow click': [[[900, 0, 0]], 1],
  'a slow click that trembles': [[[200, 2, 1], [700, -2, 2], [1200, 3, 0]], 1],
  'a jittery click': [[[20, 3, 2], [50, 5, 4], [90, 6, 3]], 1],
  'a jittery click that comes back': [[[20, 5, 0], [50, -3, 2], [90, 1, 0]], 1],
  'a slow start of a pan': [[[400, 1, 0], [600, 3, 0], [800, 6, 0], [900, 7, 0]], 0],
  'a slow pan': [[[300, 6, 0], [600, 40, 5], [1000, 120, 20]], 0],
  'a quick flick': [[[15, 6, 0], [40, 18, 2], [70, 30, 4]], 0],
  'the shortest quick pan': [[[30, 5, 0], [60, 9, 0]], 0],
  'a quick pan back to where it began': [[[40, 12, 0], [90, 25, 0], [150, 8, 0], [200, 0, 0]], 0],
  'a slow pan back to where it began': [[[300, 60, 0], [900, 0, 0]], 0],
};

/** Runs after the probe: counts what the hands ask of Blood. */
function count() {
  const real = WebAssembly.instantiate;
  window.asked = { shots: 0, looks: [], keys: [] };
  WebAssembly.instantiate = async (...args) => {
    const { module, instance } = await real.apply(WebAssembly, args), e = instance.exports;
    if (!e.ocean_view) return { module, instance };
    return { module, instance: { exports: {
      ...e, ocean_click(...a) { asked.shots++; return e.ocean_click(...a); }, ocean_look(at, n, x, y) { asked.looks.push([x, y]); return e.ocean_look(at, n, x, y); },
      ocean_key(at, n, which, down) { asked.keys[which] = down; return e.ocean_key(at, n, which, down); },
    } } };
  };
  /** Plays rows of [type, milliseconds, x, y, more] in one go. */
  window.play = (rows) => {
    const canvas = document.querySelector('#ocean');
    for (const [type, time, x = 0, y = 0, more = {}] of rows) {
      const key = type.startsWith('key'), up = type === 'pointerup';
      const e = key ? new KeyboardEvent(type, { bubbles: true, cancelable: true, code: 'KeyF', key: 'f', ...more })
        : new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: up ? 0 : 1, clientX: 400 + x, clientY: 200 + y, ...more });
      Object.defineProperty(e, 'timeStamp', { value: 1000 + time });
      (type === 'blur' ? window : canvas).dispatchEvent(type === 'blur' ? new Event('blur') : e);
    }
  };
}

async function sailing(t, options = {}) {
  const { browser, file } = await fixture(t), it = await visit(t, browser, file, { init: count, ...options });
  it.asked = () => it.frame.evaluate(() => { const was = structuredClone(asked); asked.shots = 0; asked.looks.length = 0; return was; });
  it.play = (...rows) => it.frame.evaluate((rows) => play(rows), rows);
  await it.clear();
  return it;
}
async function sail(it) { const set = it.button('Set sail'); if (it.hand) await it.hand.tap(await middle(set)); else await set.click(); await it.mode('sailing'); await it.clear(); await it.until('time goes by', (s) => s.time > .3); await it.asked(); }
const press = (rows) => [['pointerdown', 0], ...rows.map(([ms, x, y]) => ['pointermove', ms, x, y]), ['pointerup', rows.at(-1)[0] + 5, ...rows.at(-1).slice(1)]];

test('a click is told from a pan by how far it got and how long it took', () => {
  const at = ([ms, x, y]) => ({ clientX: x, clientY: y, timeStamp: ms });
  for (const [name, [rows, fires]] of Object.entries(SHAPES)) {
    const path = follow(at([0, 0, 0]), 4);
    for (const row of rows) path.move(at(row));
    assert.equal(path.click(at(rows.at(-1))), !!fires, name);
  }
});

test('the words name F, and a click beside it in the controls', () => {
  assert.deepEqual([LINES[7].keys, LINES[9].keys], [[['F'], 'Fire harpoon'], [['F'], 'Throw them a line']]);
  assert.deepEqual(HANDS.find(([does]) => does === 'Harpoon')[1].keys, ['F / Click']);
});

test('Blood: two presses are two shots, one a moment too early waits, and what is dropped never comes', async () => {
  const sim = await open(await readFile(new URL('../web/ocean.wasm', import.meta.url))), go = (seconds) => { for (let i = 0; i < seconds * 60; i++) sim.frame(1 / 60); return sim.state.cue_harpoon; };
  assert.equal(go(1), 0);
  sim.click(); sim.click(); assert.equal(go(4), 2, 'two quick presses, two guns, and no third shot');
  sim.click(); sim.click(); assert.equal(go(1.3), 4);
  sim.click(); assert.equal(go(.6), 5, 'a moment before the gun is ready it still counts');
  go(3); sim.click(); sim.click(); assert.equal(go(1.3), 7);
  sim.click(); go(.05); sim.key(8, 0); assert.equal(go(3), 7, 'one that waited for a gun is dropped');
  sim.click(); sim.click(); sim.key(8, 0); assert.equal(go(3), 7, 'and so are those no step has seen');
  sim.click(); assert.equal(go(.1), 8, 'the next press fires as ever');
});

test('F fires once for each press, and only while she sails', { timeout: 120_000 }, async (t) => {
  const it = await sailing(t), { page } = it, F = ['keydown', 0];
  const shots = async (what, many, ...rows) => { await it.play(...rows); assert.equal((await it.asked()).shots, many, what); };
  await shots('in the title', 0, F);
  await sail(it);
  const was = (await it.now()).cue_harpoon;
  await page.keyboard.press('KeyF'); await it.until('it fires', (s) => s.cue_harpoon === was + 1);
  await page.keyboard.down('KeyF'); for (let i = 0; i < 4; i++) await page.keyboard.down('KeyF'); await page.keyboard.up('KeyF');
  assert.equal((await it.asked()).shots, 2, 'held down it is one shot');
  for (const held of ['ctrlKey', 'metaKey', 'altKey']) await shots(held, 0, ['keydown', 0, 0, 0, { [held]: true }]);
  await shots('with Shift', 1, ['keydown', 0, 0, 0, { shiftKey: true, key: 'F' }]);
  await shots('F and a click together', 2, ['pointerdown', 0], F, ['pointerup', 80]);

  // The same pan with and without F in the middle of it.
  const pan = [['pointerdown', 0], ['pointermove', 20, 9, 2], ['pointermove', 40, 40, -6], ['pointermove', 60, 90, -30], ['pointerup', 80, 90, -30]];
  await it.play(...pan); const plain = await it.asked();
  await it.play(...pan.slice(0, 3), F, ['keyup', 45], ...pan.slice(3)); const fired = await it.asked();
  assert.ok(plain.looks.length > 2); assert.deepEqual(fired.looks, plain.looks, 'the pan goes on as if nothing had been');
  assert.deepEqual([plain.shots, fired.shots], [0, 1]);

  await page.keyboard.press('Escape'); await it.mode('paused');
  await shots('paused', 0, F);
  await page.keyboard.down('KeyF'); await page.keyboard.press('Escape'); await it.mode('sailing');
  await page.keyboard.down('KeyF'); assert.equal((await it.asked()).shots, 0, 'held since the pause'); await page.keyboard.up('KeyF');
  // Set sail and F at once: the change of scene hears nothing.
  await page.keyboard.press('Escape'); await it.mode('paused'); await it.button('Main menu').click(); await it.mode('title'); await it.clear(); await it.asked();
  await it.frame.evaluate(() => { [...document.querySelectorAll('#menu button')].find((b) => b.textContent.includes('Resume voyage')).click(); play([['keydown', 0]]); });
  assert.equal((await it.asked()).shots, 0, 'between two scenes');
  assert.deepEqual(it.errors, []);
});

test('the mouse fires for every click and for no pan, and nothing that was cut short', { timeout: 120_000 }, async (t) => {
  const it = await sailing(t), { page } = it;
  await sail(it);
  for (const [name, [rows, fires]] of Object.entries(SHAPES)) { await it.play(...press(rows)); const { shots, keys } = await it.asked(); assert.deepEqual([shots, keys[7]], [fires, 0], name); }
  // The browser's own mouse, held for longer than a quick click.
  await page.mouse.move(400, 200); await page.mouse.down(); await page.mouse.move(402, 201); await new Promise((done) => setTimeout(done, 600)); await page.mouse.up();
  assert.equal((await it.asked()).shots, 1);
  const down = ['pointerdown', 0], up = ['pointerup', 90], moved = (buttons, button = -1) => ['pointermove', 40, 0, 0, { buttons, button }];
  for (const [name, ...rows] of [
    ['another button joins', down, moved(3, 2), moved(1, 2), up],
    ['the main one comes up first', down, moved(3, 2), moved(2, 0), ['pointerup', 90, 0, 0, { button: 2 }]],
    ['its end was never told', down, moved(0), up],
    ['a cancel', down, ['pointercancel', 40], up],
    ['lost capture', down, ['lostpointercapture', 40], up],
    ['a lost window', down, ['blur', 40], up],
    ['let go outside the window', ['pointerdown', 0, -398, 0], ['pointerup', 80, -402, 0]],
    ['the right button', ['pointerdown', 0, 0, 0, { button: 2, buttons: 2 }], ['pointerup', 80, 0, 0, { button: 2 }]],
  ]) { await it.play(...rows); const { shots, keys } = await it.asked(); assert.deepEqual([shots, keys[7]], [0, 0], name); }
  // Pause in the middle of a press, and it comes up after the pause is over.
  await it.play(down, ['keydown', 20, 0, 0, { code: 'Escape', key: 'Escape' }]); await it.mode('paused'); await it.button('Resume').click(); await it.mode('sailing');
  await it.asked(); await it.play(up); assert.equal((await it.asked()).shots, 0, 'pressed before the pause');
  // Asked for in the last moment before the window is lost, or before a pause.
  const after = async (what, was) => { const { time } = await it.now(), s = await it.until('time goes by', (s) => s.time > time + .7); assert.equal(s.cue_harpoon, was, what); };
  const { time } = await it.now(), { cue_harpoon } = await it.until('the guns are ready', (s) => s.time > time + 2);
  await it.play(['keydown', 0], ['blur', 5]); await after('a lost window drops it', cue_harpoon);
  await it.play(['keydown', 0], ['keydown', 5, 0, 0, { code: 'Escape', key: 'Escape' }]); await it.mode('paused'); await it.button('Resume').click(); await it.mode('sailing'); await after('a pause drops it', cue_harpoon);
  await it.play(down, up); assert.equal((await it.asked()).shots, 3, 'and the next click is a click');
  assert.deepEqual(it.errors, []);
});

test('F shows the words for keys, and fingers and pads fire as they do', { timeout: 120_000 }, async (t) => {
  const it = await sailing(t, { hasTouch: true, isMobile: true, fakePads: true }), { page, frame } = it, hand = it.hand = await fingers(page), glass = frame.locator('#glass');
  await sail(it); await glass.waitFor({ timeout: LIMIT }); await it.asked();
  // One steers, one looks and the third is on the harpoon: one shot, at touch down.
  const [hx, hy] = await middle(frame.locator('#glass [data-does=helm]')), fire = await middle(frame.locator('#glass [data-does=fire]'));
  await hand.down(1, [hx, hy]); await hand.move(1, [hx + 40, hy]); await hand.down(2, [420, 120]); await hand.move(2, [470, 120]); await hand.down(3, fire);
  assert.equal((await it.asked()).shots, 1); await hand.up(3); await hand.up(2); await hand.up(1); assert.equal((await it.asked()).shots, 0);
  const touch = { pointerId: 9, pointerType: 'touch' }, tap = (ms, x = 0) => it.play(['pointerdown', 0, 0, 0, touch], ['pointermove', ms - 1, x, 0, touch], ['pointerup', ms, x, 0, touch]);
  for (const [ms, x, fires] of [[90, 0, 1], [90, 8, 1], [90, 14, 0], [900, 0, 0]]) { await tap(ms, x); assert.equal((await it.asked()).shots, fires, `a finger for ${ms} ms and ${x} px`); }
  await pad(it, { down: [7] }); await pad(it, {}); assert.equal((await it.asked()).shots, 1);
  assert.equal(await frame.evaluate(() => document.documentElement.dataset.hand), 'pad');
  await page.keyboard.press('KeyF'); assert.equal(await frame.evaluate(() => document.documentElement.dataset.hand), 'keys'); await glass.waitFor({ state: 'hidden' });
  // The short line as a screen reader hears it: the key, then what it does.
  // The shot is over before the rescue begins, or it would count as the first line thrown.
  const { time } = await it.now(); await it.until('the shot has been taken', (s) => s.time > time + .7);
  await it.pose('rescue'); await it.until('the line is said', (s) => s.say === 9);
  const line = frame.locator('#line'); await frame.waitForFunction(() => /line/.test(document.querySelector('#line').textContent));
  assert.equal(await line.getAttribute('aria-live'), 'polite'); assert.deepEqual((await line.innerText()).split(/\n+/), ['F', 'Throw them a line']);
  assert.deepEqual(it.errors, []);
});
