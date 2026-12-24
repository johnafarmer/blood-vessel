// Opens web/ocean.wasm: lends Blood its memory, hands it time and the player's hands, and shows what it left there. It knows nothing of what anything means.
import { LONG, state } from './state.js';

/** Numbers `ocean_key` takes. `look` is down while a hand is on the view, so nothing else turns it. */
export const KEYS = { port: 0, starboard: 1, more: 2, less: 3, down: 4, up: 5, swap: 6, look: 7 };
const PAUSED = 0, CALM = 1, ASPECT = 2;
/** The sea's pictures: points along each side, and one over the other. */
export const SIDE = 128, TILES = 3, SIZE = [240, 61, 13];

/** Begins the act with `seed`, or the title's sea. */
export async function open(bytes, { seed = 1, title = false } = {}) {
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const e = instance.exports;
  e.__wasm_call_ctors?.();
  const size = e.ocean_size(), at = e.blood_alloc(size, 16) >>> 0;
  if (!at) throw new Error('No memory for the ocean.');
  const buffer = e.memory.buffer, world = new Uint8Array(buffer, at, size), points = SIDE * SIDE * TILES * 4;
  if (e.ocean_view() !== LONG) throw new Error(`Blood's view block has ${e.ocean_view()} numbers and web/state.js names ${LONG}. Run tools/build.sh, or add the name to both.`);
  const row = new Float32Array(buffer, at, LONG);
  const places = new Uint16Array(buffer, at + LONG * 4, points), slopes = new Uint16Array(buffer, at + LONG * 4 + points * 2, points);

  // What the page says of itself holds in every scene, so whatever is in the memory is told again.
  const said = new Map(), say = (what, value) => { said.set(what, value); e.ocean_set(at, 1, what, value); }, again = () => { for (const [what, value] of said) e.ocean_set(at, 1, what, value); };
  const begin = (which) => { world.fill(0); e.ocean_start(at, 1, which >>> 0); again(); };
  const moonlight = () => { world.fill(0); e.ocean_title(at, 1); again(); };
  if (title) moonlight(); else begin(seed);

  return {
    state: state(row), row, places, slopes,
    /** Lets seconds go by and answers how many steps it took. The memory never grows after the start: nothing in a step asks for any. */
    frame(seconds) {
      const took = e.ocean_frame(at, 1, seconds);
      if (e.memory.buffer !== buffer) throw new Error('Blood asked for memory in a step.');
      return took;
    },
    key: (which, down) => e.ocean_key(at, 1, which, down ? 1 : 0),
    /** A thumb or a stick on the wheel and the sails, -1 to 1 each, added to the keys. It stays until it is set again. */
    lean: (steer, trim) => e.ocean_lean(at, 1, steer, trim),
    look: (yaw, pitch) => e.ocean_look(at, 1, yaw, pitch),
    click: () => e.ocean_click(at, 1),
    pause: (on) => e.ocean_set(at, 1, PAUSED, on ? 1 : 0),
    calm: (on) => say(CALM, on ? 1 : 0),
    aspect: (ratio) => say(ASPECT, ratio),
    pose: (which) => e.ocean_pose(at, 1, which),
    height: (x, z) => e.ocean_height(at, 1, x, z),
    /** A new voyage in the same memory, at its second 0. */
    begin,
    /** The title's moonlit sea in the same memory. */
    title: moonlight,
    /** All there is, as a copy, and back to the bit. */
    keep: () => world.slice(),
    restore(kept) { world.set(kept); again(); },
  };
}
