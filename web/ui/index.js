// What lies over the picture: the menus, one short line, the last black, the dark between two scenes, and the sound.
import { gauge } from './gauge.js';
import { spell } from './make.js';
import { menus } from './menu.js';
import { sounds } from './sound.js';
import { LINES } from './words.js';

/** The number of the last beat, and how far it has come when nothing is left to see. */
const CLOSING = 9, BLACK = [.93, 1];
/** Milliseconds the picture takes to sink into the dark, and to lift again. The second pair is for somebody who asked for less movement. */
const SINKS = [420, 120], LIFTS = [560, 160];

export function open({ state, sound, settings, game }) {
  const root = document.documentElement, line = document.querySelector('#line'), black = document.querySelector('#black'), dark = document.querySelector('#dark');
  const player = sounds(sound, state, settings);
  let hand = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys', said = -1, seen = -1, night = -1, quiet = 1;
  const calm = () => (settings.get('calm') ? 1 : 0);

  const ui = {
    /** Whether a menu is open: the title's or the pause's. */
    get menu() { return menu.open; },
    /** Which hand is in use: `keys`, `touch` or `pad`. The words follow it. */
    get hand() { return hand; },
    device(name) {
      if (hand === name) return;
      hand = root.dataset.hand = name; said = -1; menu.hand(); tell();
    },
    move: (dx, dy) => menu.move(dx, dy), press: () => menu.press(), back: () => menu.back(),
    update() { tell(); player.update(); },
    /** The player's first key or touch, which browsers want before any sound. */
    wake: player.wake, hold: player.hold,
    /** The volume to nothing, and back to what it was. */
    mute() { const loud = settings.get('sound'); if (loud) { quiet = loud; settings.set('sound', 0); } else settings.set('sound', quiet); },

    /** Puts up what belongs to the scene the game is in now. */
    show() {
      root.dataset.mode = game.mode; said = -1; tell(); player.fresh();
      menu.show(game.mode === 'title' ? 'title' : game.mode === 'paused' ? 'pause' : null);
    },
    sink: () => veil(1, SINKS), lift() { gauge.leave(LIFTS[calm()]); return veil(0, LIFTS); },
  };
  const menu = menus({ settings, game, ui });
  root.dataset.hand = hand; root.dataset.calm = calm(); settings.on((name) => { if (name === 'calm') root.dataset.calm = calm(); });

  /** The short line, and the last black. */
  function tell() {
    if (state.say !== said) { said = state.say; line.replaceChildren(...spell(LINES[said]?.[hand] ?? [])); }
    if (state.say_seen !== seen) { seen = state.say_seen; line.style.opacity = seen; }
    // The last light is gone before this is. It only makes sure that black is black, on every screen, and stays so.
    const now = state.beat === CLOSING ? Math.min(Math.max((state.beat_part - BLACK[0]) / (BLACK[1] - BLACK[0]), 0), 1) : 0;
    if (now !== night) { night = now; black.style.opacity = night; }
  }
  function veil(to, times) {
    const long = times[calm()];
    dark.style.transitionDuration = `${long}ms`; dark.style.opacity = to;
    return new Promise((done) => setTimeout(done, long + 20));
  }
  return ui;
}
