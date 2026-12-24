// Ties web/ocean.wasm to the sources it came from. `node tools/stamp.mjs` writes the stamp, `--check` compares it.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url), at = new URL('blood/stamp.json', root);
const sum = (parts) => parts.reduce((h, p) => h.update(p), createHash('sha256')).digest('hex');

export function stamp() {
  const sources = readdirSync(new URL('blood/', root)).filter((f) => f.endsWith('.blood') && f !== '.blood' && !f.endsWith('_tests.blood')).sort();
  return JSON.stringify({
    sources: sum(sources.flatMap((f) => [f, '\0', readFileSync(new URL(`blood/${f}`, root)), '\0'])),
    wasm: sum([readFileSync(new URL('web/ocean.wasm', root))]),
  }, null, 2) + '\n';
}

if (import.meta.main) {
  if (!process.argv.includes('--check')) writeFileSync(at, stamp());
  else if (readFileSync(at, 'utf8') !== stamp()) {
    console.error('web/ocean.wasm was not built from these sources. Run tools/build.sh.');
    process.exit(1);
  }
}
