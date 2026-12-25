import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { launch } from '../tools/browser.mjs';
import { pack } from '../tools/pack.mjs';
import { state } from '../web/state.js';
import { peek, seen } from './ocean.js';

let made, room, file, browser, host, home, held;
const limit = { timeout: 60_000 };
const hash = (text) => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";
const html = { 'Content-Type': 'text/html; charset=utf-8' };

before(async () => {
  made = await pack();
  room = mkdtempSync(join(tmpdir(), 'blood-vessel-gauge-'));
  file = pathToFileURL(join(room, 'index.html')).href;
  writeFileSync(new URL(file), made.page);
  browser = await launch();
  host = createServer((req, res) => {
    res.writeHead(200, { ...html, 'Content-Security-Policy': made.policy });
    if (req.url === '/slow') {
      held = res;
      res.write(made.page.slice(0, made.page.indexOf('<noscript>')));
    } else res.end(made.page);
  });
  await new Promise((done) => host.listen(0, '127.0.0.1', done));
  home = `http://127.0.0.1:${host.address().port}`;
});
after(async () => {
  held?.end(); await browser?.close(); host?.close();
  if (room) rmSync(room, { recursive: true, force: true });
});

function audit() {
  const view = window.gaugeAudit = { values: [], frames: [], storage: [], steps: [], picture: false, returns: 0 };
  const keep = WebAssembly.instantiate;
  WebAssembly.instantiate = async (...args) => {
    const made = await keep.apply(WebAssembly, args);
    window.doors = made.instance.exports;
    return made;
  };
  const read = WebGL2RenderingContext.prototype.readPixels;
  WebGL2RenderingContext.prototype.readPixels = function (x, y, w, h, ...args) {
    const result = read.call(this, x, y, w, h, ...args);
    if (!view.picture && w === 1 && h === 1 && this.canvas.id === 'ocean' && !this.getParameter(this.FRAMEBUFFER_BINDING)) {
      const pixel = new Uint8Array(4);
      read.call(this, this.drawingBufferWidth >> 1, this.drawingBufferHeight >> 1, 1, 1, this.RGBA, this.UNSIGNED_BYTE, pixel);
      view.picture = pixel[0] + pixel[1] + pixel[2] > 0;
    }
    return result;
  };
  const set = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function (name, value) {
    if (name === 'aria-valuenow' && this.closest('#loading')) view.values.push(Number(value));
    return set.call(this, name, value);
  };
  for (const [object, name] of [[window, 'localStorage'], [window, 'sessionStorage'], [window, 'indexedDB'], [window, 'caches'], [Document.prototype, 'cookie']]) {
    const access = Object.getOwnPropertyDescriptor(object, name);
    if (access?.get) Object.defineProperty(object, name, { ...access, get() { view.storage.push(name); return access.get.call(this); } });
  }
  const cookie = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
  Object.defineProperty(Document.prototype, 'cookie', { ...cookie, set(value) { view.storage.push('cookie'); cookie.set.call(this, value); } });

  let gone = false;
  new MutationObserver((changes) => {
    for (const change of changes) {
      if ([...change.removedNodes].some((node) => node.id === 'loading')) gone = true;
      if (gone) view.returns += [...change.addedNodes].filter((node) => node.id === 'loading' || node.querySelector?.('#loading')).length;
    }
    const loading = document.querySelector('#loading'), menu = document.querySelector('#menu');
    if (!view.lift && loading?.style.opacity === '0') {
      const ids = [...document.querySelectorAll('svg [id], svg[id]')].map((it) => it.id);
      view.lift = { value: Number(loading.querySelector('[role=progressbar]').getAttribute('aria-valuenow')), picture: view.picture, menu: menu.classList.contains('open'),
        hiddenFromReader: loading.getAttribute('aria-hidden') === 'true', duplicates: ids.filter((id, i) => ids.indexOf(id) !== i) };
    }
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['style'], childList: true });

  const sample = (time) => {
    const loading = document.querySelector('#loading');
    if (loading?.style.opacity === '0' || (!loading && view.frames.length)) return;
    const fill = loading?.querySelector('.liquid');
    if (fill) {
      const value = Number(loading.querySelector('[role=progressbar]').getAttribute('aria-valuenow'));
      const x = new DOMMatrixReadOnly(getComputedStyle(fill).transform).m41;
      view.frames.push({ time, value, x });
    }
    requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
}

async function visit(t, options) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, ...options });
  t.after(() => page.close());
  const asked = [], wrong = [];
  page.on('request', (req) => asked.push(req.url()));
  page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); });
  page.on('pageerror', (e) => wrong.push(e.message));
  // Keep the order: peek uses the same instance whose game doors the audit holds.
  await page.addInitScript({ content: `(${audit})(); (${peek})();` });
  return { page, asked, wrong };
}
const bar = (page) => page.getByRole('progressbar');
const sail = (page) => page.getByRole('button', { name: 'Set sail' });
const mode = (page, name) => page.waitForFunction((name) => document.documentElement.dataset.mode === name, name, { ...limit, polling: 50 });
const clear = (page) => page.locator('#loading').waitFor({ state: 'detached', ...limit });
const opened = async (page) => { await sail(page).waitFor(limit); await clear(page); };
const absent = async (page) => {
  assert.equal(await page.locator('#loading').count(), 0);
  assert.equal(await page.evaluate(() => gaugeAudit.returns), 0);
};

async function bloodEdge(page) {
  const png = await page.locator('#loading .tube').screenshot({ ...limit, scale: 'css' });
  return page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
    const pic = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const { width, height } = pic;
    const ctx = new OffscreenCanvas(width, height).getContext('2d');
    ctx.drawImage(pic, 0, 0); pic.close();
    const { data } = ctx.getImageData(0, 2, width, height - 4);
    let edge = -1;
    for (let i = 0; i < data.length; i += 4) {
      const [red, green, blue] = data.subarray(i, i + 3);
      if (red > 100 && red > green * 1.5 && red > blue * 1.5) edge = Math.max(edge, i / 4 % width);
    }
    return edge;
  }, png.toString('base64'));
}

test('on a slow line the gauge paints before the script, moves while Blood is held, and leaves with the title', async (t) => {
  const { page, asked, wrong } = await visit(t);
  const url = home + '/slow', scripts = made.page.indexOf('<noscript>'), blood = made.page.indexOf('<script type="application/wasm"');
  assert.ok(scripts > 0 && blood > scripts);
  await page.goto(url, { waitUntil: 'commit', ...limit });
  await bar(page).waitFor(limit);
  await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length, null, limit);
  assert.equal(await bar(page).count(), 1);
  assert.match(await page.locator('body').ariaSnapshot(), /progressbar "Loading Blood Vessel"/);
  assert.equal(await bar(page).getAttribute('aria-valuemin'), '0');
  assert.equal(await bar(page).getAttribute('aria-valuemax'), '100');
  assert.equal(await bar(page).getAttribute('aria-valuenow'), '0');
  assert.equal(await sail(page).count(), 0);
  const empty = await bloodEdge(page);
  assert.ok(empty >= 0, 'the empty tube shows the ruby head');

  held.write(made.page.slice(scripts, blood));
  await page.waitForFunction(() => {
    const [first, ...rest] = gaugeAudit.frames;
    return first && rest.some((frame) => frame.value > 0 && frame.x - first.x > 2);
  }, null, limit);
  const stands = await bar(page).getAttribute('aria-valuenow');
  assert.ok(await bloodEdge(page) > empty, 'the head is painted farther into the tube');
  const heldFrame = await page.evaluate(() => gaugeAudit.frames.at(-1));
  assert.equal(await bar(page).getAttribute('aria-valuenow'), stands);
  assert.equal(await page.locator('#blood').count(), 0);
  assert.equal(await sail(page).count(), 0);

  held.end(made.page.slice(blood));
  await opened(page);
  const { values, frames, lift } = await page.evaluate(() => gaugeAudit);
  assert.ok(values.every((n, i) => Number.isInteger(n) && n >= 0 && n <= 100 && (i === 0 || n >= values[i - 1])));
  assert.ok(new Set(values.filter((n) => n > 0 && n < 100)).size >= 3);
  assert.ok(frames.some((frame) => frame.value > Number(stands) && frame.value < 100 && frame.time > heldFrame.time && frame.x > heldFrame.x + 1),
    'more progress changes the fill in a later frame');
  assert.deepEqual(lift, { value: 100, picture: true, menu: true, hiddenFromReader: true, duplicates: [] });
  assert.equal(await bar(page).count(), 0);
  assert.equal(state(await seen(page)).title, 1);
  assert.deepEqual(asked, [url]);
  assert.deepEqual(wrong, []);

  await sail(page).click(); await mode(page, 'sailing'); await absent(page);
  await page.keyboard.press('Escape'); await mode(page, 'paused'); await absent(page);
  await page.getByRole('button', { name: 'Main menu' }).click();
  await mode(page, 'title'); await absent(page);
  await page.getByRole('button', { name: 'Resume voyage' }).click(); await mode(page, 'sailing');
  // Open the end of the voyage so the title offers Set sail a second time.
  await page.evaluate(() => {
    const { at } = window.seen;
    doors.ocean_pose(at, 1, 12);
    for (let i = 0; i < 220; i++) doors.ocean_frame(at, 1, 4 / 60);
  });
  const end = state(await seen(page));
  assert.ok(end.beat === 9 && end.beat_part >= 1);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Main menu' }).click(); await mode(page, 'title'); await absent(page);
  await sail(page).click(); await mode(page, 'sailing'); await absent(page);
  assert.deepEqual(wrong, []);
});

test('with less movement the fill has no transition and the shine has no animation', async (t) => {
  const { page } = await visit(t, { reducedMotion: 'reduce' });
  await page.goto(home + '/slow', { waitUntil: 'commit', ...limit });
  t.after(() => held?.end());
  await bar(page).waitFor(limit);
  const looks = await page.locator('#loading').evaluate((it) => [
    getComputedStyle(it.querySelector('.liquid')).transitionProperty,
    getComputedStyle(it.querySelector('.shine'), '::after').animationName,
  ]);
  assert.deepEqual(looks, ['none', 'none']);
});

test('with scripts off the plain line is visible and the gauge is hidden', async (t) => {
  const { page } = await visit(t, { javaScriptEnabled: false });
  await page.goto(file);
  const line = page.locator('noscript .plain');
  assert.ok(await line.isVisible());
  assert.equal(await line.innerText(), 'This ocean needs JavaScript.');
  assert.equal(await page.locator('#loading').isVisible(), false);
  assert.equal(await bar(page).count(), 0);
});

test('without WebGL2 the gauge gives way to one readable alert and the console gets the error', async (t) => {
  const { page, wrong } = await visit(t);
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : getContext.call(this, kind, ...args);
    };
  });
  await page.goto(file);
  const alert = page.getByRole('alert');
  await alert.waitFor(limit);
  assert.equal(await alert.count(), 1);
  assert.equal(await alert.getAttribute('id'), 'failed');
  assert.match(await alert.innerText(), /ocean could not open/i);
  await absent(page);
  assert.ok(wrong.some((message) => /WebGL/i.test(message)));
});

test('a page hidden before its first frame still opens', async (t) => {
  const { page, wrong } = await visit(t);
  await page.addInitScript(() => {
    Object.defineProperty(document, 'hidden', { value: true });
    Object.defineProperty(document, 'visibilityState', { value: 'hidden' });
    window.requestAnimationFrame = () => 1;
  });
  await page.goto(file);
  await opened(page);
  assert.equal(state(await seen(page)).title, 1);
  assert.deepEqual(wrong, []);
});

for (const where of ['disk', 'HTTP']) test(`one file and one content policy from ${where}`, async (t) => {
  const { page, asked, wrong } = await visit(t);
  const url = where === 'disk' ? file : home + '/game';
  const response = await page.goto(url);
  await opened(page);
  assert.deepEqual(asked, [url]);
  assert.deepEqual(wrong, []);
  assert.deepEqual(await page.evaluate(() => gaugeAudit.storage), []);

  const policies = page.locator('meta[http-equiv="Content-Security-Policy"]');
  assert.equal(await policies.count(), 1);
  const policy = await policies.getAttribute('content');
  if (where === 'HTTP') assert.equal(await response.headerValue('content-security-policy'), policy);
  assert.doesNotMatch(policy, /unsafe-inline/);
  const rules = Object.fromEntries(policy.split('; ').map((line) => { const [name, ...sources] = line.split(' '); return [name, sources]; }));
  const script = page.locator('script[type="module"]'), style = page.locator('style');
  assert.equal(await script.count(), 1);
  assert.equal(await style.count(), 1);
  assert.deepEqual(rules['script-src'], [hash(await script.textContent()), "'wasm-unsafe-eval'"]);
  assert.deepEqual(rules['style-src'], [hash(await style.textContent())]);
});

test('the opening compass matches the title compass', async (t) => {
  const { page } = await visit(t);
  const take = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
  const art = readFileSync(new URL('../web/ui/art.js', import.meta.url), 'utf8');
  const [compass] = take.match(/<svg class="gem"[\s\S]*?<\/svg>/);
  // Draw both with the browser's parser, so spacing and attribute order do not affect the comparison.
  const { loading, title } = await page.evaluate(async ({ compass, art }) => {
    const template = document.createElement('template'); template.innerHTML = compass;
    const drawing = (svg) => [...svg.querySelectorAll('path, stop')].map((part) => Object.fromEntries([...part.attributes].map(({ name, value }) =>
      [name, value.replaceAll('url(#loading-', 'url(#')])));
    const url = URL.createObjectURL(new Blob([art], { type: 'text/javascript' }));
    try {
      const title = await import(url);
      return { loading: drawing(template.content.firstElementChild), title: drawing(title.compass()) };
    } finally { URL.revokeObjectURL(url); }
  }, { compass, art });
  assert.ok(loading.length > 0);
  assert.deepEqual(loading, title);
});

test('each named step is reported once and the steps weigh 100 in all', async (t) => {
  const { page } = await visit(t);
  const source = readFileSync(new URL('../web/ui/gauge.js', import.meta.url), 'utf8');
  const [, weights] = source.match(/export const STEPS = (\{[^}]+\});/);
  const steps = runInNewContext(`(${weights})`);
  assert.equal(Object.values(steps).reduce((a, b) => a + b, 0), 100);
  // Listen to the named calls in the packed script, which otherwise exposes only numbers.
  const [, script] = made.page.match(/<script type="module"[^>]*>([\s\S]+?)<\/script>/);
  const method = /\bdid\(([\w$]+)\)\{/g;
  assert.equal([...script.matchAll(method)].length, 1);
  const trace = script.replace(method, (start, name) => start + `window.gaugeAudit.steps.push(${name});`);
  const traced = join(room, 'steps.html');
  writeFileSync(traced, made.page.replace(script, () => trace).replace(hash(script), hash(trace)));
  await page.goto(pathToFileURL(traced).href);
  await opened(page);
  const names = await page.evaluate(() => gaugeAudit.steps);
  assert.equal(names[0], 'script');
  assert.equal(names.at(-1), 'picture');
  for (const name of Object.keys(steps)) assert.equal(names.filter((it) => it === name).length, 1, name);
});
