// The gauge that stands while the game opens. It is in web/index.html, so it is seen before any of this runs. Here it is told what has truly been done, and it goes for
// good with the first lift.
import { make } from './make.js';
import { FAILED } from './words.js';

/** What each step of the start weighs, 100 together: its share of the time from the script to the first picture, measured with the card's programs made anew (two thirds) and
 * kept from last time (one third). The first three and the last two are named in web/main.js, `card` in view/stage.js, and the rest are the parts of the picture in the order
 * they are made. A part that is not here takes no time worth showing. */
export const STEPS = {
  script: 1, files: 1, blood: 1, card: 8,
  sky: 2, sea: 1, spray: 2, ship: 15, coast: 9,
  'ship/hull': 2, 'ship/gallery': 1, 'ship/deck': 1, 'ship/ribs': 4, 'ship/helm': 1, 'ship/rig': 6, 'coast/hooks': 11, 'life/skates': 1, 'life/boats': 2,
  'coast/floor': 3, 'coast/jaw': 2, 'coast/sinew': 5, 'coast/thorns': 2,
  programs: 4, picture: 15,
};

const loading = document.querySelector('#loading'), bar = loading.querySelector('[role="progressbar"]');
/** Milliseconds the page works on before it lets the browser paint, and the longest it waits for that. The very first frame of a page may take longer to come. */
const BREATH = 100, FIRST = 1000;
let done = 0, painted = -Infinity, line = Promise.resolve();

/** The next frame, and the moment after it is painted. A hidden page gets no frames, so it is never waited for long. */
const paint = () => (document.hidden || performance.now() - painted < BREATH ? null : new Promise((go) => {
  const on = () => { clearTimeout(late); painted = performance.now(); go(); }, late = setTimeout(on, painted > 0 ? BREATH : FIRST);
  requestAnimationFrame(() => setTimeout(on));
}));

// Whatever goes wrong before the lift ends the start. The browser reports it by itself, and here it is said where it can be read.
const watch = new AbortController();
/** What stands before the picture: the gauge, or the line that says it failed. */
let stands = loading;
function fail() {
  const line = make('p', FAILED);
  line.id = 'failed'; line.className = 'plain'; line.setAttribute('role', 'alert');
  watch.abort(); stands.replaceWith(line); stands = line;
}
for (const name of ['error', 'unhandledrejection']) addEventListener(name, fail, { signal: watch.signal });

export const gauge = {
  /** A step is done. With the picture everything is, also when a part of it was left out. */
  did(step) {
    done = step === 'picture' ? 100 : done + (STEPS[step] ?? 0);
    bar.setAttribute('aria-valuenow', done); loading.style.setProperty('--full', done / 100);
  },
  /** Lets the browser paint what was done, before more is. Whoever asks first goes on first. */
  turn: () => (line = line.then(paint)),
  /** Goes with the first lift, in so many milliseconds, and is not there for any other. */
  leave(long) {
    if (!stands) return;
    const it = stands; stands = null; watch.abort();
    it.setAttribute('aria-hidden', 'true'); it.style.transitionDuration = `${long}ms`; it.style.opacity = 0;
    setTimeout(() => it.remove(), long + 20);
  },
};
