// The graphics card can be taken away, by a sleeping laptop for one, and given back. Everything painted at the start has to be there again.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { launch } from '../tools/browser.mjs';
import { serve } from '../tools/serve.mjs';
import { POSES } from '../web/poses.js';

let browser, server;
before(async () => { server = await serve('web', 0); browser = await launch(); });
after(async () => { await browser?.close(); server?.close(); });

for (const name of ['wheel', 'helm']) test(`${name} looks the same after the card was lost and came back`, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/look.html?seed=7`);
    await page.waitForFunction('window.ready', null, { timeout: 60000 });
    const [was, is] = await page.evaluate(async (pose) => {
      const gl = ocean.stage.renderer.getContext(), card = gl.getExtension('WEBGL_lose_context'), canvas = gl.canvas, ACROSS = 32, DOWN = 18;
      // The same moment drawn twice, each time as a coarse mosaic.
      const mosaic = () => {
        for (let i = 0; i < 3; i++) ocean.stage.draw(0);
        const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4), sum = new Float64Array(ACROSS * DOWN * 3), many = new Float64Array(ACROSS * DOWN);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const at = Math.floor(y * DOWN / h) * ACROSS + Math.floor(x * ACROSS / w); many[at]++; for (let c = 0; c < 3; c++) sum[at * 3 + c] += px[(y * w + x) * 4 + c]; }
        return [...sum].map((v, i) => v / many[Math.floor(i / 3)]);
      };
      ocean.sim.pose(pose); ocean.run(4); ocean.sim.frame(1 / 60);
      const first = mosaic(), back = new Promise((done) => canvas.addEventListener('webglcontextrestored', () => setTimeout(done, 50), { once: true }));
      card.loseContext(); await new Promise((done) => setTimeout(done, 200)); card.restoreContext(); await back;
      return [first, mosaic()];
    }, POSES[name].number);
    const off = was.map((v, i) => Math.abs(v - is[i])), most = Math.max(...off), mean = off.reduce((a, b) => a + b) / off.length;
    assert.ok(mean < 1.5 && most < 30, `off by ${mean.toFixed(2)} of 255 on average and ${most.toFixed(0)} at most`);
  } finally { await page.close(); }
});
