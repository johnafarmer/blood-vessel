// Tag the actual hook materials in test-only draws. Read the scene before bloom,
// after the sea, ship and transparent parts have had a chance to cover the tags.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BEATS } from './play.mjs';

function hookProbe() {
  let scene;
  window.watchHooks = {
    connect(ctx) {
      const names = ['great', 'leg', 'back'];
      const rocks = names.map((name) => {
        const skin = ctx.coast.skins.find((item) => item.name === name);
        if (!skin) throw new Error(`Hook probe cannot find ${name}.`);
        const real = skin.meshes[0].material, tagged = real.clone();
        const base = name === 'great' ? 'vec3(0., 12., 0.)' : 'vec3(0., 0., 12.)';
        const tip = name === 'great' ? 'vec3(12., 12., 0.)' : 'vec3(0., 12., 12.)';
        const paint = name === 'back' ? base : `(vSkin.y > .89 ? ${tip} : ${base})`;
        tagged.customProgramCacheKey = () => `${real.customProgramCacheKey()}|hook-probe-${name}`;
        tagged.onBeforeCompile = (shader, renderer) => {
          real.onBeforeCompile(shader, renderer);
          shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>',
            `gl_FragColor = vec4(${paint}, 1.);\n#include <dithering_fragment>`);
        };
        return { meshes: skin.meshes, real, tagged };
      });
      scene = { ctx, rocks };
    },
    read() {
      if (!scene) throw new Error('The drawn coast did not open.');
      const { ctx: { kit, picture, renderer, ship }, rocks } = scene;
      function count() {
        watch.draw(0);
        const pixels = new Uint16Array(picture.width * picture.height * 4), counts = [0, 0, 0, 0];
        renderer.readRenderTargetPixels(picture, 0, 0, picture.width, picture.height, pixels);
        // Read the half-float bit patterns directly. The tags have at least two
        // bright units in the intended channels and little in the others.
        const high = kit.THREE.DataUtils.toHalfFloat(2), low = kit.THREE.DataUtils.toHalfFloat(.6);
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          if (r >= 0x7c00 || g >= 0x7c00 || b >= 0x7c00) continue;
          if (g >= high && b < low && r < low) counts[0]++;
          if (b >= high && r < low && g < low) counts[1]++;
          if (r >= high && g >= high && b < low) counts[2]++;
          if (g >= high && b >= high && r < low) counts[3]++;
        }
        return counts;
      }
      const visible = ship.visible;
      try {
        for (const { meshes, tagged } of rocks) for (const mesh of meshes) mesh.material = tagged;
        const withShip = count();
        ship.visible = false;
        return { withShip, withoutShip: count() };
      } finally {
        ship.visible = visible;
        for (const { meshes, real } of rocks) for (const mesh of meshes) mesh.material = real;
      }
    },
  };
}

export async function addHookProbe(page) {
  await page.addInitScript(hookProbe);
  await page.route('**/view/coast/hooks.js', async (route) => {
    const response = await route.fetch(), source = await response.text();
    const original = 'export function create(';
    if (!source.includes(original)) throw new Error('The hook module no longer exposes its builder.');
    const body = source.replace(original, 'function createHookMeshes(') + `
export function create(ctx) {
  const hooks = createHookMeshes(ctx);
  window.watchHooks.connect(ctx);
  return hooks;
}
`;
    await route.fulfill({ response, body });
  });
}

export async function captureRise(page, out, every, most) {
  const pictures = [], passage = [];
  const read = () => page.evaluate(() => watch.read());
  const advance = (until) => page.evaluate((time) => watch.until(time), until);
  let s = await read();
  while (s.beat < 6 && s.time < most) {
    s = await advance(Math.min(s.time + 8, most));
    await page.evaluate(() => watch.draw());
  }
  let next = s.time;
  while (s.beat >= 6 && s.time < most) {
    await page.evaluate(() => watch.draw());
    const png = await page.screenshot({ timeout: 60_000 });
    const count = await page.evaluate(() => watchHooks.read());
    const sample = { beat: BEATS[s.beat], time: +s.time.toFixed(2), hour: +s.hour.toFixed(2), off: +s.off.toFixed(2), ...count };
    if (s.beat === 6) {
      passage.push({ sample, png });
      if (passage.length > Math.ceil(6 / every)) passage.shift();
    } else {
      pictures.push(...passage.splice(0), { sample, png });
    }
    if (s.beat >= 8) break;
    if (s.time >= next) next += every;
    s = await advance(Math.min(next, most));
  }
  await mkdir(out, { recursive: true });
  const rows = [];
  for (const { sample, png } of pictures.length ? pictures : passage) {
    const n = String(rows.length + 1).padStart(4, '0');
    const path = join(out, `${n}-${sample.beat}-h${sample.hour.toFixed(2)}-t${sample.time.toFixed(2)}-wheel.png`);
    await writeFile(path, png);
    rows.push({ ...sample, path });
  }
  const report = join(out, 'hooks.json');
  await writeFile(report, JSON.stringify(rows, null, 2));
  return { rows, report, current: s };
}
