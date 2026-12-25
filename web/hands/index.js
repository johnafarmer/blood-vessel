// The player's hands: mouse, keys, fingers and pads, turned into the few things Blood understands. What any of it means is up to Blood.
//
// Several hands can hold the same thing, a key and a finger for one, so each hold is kept with who holds it, and Blood hears of the first and of the last.
// The page never takes the mouse: dragging looks and a click fires, standing alone or in a frame.
import { KEYS } from '../sim.js';
import { glass as openGlass } from '../ui/touch.js';
import { factor, natural } from './feel.js';
import { keys } from './keys.js';
import { mouse } from './mouse.js';
import { pads as openPads } from './pads.js';
import { touch as openTouch } from './touch.js';

/** The number by which Blood drops a shot that still waits. */
const FORGET = 8;

export function open({ canvas, sim, state, settings, ui, game }) {
  const holders = new Map(Object.keys(KEYS).map((name) => [name, new Set()])), glass = openGlass(canvas);

  const hand = {
    canvas, game, glass, state, ui,
    playing: () => game.mode === 'sailing' && !game.busy && !ui.menu,
    /** Whether something that was pressed is the game's own picture, and not a thing that lies over it. */
    onSea: (target) => target === canvas || glass.element.contains(target),
    hold(name, who, yes) {
      const all = holders.get(name), before = all.size;
      if (yes) all.add(who); else all.delete(who);
      if (!before !== !all.size) sim.key(KEYS[name], all.size ? 1 : 0);
    },
    /** Turns the view, in radians to the right and up. */
    gaze(yaw, pitch) {
      const much = factor(settings.get('sense'));
      sim.look(yaw * much * (settings.get('flip_x') ? -1 : 1), pitch * much * (settings.get('flip_y') ? -1 : 1));
    },
    /** The same for a drag, in pixels as the page counts them. */
    drag(x, y) { const each = natural(canvas.clientWidth, canvas.clientHeight); hand.gaze(x * each, -y * each); },
    fire: () => sim.click(),
  };
  const mice = mouse(hand), fingers = openTouch(hand), pads = openPads(hand);
  keys(hand);

  /** Once a frame, also while a menu is open. */
  function frame(seconds) {
    pads.read(seconds);
    if (hand.playing()) sim.lean(Math.min(Math.max(fingers.steer + pads.steer, -1), 1), Math.min(Math.max(fingers.trim + pads.trim, -1), 1));
    glass.show(ui.hand === 'touch' && hand.playing(), state, holders.get('up').size > 0);
  }
  function letGo() {
    mice.letGo(); fingers.letGo(); pads.letGo();
    for (const [name, all] of holders) { all.clear(); sim.key(KEYS[name], 0); }
    sim.lean(0, 0); sim.key(FORGET, 0);
  }
  // The device was turned over, and nothing on the glass is where it was.
  matchMedia('(orientation: portrait)').addEventListener('change', letGo);
  return { frame, letGo };
}
