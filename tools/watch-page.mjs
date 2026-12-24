// Test instrumentation for the real page. Keys and shots go through hands/index.js, and the voyage begins with Set sail. The look goes straight to Blood,
// because a test player thinks in radians and not in pixels.
// The page draws at intervals while the same WASM steps run between those draws.
import { player } from './players.mjs';
import { state } from '../web/state.js';

export function watchPage({ style, seed }) {
  let frame, next = 0, stamp = performance.now(), step, s, hand, memory, rendering = false;
  window.requestAnimationFrame = (callback) => { frame = callback; return ++next; };
  window.cancelAnimationFrame = () => { frame = null; };

  const canvas = () => document.querySelector('#ocean');
  const keys = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyC', 'Space', 'KeyV'];
  const key = (id, down) => canvas().dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: keys[id], bubbles: true, cancelable: true }));
  const pointer = (type, x, y) => canvas().dispatchEvent(new PointerEvent(type, {
    pointerId: 1, pointerType: 'pen', isPrimary: true, clientX: x, clientY: y, bubbles: true,
  }));
  const click = () => { pointer('pointerdown', 200, 200); pointer('pointerup', 200, 200); };
  const instantiate = WebAssembly.instantiate;
  WebAssembly.instantiate = async (...args) => {
    const { module, instance } = await instantiate.apply(WebAssembly, args), e = instance.exports;
    memory = e.memory;
    return { module, instance: { exports: {
      ...e,
      ocean_start(at, count) {
        e.ocean_start(at, count, seed);
        s = state(new Float32Array(e.memory.buffer, at, e.ocean_view()));
        step = (seconds) => e.ocean_frame(at, count, seconds);
        hand = player({ state: s, key, look: (yaw, pitch) => e.ocean_look(at, count, yaw, pitch), click }, style, seed);
        stamp = performance.now();
      },
      ocean_frame(at, count, seconds) {
        return rendering ? 0 : e.ocean_frame(at, count, seconds);
      },
    } } };
  };

  const draw = (seconds = 1 / 30) => {
    if (!frame) throw new Error('The page has no frame to draw.');
    // The real frame updates the scene and overlay, without advancing Blood twice.
    stamp += 1000 * seconds;
    rendering = true;
    try { frame(stamp); } finally { rendering = false; }
  };
  const read = () => ({
    beat: s.beat, time: s.time, hour: s.hour, eye: s.eye_mode, depth: s.depth,
    done: s.beat === 9 && s.beat_part >= 1, saved: s.boats.filter((b) => b.state === 4).length,
    // How far her bow points away from the middle of the strait.
    off: Math.abs(Math.atan2(Math.sin(s.heading - Math.atan2(80 - s.ship_pos[0], s.ship_pos[2] + 2600)), Math.cos(s.heading - Math.atan2(80 - s.ship_pos[0], s.ship_pos[2] + 2600)))),
  });
  window.watch = {
    /** Presses Set sail once the title is there, and answers whether the voyage has begun. */
    ready() {
      if (s && frame && document.documentElement.dataset.mode === 'sailing') return true;
      document.querySelector('[data-thing="sail"]')?.click();
      return false;
    },
    read,
    draw,
    until(time, { stopOnBeat = true, play = true } = {}) {
      const beat = s.beat;
      while (s.time < time && (!stopOnBeat || s.beat === beat)) {
        const before = s.time;
        if (play) hand.move(1 / 30);
        step(1 / 30);
        if (s.time <= before) throw new Error('The game clock stopped.');
      }
      return read();
    },
    swap() { key(6, true); key(6, false); },
    measure() {
      const gl = canvas().getContext('webgl2');
      const gpu = gl.getExtension('WEBGL_debug_renderer_info');
      return { wasmMiB: memory.buffer.byteLength / 1048576, gpu: gpu && gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) };
    },
  };
}
