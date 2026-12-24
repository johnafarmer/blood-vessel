// Where the ship stands before far rock below, an edge is a plain mix of the two: nothing there may burn brighter than both.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch } from '../tools/browser.mjs';
import { serve } from '../tools/serve.mjs';
import { POSES } from '../web/poses.js';

let browser, server, page;
before(async () => {
  server = await serve('web', 0); browser = await launch(); page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(`http://127.0.0.1:${server.address().port}/look.html?seed=7`);
  await page.waitForFunction('window.ready', null, { timeout: 60000 });
});
after(async () => { await browser?.close(); server?.close(); });

for (const name of ['helm', 'nighthelm']) test(`no burning edges in ${name}`, async () => {
  const burning = await page.evaluate((pose) => {
    ocean.sim.pose(pose); ocean.run(4); ocean.sim.frame(1 / 60); ocean.stage.draw(1 / 60);
    const gl = ocean.stage.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let many = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 150 && px[i + 1] < 60 && px[i + 2] > 70) many++;
    return many;
  }, POSES[name].number);
  assert.ok(burning < 40, `${burning} burning pixels`);
});
