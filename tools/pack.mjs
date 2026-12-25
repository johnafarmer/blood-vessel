// Folds everything into one file, dist/index.html, which needs nothing else: a double click opens it from a disk.
// The page is in the order things are needed: style, the script with three and the shaders, Blood, then the sounds. web/packed.js finds them there.
// The script is `async`, so it starts as soon as it is here itself, while the parts behind it still arrive.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { build } from 'esbuild';
import { programs } from './serve.mjs';

const root = new URL('../', import.meta.url), web = new URL('web/', root), dist = new URL('dist/', root);
const path = (f) => new URL(f, web).pathname, read = (f) => readFileSync(new URL(f, web));

async function bundle(entry) {
  const parts = { name: 'parts', setup(b) {
    b.onResolve({ filter: /\/files\.js$/ }, () => ({ path: path('packed.js') }));
    b.onResolve({ filter: /^programs$/ }, () => ({ path: 'programs', namespace: 'programs' }));
    b.onLoad({ filter: /.*/, namespace: 'programs' }, () => ({ contents: `export const PROGRAMS = ${JSON.stringify(programs())};`, loader: 'js' }));
  } };
  const { outputFiles } = await build({ entryPoints: [path(entry)], bundle: true, minify: true, write: false, outdir: dist.pathname, format: 'esm', target: ['es2022', 'safari17'], legalComments: 'none', plugins: [parts] });
  // Nothing in here may end the tag it sits in, or begin a comment around the end of it.
  return outputFiles[0].text.trim().replaceAll('</', '<\\/').replaceAll('<!--', '<\\!--');
}

/** Puts something else where `from` stands, and stops when that is not in the page exactly once. */
function swap(page, from, to) {
  if ((page.match(new RegExp(from, 'g')) ?? []).length !== 1) throw new Error(`web/index.html should have this once: ${from}`);
  return page.replace(from, () => to);
}

export async function pack() {
  const css = await bundle('ui/page.css'), js = await bundle('main.js'), blood = deflateRawSync(read('ocean.wasm'), { level: 9 });
  const sum = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
  const policy = `default-src 'none'; script-src ${sum(js)} 'wasm-unsafe-eval'; style-src ${sum(css)}; img-src data:; base-uri 'none'; form-action 'none'`;
  const part = (id, kind, bytes) => `<script type="${kind}" id="${id}">${bytes.toString('base64')}</script>\n`;
  const sounds = readdirSync(new URL('sound/', web)).filter((f) => f.endsWith('.mp3')).sort();
  const parts = [part('blood', 'application/wasm', blood), ...sounds.map((f) => part(`sound-${f.slice(0, -4)}`, 'audio/mpeg', read(`sound/${f}`))),
    // The license and the notices travel with the file. No browser runs or follows plain text.
    `<script type="text/plain" id="license">\n${['NOTICE', 'LICENSE.md', 'THIRD-PARTY-NOTICES.md'].map((f) => readFileSync(new URL(f, root), 'utf8').trim()).join('\n\n')}\n</script>\n`];
  let page = read('index.html').toString();
  page = swap(page, /<meta charset="utf-8">\n/, `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${policy}">\n`);
  page = swap(page, /<link rel="stylesheet" href="ui\/page\.css">/, `<style>${css}</style>`);
  page = swap(page, /<script type="importmap">.*<\/script>\n/, '');
  page = swap(page, /<script type="module" async src="main\.js"><\/script>\n/, `<script type="module" async>${js}</script>\n${parts.join('')}`);
  const heard = parts.slice(1, -1).reduce((n, p) => n + p.length, 0);
  return { page, policy, sizes: { css: css.length, js: js.length, blood: blood.length, sound: heard, all: Buffer.byteLength(page) } };
}

if (import.meta.main) {
  const { page, sizes } = await pack();
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist);
  writeFileSync(new URL('index.html', dist), page);
  console.log(sizes);
}
