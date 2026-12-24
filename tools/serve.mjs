// The game on this machine, and on no other: 127.0.0.1 only. `node tools/serve.mjs [folder] [port]`
import { createReadStream, existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const root = new URL('../', import.meta.url);

/** Every shader by its name without the ending, without the words around the code. A line that begins with # keeps its line. */
export function programs() {
  const lean = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/\/\/.*$/, '').trim()).filter(Boolean).join('\n') + '\n';
  return Object.fromEntries(readdirSync(new URL('web/gl/', root)).filter((f) => f.endsWith('.glsl')).sort().map((f) => [f.slice(0, -5), lean(readFileSync(new URL(`web/gl/${f}`, root), 'utf8'))]));
}

export function serve(folder = 'web', port = 0) {
  const home = new URL(`${folder}/`, root).pathname, three = new URL('node_modules/three/', root).pathname;
  const it = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://here');
    if (pathname === '/gl/all.json') return void res.writeHead(200, { 'Content-Type': TYPES['.json'], 'Cache-Control': 'no-cache' }).end(JSON.stringify(programs()));
    const from = pathname.startsWith('/three/') ? three : home, file = join(from, normalize(pathname.slice(from === three ? 7 : 1) || 'index.html'));
    if (!file.startsWith(from) || !existsSync(file) || !statSync(file).isFile()) return void res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' });
    createReadStream(file).pipe(res);
  });
  return new Promise((done) => it.listen(port, '127.0.0.1', () => done(it)));
}

if (import.meta.main) {
  const [folder = 'web', port = '8147'] = process.argv.slice(2), it = await serve(folder, Number(port));
  console.log(`http://127.0.0.1:${it.address().port}`);
}
