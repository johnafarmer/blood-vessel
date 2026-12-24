// Full-resolution frame times, one pose at a time. No adaptive resolution.
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';
import { POSES } from '../web/poses.js';

const server = await serve();
let browser;
try {
  browser = await launch();
  const page = await browser.newPage({ viewport: { width: 2560, height: 1440 } });
  page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  page.on('console', (m) => { if (m.type() === 'error') { console.error(m.text()); process.exitCode = 1; } });
  await page.goto(`http://127.0.0.1:${server.address().port}/look.html?seed=7`);
  await page.waitForFunction(() => window.ready, null, { polling: 100, timeout: 60_000 });
  const gpu = await page.evaluate(() => {
    const gl = ocean.stage.renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    return info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
  });
  console.log(gpu);
  for (const [name, { number }] of Object.entries(POSES)) {
    const result = await page.evaluate((pose) => {
      const { sim, stage } = ocean, dt = 1 / 60;
      sim.pose(pose);
      for (let i = 0; i < 20; i++) { sim.frame(dt); stage.draw(dt); stage.settle(); }
      const start = performance.now();
      let steps = 0;
      for (let i = 0; i < 150; i++) steps += sim.frame(dt);
      const step = (performance.now() - start) / steps;
      const samples = [];
      for (let i = 0; i < 30; i++) {
        const at = performance.now();
        stage.draw(dt);
        stage.settle();
        samples.push(performance.now() - at);
      }
      samples.sort((a, b) => a - b);
      return { step, medianFrame: samples[15], p95Frame: samples[28], ...stage.info() };
    }, number);
    console.log(`${name} ${JSON.stringify(result)}`);
  }
} finally {
  await browser?.close();
  server.close();
}
