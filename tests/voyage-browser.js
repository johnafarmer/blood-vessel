// Drives the packed game through the browser. The probe reads Blood and the paint calls without changing the game's inputs or clock.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from '../tools/browser.mjs';
import { pack } from '../tools/pack.mjs';
import { POSES } from '../web/poses.js';
import { state } from '../web/state.js';

export const LIMIT = 25_000;
export const SEED = 7;

export function probe({ seed, fakePads }) {
  const meter = window.meter = {
    paints: 0, frames: 0, pending: 0, peak: 0, starts: [], titles: 0, memorySame: true,
    locks: 0, storage: [], pads: [null, null], polls: 0, restore: null, laps: [], sample: false,
  };
  Element.prototype.requestPointerLock = () => { meter.locks++; };
  for (const name of ['localStorage', 'sessionStorage', 'indexedDB', 'caches']) {
    const own = Object.getOwnPropertyDescriptor(window, name);
    if (own?.get) Object.defineProperty(window, name, { ...own, get() { meter.storage.push(name); return own.get.call(this); } });
  }
  const cookie = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie');
  if (cookie) Object.defineProperty(Document.prototype, 'cookie', {
    ...cookie, get() { meter.storage.push('get cookie'); return cookie.get.call(this); },
    set(value) { meter.storage.push('set cookie'); cookie.set.call(this, value); },
  });
  const random = crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues = (to) => {
    if (to instanceof Uint32Array && to.length === 1) { to[0] = seed << 8; return to; }
    return random(to);
  };
  if (fakePads) Object.defineProperty(navigator, 'getGamepads', { configurable: true, value() {
    meter.polls++;
    return meter.pads.map((pad, index) => pad && {
      index, id: `Test pad ${index}`, connected: true, mapping: 'standard', axes: pad.axes ?? [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, (_, i) => {
        const pressed = (pad.down ?? []).includes(i);
        return { pressed, touched: pressed, value: +pressed };
      }),
    });
  } });

  const schedule = requestAnimationFrame, cancel = cancelAnimationFrame, inFlight = new Map();
  window.requestAnimationFrame = (draw) => {
    const id = schedule.call(window, (now) => {
      inFlight.delete(id); meter.pending = inFlight.size;
      draw(now);
    });
    const same = [...inFlight.values()].filter((pending) => pending === draw).length;
    inFlight.set(id, draw); meter.pending = inFlight.size; meter.peak = Math.max(meter.peak, same + 1);
    return id;
  };
  window.cancelAnimationFrame = (id) => {
    inFlight.delete(id); meter.pending = inFlight.size;
    return cancel.call(window, id);
  };

  // The final pass is a triangle drawn to the canvas. Three may also draw to it while warming up.
  const gl = window.WebGL2RenderingContext?.prototype;
  if (!gl) return;
  const bind = gl.bindFramebuffer, draw = gl.drawArrays;
  const target = new WeakMap();
  gl.bindFramebuffer = function (kind, buffer) {
    if (kind === this.FRAMEBUFFER || kind === this.DRAW_FRAMEBUFFER) target.set(this, buffer);
    return bind.call(this, kind, buffer);
  };
  gl.drawArrays = function (...args) {
    if (this.canvas.id === 'ocean' && !target.get(this)) meter.paints++;
    return draw.apply(this, args);
  };

  const instantiate = WebAssembly.instantiate;
  let opening = false, before;
  WebAssembly.instantiate = async (...args) => {
    const { module, instance } = await instantiate.apply(WebAssembly, args), e = instance.exports;
    if (!e.ocean_view) return { module, instance };
    const snap = () => [...new Uint32Array(e.memory.buffer, meter.at, meter.long)];
    const exports = {
      ...e,
      blood_alloc(size, align) {
        const at = e.blood_alloc(size, align) >>> 0;
        Object.assign(meter, { at, size, long: e.ocean_view(), memory: e.memory, buffer: e.memory.buffer, e, snap });
        return at;
      },
      ocean_title(...args) { meter.titles++; return e.ocean_title(...args); },
      ocean_start(...args) { opening = true; return e.ocean_start(...args); },
      ocean_set(at, n, which, value) {
        const { kept, titleIndex } = meter;
        // The first setting reapplied after restore sees the saved world before unpausing it.
        if (meter.captureRestore && kept && !new Float32Array(e.memory.buffer, at, meter.long)[titleIndex]) {
          meter.sameVoyage = new Uint8Array(e.memory.buffer, at, meter.size).every((byte, i) => byte === kept[i]);
          meter.kept = null;
        }
        return e.ocean_set(at, n, which, value);
      },
      ocean_frame(at, n, seconds) {
        const took = e.ocean_frame(at, n, seconds);
        meter.frames++; meter.memorySame &&= meter.buffer === e.memory.buffer;
        if (opening) { opening = false; meter.starts.push(snap()); }
        if (meter.captureRestore && seconds === 0 && !new Float32Array(e.memory.buffer, at, meter.long)[meter.titleIndex]) {
          meter.restore = snap(); meter.captureRestore = false;
        }
        if (meter.sample) { const now = performance.now(); if (before) meter.laps.push(now - before); before = now; }
        else before = undefined;
        return took;
      },
    };
    return { module, instance: { exports } };
  };
}

export async function fixture(t) {
  const made = await pack(), room = mkdtempSync(join(tmpdir(), 'blood-vessel-voyages-')), browser = await launch();
  const file = pathToFileURL(join(room, 'index.html')).href;
  writeFileSync(new URL(file), made.page);
  t.after(async () => { await browser.close(); rmSync(room, { recursive: true, force: true }); });
  return { made, browser, file, room };
}

export async function visit(t, browser, file, { fakePads = false, inner, init, ...options } = {}) {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, reducedMotion: 'reduce', ...options });
  t.after(() => page.close());
  const errors = [], requests = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => requests.push(r.url()));
  await page.addInitScript(probe, { seed: SEED, fakePads });
  if (init) await page.addInitScript(init);
  await page.goto(file, { waitUntil: 'domcontentloaded', timeout: LIMIT });
  const inside = inner ? await (await page.locator('iframe').elementHandle()).contentFrame() : page.mainFrame();
  const beat = (n = 2) => inside.evaluate((count) => new Promise((resolve) => {
    const next = () => count-- ? requestAnimationFrame(next) : resolve();
    next();
  }), n);
  const bytes = () => inside.evaluate(() => meter.snap());
  const now = async () => read(await bytes());
  const until = async (label, condition, limit = LIMIT) => {
    const end = performance.now() + limit;
    do {
      const was = await now();
      if (condition(was)) return was;
      await beat(1);
    } while (performance.now() < end);
    assert.fail(label);
  };
  const button = (name) => inside.getByRole('button', { name, exact: true });
  const mode = (name) => inside.locator(`html[data-mode="${name}"]`).waitFor({ state: 'attached', timeout: LIMIT });
  const view = (name) => inside.locator(`#menu[data-view="${name}"]`).waitFor({ timeout: LIMIT });
  const clear = () => inside.waitForFunction(() => +getComputedStyle(document.querySelector('#dark')).opacity === 0, null, { timeout: LIMIT });
  const pose = (name) => inside.evaluate((n) => meter.e.ocean_pose(meter.at, 1, n), POSES[name].number);
  return { page, frame: inside, errors, requests, bytes, beat, now, until, button, mode, view, clear, pose };
}

export const read = (bits) => state(new Float32Array(Uint32Array.from(bits).buffer));

export async function middle(locator, across = .5) {
  await locator.waitFor({ timeout: LIMIT });
  const box = await locator.boundingBox({ timeout: LIMIT });
  assert.ok(box, `Off the screen: ${locator}`);
  return [box.x + box.width * across, box.y + box.height * .5];
}

export async function fingers(page) {
  const cdp = await page.context().newCDPSession(page), down = new Map();
  const send = (type, points) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: [...points].map(([id, [x, y]]) => ({ id, x, y })),
  });
  return {
    async down(id, point) { down.set(id, point); await send('touchStart', down); },
    async move(id, point) { down.set(id, point); await send('touchMove', down); },
    async up(id) { const point = down.get(id); down.delete(id); await send('touchEnd', [[id, point]]); },
    async tap(point) { await this.down(1, point); await this.up(1); },
    async cancel() { down.clear(); await send('touchCancel', down); },
  };
}

export const PAD = { a: 0, b: 1, x: 2, y: 3, start: 9, down: 13, left: 14, right: 15 };
export async function pad(it, input, index = 0) {
  const before = await it.frame.evaluate(([input, index]) => { meter.pads[index] = input; return meter.polls; }, [input, index]);
  await it.frame.waitForFunction((before) => meter.polls >= before + 2, before, { timeout: LIMIT });
}

export async function push(it, ...buttons) {
  await pad(it, { down: buttons });
  await pad(it, {});
}
