// What the tests share: the game without a page, and a page that lets a test see into the finished game.
import { readFileSync } from 'node:fs';
import { open } from '../web/sim.js';

const bytes = readFileSync(new URL('../web/ocean.wasm', import.meta.url));
export const begin = (seed = 7) => open(bytes, { seed });

/** Lets seconds go by, a step at a time. */
export const wait = (sim, seconds) => { for (let i = Math.round(seconds * 60); i > 0; i--) sim.frame(1 / 60); };

/** Runs in every frame before the game does: keeps hold of Blood's memory, which the finished game shows to nobody. */
export function peek() {
  const real = WebAssembly.instantiate;
  WebAssembly.instantiate = async (...a) => {
    const { module, instance } = await real.apply(WebAssembly, a), e = instance.exports;
    const exports = { ...e, blood_alloc(size, align) { const at = e.blood_alloc(size, align); window.seen = { memory: e.memory, at: at >>> 0, long: e.ocean_view() }; return at; } };
    return { module, instance: { exports } };
  };
}

/** The view block of the finished game, as it is now. */
export const seen = async (frame) => Float32Array.from(await frame.evaluate(() => [...new Float32Array(window.seen.memory.buffer, window.seen.at, window.seen.long)]));
