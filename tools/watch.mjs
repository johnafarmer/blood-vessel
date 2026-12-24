// Review a whole act through the real drawn game.
//   node tools/watch.mjs --style good --seed 7 --every 30 --eye both --packed
//   node tools/watch.mjs --style wide --size 1920x1080 --out out/wide
//   node tools/watch.mjs --rise --style average --every 1 --out out/rise-average
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';
import { BEATS } from './play.mjs';
import { STYLES } from './players.mjs';
import { addHookProbe, captureRise } from './watch-hooks.mjs';

export async function watchIn(page, options) {
  const contents = `import { watchPage } from './watch-page.mjs'; watchPage(${JSON.stringify(options)});`;
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: new URL('.', import.meta.url).pathname },
    bundle: true, format: 'iife', write: false,
  });
  await page.addInitScript({ content: outputFiles[0].text });
}

function contactSheet(out, pictures) {
  if (!pictures.length) return;
  const sheet = join(out, 'contact.png');
  // FFmpeg reads the pictures one after another from its own list. Their names say when and where, in the order of the sheet.
  const list = join(out, 'contact.txt');
  writeFileSync(list, pictures.map((path) => `file '${resolve(path)}'\n`).join(''));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-vf', `scale=320:-2,tile=6x${Math.ceil(pictures.length / 6)}:padding=4:color=0x171317`, '-frames:v', '1', '-update', '1', sheet]);
  console.log(sheet);
}

if (import.meta.main) await main();

async function main() {
  const { values: v } = parseArgs({ options: {
    style: { type: 'string', default: 'good' }, seed: { type: 'string', default: '7' },
    every: { type: 'string' }, size: { type: 'string', default: '1600x900' },
    eye: { type: 'string', default: 'wheel' }, out: { type: 'string' }, packed: { type: 'boolean' },
    most: { type: 'string' }, rise: { type: 'boolean' },
  } });
  const size = /^(\d+)x(\d+)$/.exec(v.size);
  const style = STYLES[v.style], seed = Number(v.seed), every = Number(v.every ?? (v.rise ? '1' : '30'));
  if (!Object.hasOwn(STYLES, v.style) || !['wheel', 'outside', 'both'].includes(v.eye) || !size || !+size[1] || !+size[2] ||
      !Number.isInteger(seed) || seed < 0 || seed > 0xffffff || !(every >= 1 && Number.isFinite(every))) {
    throw new Error('Use --style NAME --seed 0..16777215 --every SECONDS (>=1) --size WIDTHxHEIGHT --eye wheel|outside|both.');
  }
  if (v.rise && (v.packed || v.eye !== 'wheel')) throw new Error('--rise uses the served game at the wheel.');
  const most = Number(v.most ?? style.most ?? 1500);
  if (!(most > 0 && Number.isFinite(most))) throw new Error('--most needs a positive number of seconds.');
  const out = v.out ?? `out/watch-${v.style}-${seed}`;
  await mkdir(out, { recursive: true });
  const browser = await launch();
  let server;
  try {
    const page = await browser.newPage({ viewport: { width: +size[1], height: +size[2] } });
    page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
    page.on('console', (m) => { if (m.type() === 'error') { console.error(m.text()); process.exitCode = 1; } });
    await watchIn(page, { style: v.style, seed });
    if (v.rise) await addHookProbe(page);
    if (!v.packed) server = await serve();
    await page.goto(v.packed ? new URL('../dist/index.html', import.meta.url).href : `http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => watch.ready(), null, { polling: 100, timeout: 60_000 });

    if (v.rise) {
      const { rows, report, current } = await captureRise(page, out, every, most);
      contactSheet(out, rows.map((row) => row.path));
      console.log(report);
      if (current.beat < 8) throw new Error(`Stopped in ${BEATS[current.beat]} before the rescue.`);
      return;
    }

    let current = await page.evaluate(() => watch.read()), lastBeat = -1, next = 0, endedAt = null;
    const pictures = [];
    while (current.time < (endedAt ?? most)) {
      const show = current.beat !== lastBeat || current.time >= next || (current.done && endedAt === null);
      if (show) {
        const outside = v.eye === 'outside' || (v.eye === 'both' && pictures.length % 2 === 1);
        const photo = await page.evaluate(({ outside, current }) => {
          if (outside && current.beat !== 9) {
            watch.swap();
            watch.until(current.time + 1.15, { play: false, stopOnBeat: false });
          }
          watch.draw();
          return watch.read();
        }, { outside, current });
        const n = String(pictures.length + 1).padStart(4, '0');
        const name = `${n}-${BEATS[photo.beat]}-h${photo.hour.toFixed(2)}-t${photo.time.toFixed(2)}-${photo.eye > .5 ? 'outside' : 'wheel'}`;
        const path = join(out, `${name}.png`);
        await page.screenshot({ path, timeout: 60_000 });
        console.log(path);
        pictures.push(path);
        if (current.time >= next) next += every;
        lastBeat = current.beat;
        current = photo;
        if (current.eye > .5 && current.beat !== 9) {
          current = await page.evaluate(() => {
            watch.swap();
            return watch.until(watch.read().time + 1.15, { play: false, stopOnBeat: false });
          });
        }
      }
      if (current.done && endedAt === null) endedAt = current.time + 5;
      current = await page.evaluate((until) => {
        const observed = watch.until(until);
        watch.draw();
        return observed;
      }, Math.min(current.time + 1, next > current.time ? next : current.time + 1, endedAt ?? most));
    }
    if (current.done) {
      await page.screenshot({ path: join(out, 'black-after-five-seconds.png') });
    } else if (!style.endless && v.most === undefined) {
      console.error(`Stopped in ${BEATS[current.beat]} at ${current.time.toFixed(2)} s.`);
      process.exitCode = 1;
    }
    contactSheet(out, pictures);
    console.log(JSON.stringify({ ...current, ...await page.evaluate(() => watch.measure()) }));
  } finally {
    await browser.close();
    server?.close();
  }
}
