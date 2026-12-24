// The controls on the glass, for somebody who plays with their fingers. How they look and where they are; what a finger does with them is up to hands/touch.js.
import { drawn } from './art.js';
import { make } from './make.js';
import { NAMES } from './words.js';

/** The last beat, and the part of it in which the controls go with the light. */
const CLOSING = 9, GOES = [.5, .93];
/** How far the knob goes, as a part of the ring, and how far the ring turns along with the ship's wheel, in radians. */
const WAY = .3, TURNS = .22;

/** Puts them over the picture, `canvas`, and under everything that lies over it already. */
export function glass(canvas) {
  const element = make('div'), all = {}, knob = make('i');
  element.id = 'glass'; element.hidden = true;
  for (const name of ['view', 'pause', 'helm', 'up', 'down', 'fire']) {
    const it = all[name] = make('button', '', drawn(name === 'helm' ? 'ring' : name));
    it.type = 'button'; it.dataset.does = name; it.tabIndex = -1; it.setAttribute('aria-label', NAMES[name]);
    element.append(it);
  }
  all.helm.append(knob);
  canvas.after(element);
  const ring = all.helm.firstChild;
  let seen = false, bright = 1, turned = 0;
  const way = () => all.helm.offsetWidth * WAY;

  /** 1 while there is light to see them by, 0 once it is gone. */
  const light = (state) => (state.beat === CLOSING ? Math.min(Math.max((GOES[1] - state.beat_part) / (GOES[1] - GOES[0]), 0), 1) : 1);
  return {
    element, light, way,
    /** The control a finger landed on, or null. */
    what: (target) => target.closest('#glass button')?.dataset.does ?? null,
    /** Whether a place is still on a control, with a little room around it. */
    over(name, x, y) { const r = all[name].getBoundingClientRect(), far = 12; return x > r.left - far && x < r.right + far && y > r.top - far && y < r.bottom + far; },
    press(name, yes) { all[name]?.classList.toggle('held', yes); },
    /** Where the thumb is, in ways from the middle to the right and down. */
    thumb(x, y) { const far = Math.max(Math.hypot(x, y), 1), px = way(); knob.style.transform = x || y ? `translate(${x / far * px}px, ${y / far * px}px)` : ''; },
    show(yes, state, rising) {
      const now = light(state), on = yes && now > 0;
      if (on !== seen) { seen = on; element.hidden = !on; }
      if (!on) return;
      if (now !== bright) { bright = now; element.style.opacity = now; }
      // There is a way up only while she is folded or under, and it stays as long as it is held.
      const under = rising || state.fold > 0 || state.depth > 0;
      if (all.up.hidden === under) all.up.hidden = !under;
      const turn = state.calm ? 0 : Math.round(state.rudder * TURNS * 200) / 200;
      if (turn !== turned) { turned = turn; ring.style.transform = `rotate(${turn}rad)`; }
    },
  };
}
