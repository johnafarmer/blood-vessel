// Pads with the standard mapping. The one that did something last is the one that counts. A browser may have no pads, or forbid them: then nothing happens.
import { course } from './feel.js';

const A = 0, B = 1, X = 2, Y = 3, LT = 6, RT = 7, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
/** The sticks: where their two axes begin, and how far each may be off its middle and still rest. One that does not rest is down, like a button. */
const STICKS = { left: [0, .15], right: [2, .12] };
/** The trembling below which no stick says that this is the hand in use. */
const TREMBLES = .35;
/** Radians a second, to the side and up, with the right stick all the way. */
const TURNS = [2.5, 1.6];
/** In a menu: how far the stick goes for a step, and the milliseconds before the second step and between the next ones. */
const STEPS = .55, FIRST = 420, THEN = 130;

/** A stick without its dead middle, up being up, with a gentle curve. */
function stick(x = 0, y = 0, dead = 0, curve = 1) {
  const far = Math.hypot(x, y);
  if (!(far > dead)) return [0, 0];
  const k = ((Math.min(far, 1) - dead) / (1 - dead)) ** curve / far;
  return [x * k, -y * k];
}

export function pads({ fire, game, gaze, hold, playing, ui }) {
  /** Every pad seen so far: what is down on it, and what of that has to come up first. */
  const known = new Map(), out = { steer: 0, trim: 0 };
  let refused = false, active = null, scene = '', way = [0, 0], next = 0;
  addEventListener('gamepadconnected', () => { refused = false; });

  function list() {
    if (refused) return [];
    // Forbidden once is forbidden until a pad announces itself.
    try { return Array.from(navigator.getGamepads?.() ?? []).filter((p) => p && p.connected !== false && p.mapping === 'standard'); } catch { refused = true; return []; }
  }

  /** Brings what is known of a pad up to date and answers what was pressed just now. */
  function look(pad, it) {
    const down = new Set(), fresh = new Set();
    // What is half down stays as it was, so a slow trigger is one press.
    pad.buttons.forEach((b, i) => { if (b.pressed && i !== LT && i !== RT || b.value > (it.down.has(i) ? .3 : .5)) down.add(i); });
    for (const [name, [from, dead]] of Object.entries(STICKS)) { it[name] = pad.axes.slice(from, from + 2); if (Math.hypot(...it[name]) > dead) down.add(name); }
    // Back after it was gone: whatever is down was not pressed now.
    if (!it.here) for (const b of down) it.stale.add(b);
    for (const b of down) if (!(b in STICKS) && !it.down.has(b) && !it.stale.has(b)) fresh.add(b);
    for (const b of it.stale) if (!down.has(b)) it.stale.delete(b);
    it.here = true; it.down = down;
    return fresh;
  }

  /** Where a stick is, or its middle as long as it has to come back there first. */
  const at = (it, name) => (it.stale.has(name) ? [0, 0] : it[name]), tilted = (it) => Object.keys(STICKS).some((name) => Math.hypot(...at(it, name)) > TREMBLES);
  /** Whatever is down on a pad has to come up once before it counts again. */
  const spend = (it) => { for (const b of it.down) it.stale.add(b); };

  function rest() {
    out.steer = out.trim = 0;
    for (const name of ['down', 'up', 'swap', 'look']) hold(name, 'pad', false);
  }

  function sail(it, live, fresh, seconds) {
    const side = live(RIGHT) - live(LEFT), up = live(UP) - live(DOWN);
    const [steer, trim] = course(...stick(...at(it, 'left'), STICKS.left[1], 1.15), [0, .12]);
    out.steer = side || steer; out.trim = up || trim;
    const [x, y] = stick(...at(it, 'right'), STICKS.right[1], 1.7);
    hold('look', 'pad', !!(x || y));
    if (x || y) gaze(x * TURNS[0] * seconds, y * TURNS[1] * seconds);
    hold('down', 'pad', !!(live(B) || live(LT))); hold('up', 'pad', !!live(A)); hold('swap', 'pad', !!live(Y));
    if (fresh.has(RT) || fresh.has(X)) fire();
    if (fresh.has(START)) game.pause();
  }

  function choose(it, live, fresh) {
    let to = [live(RIGHT) - live(LEFT), live(DOWN) - live(UP)];
    const [x = 0, y = 0] = at(it, 'left'), far = way[0] || way[1] ? STEPS * .7 : STEPS;
    // One way at a time, the one the stick leans to more.
    if (!to[0] && !to[1]) to = Math.abs(x) > Math.abs(y) ? [Math.abs(x) > far ? Math.sign(x) : 0, 0] : [0, Math.abs(y) > far ? Math.sign(y) : 0];
    if (to[0] && to[1]) to[0] = 0;
    const now = performance.now(), same = to[0] === way[0] && to[1] === way[1];
    if ((to[0] || to[1]) && (!same || now >= next)) { next = now + (same ? THEN : FIRST); ui.move(to[0], to[1]); }
    way = to;
    if (fresh.has(A)) ui.press(); else if (fresh.has(B) || fresh.has(START)) ui.back();
  }

  function read(seconds) {
    const here = list(), seen = new Set(), now = `${game.mode} ${!!game.busy} ${!!ui.menu}`;
    // What was down in one scene does nothing in the next until it was let go.
    if (now !== scene) { scene = now; way = [0, 0]; known.forEach(spend); }
    const pressed = new Map();
    for (const pad of here) {
      const id = `${pad.index} ${pad.id}`;
      if (!known.has(id)) known.set(id, { here: true, down: new Set(), stale: new Set(), left: [0, 0], right: [0, 0] });
      seen.add(id); pressed.set(id, look(pad, known.get(id)));
    }
    for (const [id, it] of known) if (!seen.has(id)) { it.here = false; it.down = new Set(); it.stale.clear(); }
    if (active && !seen.has(active)) { active = null; rest(); }

    // A press takes over at once, and what was held on the other pad is over. A stick takes over from a pad that does nothing.
    const presses = (id) => pressed.get(id)?.size > 0, does = (id) => presses(id) || tilted(known.get(id)), others = [...seen].filter((id) => id !== active);
    const other = active && presses(active) ? null : others.find(presses) ?? (active && does(active) ? null : others.find(does));
    if (other) { if (active) spend(known.get(active)); rest(); active = other; way = [0, 0]; }
    if (!active) return;
    const it = known.get(active), fresh = pressed.get(active), live = (b) => (it.down.has(b) && !it.stale.has(b) ? 1 : 0);
    if (does(active)) ui.device('pad');
    if (fresh.size) ui.wake();
    if (playing()) sail(it, live, fresh, Math.min(seconds, .1)); else { rest(); if (ui.menu && !game.busy) choose(it, live, fresh); }
  }

  return {
    read,
    get steer() { return out.steer; }, get trim() { return out.trim; },
    letGo() { known.forEach(spend); out.steer = out.trim = 0; },
  };
}
