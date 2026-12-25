// Opens everything, runs the one chain of frames, and knows which of three things the game is: the title, a voyage, or a voyage that is held. What any of it
// means is up to Blood, what the player's hands do is hands/index.js, and what lies over the picture is ui/index.js.
import { programs, sound, wasm } from './files.js';
import { open as openHands } from './hands/index.js';
import { settings } from './settings.js';
import { open as openSim } from './sim.js';
import { gauge } from './ui/gauge.js';
import { open as openUi } from './ui/index.js';
import { take } from './ui/make.js';
import { open as openStage } from './view/stage.js';

/** The last beat, and how far it has come when nothing is left to see. */
const CLOSING = 9, GONE = .93;
/** Pixels of the screen drawn for one of the page, at most: under a finger, and otherwise. */
const FINGER = 2, FINE = 3;

const canvas = document.querySelector('#ocean'), coarse = matchMedia('(pointer: coarse)');
gauge.did('script'); gauge.turn();
const [bytes, text] = await Promise.all([wasm(), programs()]); gauge.did('files');
const sim = await openSim(bytes, { title: true }), { state } = sim; gauge.did('blood'); await gauge.turn();
const stage = await openStage(canvas, sim, text, { report: (name, error) => console.error(`${name} is left out:`, error), turn: gauge.turn, did: gauge.did });

// What the first picture needs is made ready before it is drawn. From here to the lift nothing is waited for.
settings.on((name, value) => { if (name === 'calm') sim.calm(value); });
sim.calm(settings.get('calm'));
stage.fresh(); size(); sim.frame(0);
await stage.ready(); gauge.did('programs'); await gauge.turn();

/** The voyage that waits while the title is seen: Blood's whole world as it was. */
let voyage = null;
let frame = 0, last = 0;

const game = {
  mode: 'title',
  /** One scene gives way to another, and no input does anything. So it begins, until the first picture is there. */
  busy: true,
  /** Whether there is a voyage to go back to. */
  get kept() { return voyage !== null; },
  sail() { if (game.mode === 'title') change('sailing', () => { voyage = null; sim.begin(crypto.getRandomValues(new Uint32Array(1))[0] >>> 8); }); },
  resume() {
    if (game.busy) return;
    if (game.mode === 'paused') hold(false);
    else if (game.mode === 'title' && voyage) change('sailing', () => { sim.restore(voyage); sim.pause(false); voyage = null; });
  },
  pause() { if (game.mode === 'sailing' && !game.busy) hold(true); },
  // Once the act has ended in black there is nothing to go back to.
  home() { if (game.mode === 'paused') change('title', () => { voyage = state.beat === CLOSING && state.beat_part >= GONE ? null : sim.keep(); sim.title(); }); },
};
const ui = openUi({ state, sound, settings, game }), hands = openHands({ canvas, sim, state, settings, ui, game });

/** Holds the voyage under the menu, or lets it go on. */
function hold(on) {
  hands.letGo(); game.mode = on ? 'paused' : 'sailing'; sim.pause(on); ui.show();
  if (!on) take(canvas);
  go();
}

/** The picture sinks into the dark, another scene takes its place there, and its first picture stands before it lifts again. Its clock starts as it lifts. */
async function change(mode, put) {
  if (game.busy) return;
  game.busy = true; hands.letGo();
  await ui.sink();
  put(); game.mode = mode; stage.fresh();
  sight(); stage.settle();
  ui.show(); if (!ui.menu) take(canvas);
  last = performance.now(); game.busy = false;
  go(); ui.lift();
}

// One chain of frames, never two. While the voyage is held only the hands are read, because a pad has to be asked, and the last picture stands.
function tick(now) {
  frame = document.hidden ? 0 : requestAnimationFrame(tick);
  if (!frame) return;
  const seconds = Math.min(Math.max(now - last, 0) / 1000, .25);
  last = now;
  hands.frame(seconds);
  if (game.mode === 'paused') return;
  const took = sim.frame(seconds);
  stage.draw(seconds); ui.update(took / 60);
}
function go() {
  ui.hold(document.hidden || game.mode === 'paused');
  if (document.hidden) { cancelAnimationFrame(frame); frame = 0; hands.letGo(); } else if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
}

/** Draws what is there once more, without a moment going by. */
function sight() { sim.frame(0); stage.draw(0); }
function size() { stage.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, coarse.matches ? FINGER : FINE)); }
function fit() {
  size();
  if (!frame || game.mode === 'paused') sight();
}

addEventListener('blur', () => hands.letGo());
document.addEventListener('visibilitychange', go);
addEventListener('pageshow', go);
addEventListener('resize', fit);
// The card was away and is back: a picture that stands is drawn again.
canvas.addEventListener('webglcontextrestored', () => setTimeout(() => { if (game.mode === 'paused') sight(); }));

// The first picture comes first, and everything that will be seen later is made ready behind it.
fit(); stage.settle(); gauge.did('picture');
ui.show(); game.busy = false; go(); ui.lift().then(stage.warm);
