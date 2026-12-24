import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { PerspectiveCamera, Vector3 } from 'three';
import { soundProbe } from './audio.js';
import { fingers, fixture, LIMIT, middle, visit } from './voyage-browser.js';

const desk = [[1920, 1080], [2560, 1080], [1280, 800]];
const tablet = [[1024, 768], [768, 1024]];
const phones = [[844, 390], [667, 375], [390, 844], [360, 640], [568, 320], [600, 320], [375, 375], [667, 320, [0, 0, 0, 28]], [852, 393, [0, 47, 21, 47]]];
const shortLandscape = [[568, 244], [568, 272], [640, 290, [0, 0, 16, 0]], [480, 230]];
const SANDBOX = 'allow-scripts allow-forms allow-popups allow-downloads';

const view = (it, name) => it.frame.locator(`#menu [class="sheet ${name}"]`);
const currentMenu = (it) => it.frame.locator('#menu .sheet');
async function enter(it, name) {
  const button = it.button(name);
  await button.waitFor({ timeout: LIMIT });
  if (it.touch) await it.touch.tap(await middle(button)); else await button.click();
}

// The ship's center must still be in the live picture after the camera fits the new aspect.
function shipInPicture(s, width, height) {
  const view = new PerspectiveCamera(s.eye_fov * 180 / Math.PI, width / height, .12, 14_000);
  view.position.fromArray(s.eye_pos); view.quaternion.fromArray(s.eye_quat);
  const [x, y] = s.eye_shift;
  view.setViewOffset(width, height, -x * width, -y * height, width, height);
  view.updateMatrixWorld();
  const point = new Vector3(...s.ship_pos).project(view);
  return [point.x, point.y, point.z].every((v) => Math.abs(v) < 1);
}

async function layout(it, name, insets, phone, mobile) {
  return it.frame.evaluate(({ name, insets, phone, mobile }) => {
    const [top, right, bottom, left] = insets, notes = [], overlaps = (a, b) =>
      a.left < b.right - .5 && b.left < a.right - .5 && a.top < b.bottom - .5 && b.top < a.bottom - .5;
    const painted = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    const b = (e) => e.getBoundingClientRect();
    const label = (e) => (e.ariaLabel || e.innerText || e.dataset.thing || e.tagName).replace(/\s+/g, ' ');
    const inspect = (e, height = 0, width = 0) => {
      const r = b(e);
      if (r.left < left - .5 || r.top < top - .5 || r.right > innerWidth - right + .5 || r.bottom > innerHeight - bottom + .5) {
        notes.push(`${label(e)} outside the safe area (${[r.left, r.top, r.right, r.bottom].map(Math.round)})`);
      }
      if (r.height < height - .5 || r.width < width - .5) notes.push(`${label(e)} target is ${r.width.toFixed(1)}×${r.height.toFixed(1)}`);
      return r;
    };
    const sel = name === 'play' ? '#glass button' : '#menu .sheet :is(button,input,h1,dl .row)';
    const pieces = [...document.querySelectorAll(sel)].filter(painted), bounds = pieces.map((e) => inspect(e, e.matches('button,input') ? 44 : 0, e.matches('button,input') ? 44 : 0));
    if (!pieces.length && (name !== 'play' || mobile)) notes.push('no visible controls');
    for (let i = 0; i < bounds.length; i++) for (let j = 0; j < i; j++) {
      if (overlaps(bounds[i], bounds[j])) notes.push(`${label(pieces[i])} overlaps ${label(pieces[j])}`);
    }
    const words = [...document.querySelectorAll('#menu .sheet :is(button span, label span, dt, dd, b)')].filter(painted);
    if (name !== 'play') for (const e of words) {
      inspect(e);
      if (phone && parseFloat(getComputedStyle(e).fontSize) < 16) notes.push(`${label(e)} is ${getComputedStyle(e).fontSize}`);
    }
    for (const row of document.querySelectorAll('#menu .row')) {
      const [a, c] = row.children;
      if (painted(row) && a && c && overlaps(b(a), b(c))) notes.push(`${label(a)} overlaps its value`);
    }
    const canvas = b(document.querySelector('#ocean'));
    if (canvas.width !== innerWidth || canvas.height !== innerHeight) notes.push('canvas does not fill the viewport');
    if (scrollX || scrollY || document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) notes.push('page scrolls');
    return notes;
  }, { name, insets, phone, mobile });
}

test('the packed menus and touch controls fit the contract sizes', { timeout: 125_000 }, async (t) => {
  const { browser, file } = await fixture(t);
  const failures = [];
  for (const [sizes, dpr, mobile] of [[desk, 1, false], [tablet, 2, true], [phones, 3, true]]) {
    await t.test(`layout at ${dpr}×`, async (t) => {
      const [width, height] = sizes[0];
      const it = await visit(t, browser, file, { viewport: { width, height }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile });
      const { page, frame } = it;
      const cdp = await page.context().newCDPSession(page);
      if (mobile) it.touch = await fingers(page);
      const sample = async (name, screens = sizes) => {
        for (const [width, height, insets = [0, 0, 0, 0]] of screens) {
          const [top, right, bottom, left] = insets;
          if (sizes === phones) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, right, bottom, left } });
          await page.setViewportSize({ width, height });
          assert.equal(await frame.evaluate(() => devicePixelRatio), dpr);
          await it.beat(2);
          const issues = await layout(it, name, insets, sizes === phones, mobile);
          if (name === 'title' && !shipInPicture(await it.now(), width, height)) issues.push('ship center is outside the picture');
          if (issues.length) failures.push(`${width}×${height} ${name}: ${issues.join(', ')}`);
        }
      };
      await it.mode('title'); await it.clear();
      await sample('title');
      await enter(it, 'Settings'); await view(it, 'settings').waitFor();
      await sample('settings');
      await enter(it, 'Back'); await view(it, 'title').waitFor();
      await enter(it, 'Controls'); await view(it, 'controls').waitFor();
      await sample('controls');
      await enter(it, 'Back'); await view(it, 'title').waitFor();
      await enter(it, 'Set sail'); await it.mode('sailing'); await it.clear();
      if (mobile) {
        await it.pose('helm');
        await frame.locator('#glass [data-does="up"]').waitFor();
        await sample('play');
        await it.touch.tap(await middle(frame.getByRole('button', { name: 'Pause voyage' })));
      } else {
        await sample('play');
        await page.keyboard.press('Escape');
      }
      await it.mode('paused');
      await sample('pause');

      if (sizes === phones) for (const size of shortLandscape) {
        const sampleHere = (name) => sample(name, [size]);
        const checkSubmenus = async (from) => {
          for (const [entry, name] of [['Settings', 'settings'], ['Controls', 'controls']]) {
            await enter(it, entry); await it.view(name); await sampleHere(name);
            await enter(it, 'Back'); await it.view(from);
          }
        };
        await enter(it, 'Main menu'); await it.mode('title'); await it.clear();
        await sampleHere('title');
        await checkSubmenus('title');
        await enter(it, 'Resume voyage'); await it.mode('sailing'); await it.clear();
        await sampleHere('play');
        await it.touch.tap(await middle(frame.getByRole('button', { name: 'Pause voyage' })));
        await it.mode('paused'); await sampleHere('pause');
        await checkSubmenus('pause');
      }
      assert.deepEqual(it.errors, []);
    });
  }
  assert.deepEqual(failures, []);
});

test('screen reader order, ranges, switches and keyboard focus in each menu', { timeout: 35_000 }, async (t) => {
  const { browser, file } = await fixture(t), it = await visit(t, browser, file, { init: soundProbe });
  const { page, frame } = it, snapshot = () => currentMenu(it).ariaSnapshot();
  const back = () => page.keyboard.press('Escape');
  await it.mode('title'); await it.clear();
  assert.match(await snapshot(), /heading "Blood Vessel".*\n.*button "Set sail"\n.*button "Settings"\n.*button "Controls"/);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await frame.evaluate(() => document.activeElement?.textContent), 'Controls');
  await page.keyboard.press('Tab');
  assert.equal(await frame.evaluate(() => document.activeElement?.textContent), 'Set sail');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await it.view('settings');
  const settings = await snapshot();
  assert.match(settings, /heading "Settings"/);
  const settingsRoles = settings.split('\n').filter((s) => /slider |switch |button /.test(s));
  assert.deepEqual(settingsRoles.map((s) => s.match(/"([^"]+)"/)?.[1]), ['Volume', 'Look sensitivity', 'Invert horizontal', 'Invert vertical', 'Reduce motion', 'Back']);
  assert.match(settingsRoles[0], /: "100"/); assert.match(settingsRoles[1], /: "50"/);
  assert.match(settingsRoles[4], /\[checked\]/);
  const volume = frame.getByRole('slider', { name: 'Volume' });
  const master = () => frame.evaluate(() => heard.target(heard.master()));
  await frame.waitForFunction(() => heard.contexts[0]?.context.state === 'running', null, { timeout: LIMIT });
  await page.keyboard.press('ArrowLeft');
  assert.equal(await volume.inputValue(), '95');
  const level = await master();
  assert.ok(level > 0 && level < 1);
  await page.keyboard.press('KeyM');
  assert.equal(await volume.inputValue(), '0'); assert.equal(await master(), 0);
  await page.keyboard.press('KeyM');
  assert.equal(await volume.inputValue(), '95'); assert.equal(await master(), level);
  await page.keyboard.press('KeyM');
  await page.keyboard.press('ArrowRight');
  assert.equal(await volume.inputValue(), '5'); assert.ok(await master() > 0);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await frame.evaluate(() => document.activeElement?.textContent), 'Back');
  await back();
  assert.equal(await frame.evaluate(() => document.activeElement?.textContent), 'Settings');
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await it.view('controls');
  assert.match(await snapshot(), /heading "Controls"[\s\S]*Steer[\s\S]*Trim sails[\s\S]*Look and aim[\s\S]*Harpoon[\s\S]*Dive \/ Rise[\s\S]*Change view[\s\S]*Pause[\s\S]*Mute sound[\s\S]*button "Back"/);
  await page.keyboard.press('Tab');
  assert.equal(await frame.evaluate(() => document.activeElement?.textContent), 'Back');
  await back();
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await it.mode('sailing'); await it.clear();
  await page.keyboard.press('KeyP'); await it.mode('paused');
  assert.match(await snapshot(), /dialog "Paused"[\s\S]*heading "Paused"[\s\S]*button "Resume"\n.*button "Settings"\n.*button "Controls"\n.*button "Main menu"/);
  await page.keyboard.press('Shift+Tab');
  assert.equal(await frame.evaluate(() => document.activeElement?.textContent), 'Main menu');
  await page.keyboard.press('Tab');
  assert.equal(await frame.evaluate(() => document.activeElement?.textContent), 'Resume');
  await back(); await it.mode('sailing');
  assert.equal(await frame.evaluate(() => document.activeElement?.id), 'ocean');
  assert.deepEqual(it.errors, []);
});

test('the packed game works with the viewer sandbox and when the frame forbids pads', { timeout: 50_000 }, async (t) => {
  const { browser, made, room } = await fixture(t);
  const srcdoc = made.page.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  for (const forbid of [false, true]) await t.test(forbid ? 'pads forbidden' : 'opaque origin', async (t) => {
    const wrapper = join(room, 'viewer.html');
    const policy = forbid ? ` allow="gamepad 'none'"` : '';
    writeFileSync(wrapper, `<!doctype html><iframe sandbox="${SANDBOX}"${policy} width="790" height="370" srcdoc="${srcdoc}"></iframe>`);
    const url = pathToFileURL(wrapper).href;
    const it = await visit(t, browser, url, { inner: true });
    const origin = await it.frame.evaluate(() => window.origin);
    assert.equal(origin, 'null');
    await it.mode('title'); await it.clear();
    if (forbid) assert.equal(await it.frame.evaluate(() => document.featurePolicy.allowsFeature('gamepad')), false);
    await enter(it, 'Set sail'); await it.mode('sailing'); await it.clear();
    await it.page.keyboard.press('Escape'); await it.mode('paused');
    assert.deepEqual(await it.frame.evaluate(() => [meter.locks, meter.storage]), [0, []]);
    assert.deepEqual(it.requests, [url]);
    assert.deepEqual(it.errors.filter((message) => !forbid || !message.includes('gamepad is not allowed')), []);
  });
});
