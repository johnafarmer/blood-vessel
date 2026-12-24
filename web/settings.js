// The five settings. They hold for this visit only: nothing is stored.
const less = matchMedia('(prefers-reduced-motion: reduce)'), hear = new Set();
/** sound: 0 silent to 1. sense: how fast the view answers, .5 is its natural speed. flip_x, flip_y: the look inverted. calm: less movement. */
const now = { sound: 1, sense: .5, flip_x: false, flip_y: false, calm: less.matches };
let chosen = false;

function put(name, value) {
  if (now[name] === value) return;
  now[name] = value;
  for (const tell of [...hear]) tell(name, value);
}
// What the system asks for holds until the player has said what they want.
less.addEventListener('change', () => { if (!chosen) put('calm', less.matches); });

export const settings = {
  get: (name) => now[name],
  set(name, value) { if (name === 'calm') chosen = true; put(name, typeof now[name] === 'number' ? Math.min(Math.max(value, 0), 1) : !!value); },
  /** Calls `tell(name, value)` at every change. Answers a function that ends it. */
  on(tell) { hear.add(tell); return () => { hear.delete(tell); }; },
};
