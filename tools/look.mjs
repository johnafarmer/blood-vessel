// Pictures of the running game.
//   node tools/look.mjs --pose wheel --size 1600x900 --run 4 --out out/wheel.png --beside --time
//   node tools/look.mjs --pose all                 every pose, each into out/<pose>.png
//   node tools/look.mjs --pose title               the title's moonlit sea, without its menu
//   node tools/look.mjs --film 6 --fps 30 --hold down --out out/dive.mp4      or --out out/dive for numbered pictures
// `--run` lets that many seconds go by first. `--beside` also writes <out>-beside.png with the painting on the left. `--hold` keeps keys of web/sim.js down
// (port, starboard, more, less, down, up, swap). A pose holds the beat it is in; without one the game starts as it does for a player.
// No paintings are included. `--beside` looks for them where OCEAN_ART says, or in `art` in the project.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { KEYS } from '../web/sim.js';
import { POSES } from '../web/poses.js';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';

const { values: v } = parseArgs({ options: {
  pose: { type: 'string' }, size: { type: 'string', default: '1600x900' }, run: { type: 'string', default: '4' }, out: { type: 'string' }, seed: { type: 'string', default: '7' },
  beside: { type: 'boolean' }, time: { type: 'boolean' }, film: { type: 'string' }, fps: { type: 'string', default: '30' }, hold: { type: 'string', default: '' },
} });
const [, width, height, dpr = '1'] = v.size.match(/^(\d+)x(\d+)(?:@([\d.]+))?$/) ?? (() => { throw new Error('--size is WIDTHxHEIGHT or WIDTHxHEIGHT@DPR.'); })();
const names = v.pose === 'all' ? Object.keys(POSES) : [v.pose], held = v.hold.split(',').filter(Boolean).map((k) => KEYS[k] ?? (() => { throw new Error(`--hold knows ${Object.keys(KEYS).join(', ')}.`); })());
for (const n of names) if (n && n !== 'title' && !POSES[n]) throw new Error(`--pose knows ${Object.keys(POSES).join(', ')} and all.`);

const server = await serve('web'), browser = await launch();
try {
  for (const name of names) {
    const out = names.length > 1 || !v.out ? `${v.out && names.length > 1 ? v.out : 'out'}/${name ?? 'start'}.png` : v.out;
    const page = await browser.newPage({ viewport: { width: +width, height: +height }, deviceScaleFactor: +dpr });
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { console.error('page:', m.text()); if (m.type() === 'error') process.exitCode = 1; } });
    page.on('pageerror', (e) => { console.error('page:', e.message); process.exitCode = 1; });
    await page.goto(`http://127.0.0.1:${server.address().port}/look.html?seed=${v.seed}`);
    await page.waitForFunction('window.ready', null, { timeout: 60000 });
    await page.evaluate(([pose, keys, run]) => { if (pose === 'title') { ocean.sim.title(); ocean.stage.fresh(); } else if (pose !== null) ocean.sim.pose(pose); for (const k of keys) ocean.sim.key(k, 1); if (run > 0) ocean.run(run); }, [name === 'title' ? name : name ? POSES[name].number : null, held, +v.run]);
    if (v.film) await film(page, out); else await still(page, name, out);
    if (v.time) await time(page, name);
    await page.close();
  }
} finally { await browser.close(); server.close(); }

/** One more frame, and a picture once it is on the screen. */
async function shot(page, seconds, path) {
  await page.evaluate((s) => new Promise((done) => requestAnimationFrame(() => { ocean.sim.frame(s); ocean.stage.draw(s); requestAnimationFrame(done); })), seconds);
  return page.screenshot({ ...(path ? { path } : {}), type: 'png', timeout: 120000 });
}

async function still(page, name, out) {
  mkdirSync(dirname(out), { recursive: true });
  await shot(page, 1 / 60, out);
  console.log(out);
  if (!v.beside) return;
  const painting = POSES[name]?.painting && join(process.env.OCEAN_ART ?? new URL('../art', import.meta.url).pathname, `${POSES[name].painting}.png`);
  if (!painting || !existsSync(painting)) return void console.log(`No painting for ${name ?? 'the start'}.`);
  const both = out.replace(/\.png$/, '-beside.png'), high = Math.round(height * dpr);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', painting, '-i', out, '-filter_complex', `[0]scale=-2:${high}[a];[1]scale=-2:${high}[b];[a][b]hstack`, both]);
  console.log(both);
}

async function film(page, out) {
  const fps = +v.fps, many = Math.round(v.film * fps), movie = out.endsWith('.mp4');
  mkdirSync(movie ? dirname(out) : out, { recursive: true });
  const ffmpeg = movie && spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < many; i++) {
    const png = await shot(page, 1 / fps, movie ? null : join(out, `${String(i).padStart(4, '0')}.png`));
    if (movie && !ffmpeg.stdin.write(png)) await new Promise((done) => ffmpeg.stdin.once('drain', done));
  }
  if (movie) { ffmpeg.stdin.end(); await new Promise((done) => ffmpeg.on('close', done)); }
  console.log(`${out}: ${many} pictures`);
}

async function time(page, name) {
  const t = await page.evaluate(() => {
    const { sim, stage } = ocean, clock = (many, act) => { const from = performance.now(); for (let i = 0; i < many; i++) act(); return (performance.now() - from) / many; };
    const step = clock(240, () => sim.frame(1 / 60));
    stage.draw(1 / 60); stage.settle();
    const frame = clock(60, () => { stage.draw(1 / 60); stage.settle(); }), page_ = clock(60, () => stage.draw(1 / 60));
    return { step, frame, page_, ...stage.info() };
  });
  console.log(`${name ?? 'start'}: a step ${t.step.toFixed(2)} ms, a frame ${t.frame.toFixed(1)} ms with the card, ${t.page_.toFixed(1)} ms of it on the page, ${t.calls} draws, ${(t.triangles / 1000).toFixed(0)}k triangles`);
}
