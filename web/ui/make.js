// Elements out of words.
import { drawn } from './art.js';
import { NAMES } from './words.js';

export const make = (tag, text, ...inside) => { const it = document.createElement(tag); if (text) it.textContent = text; it.append(...inside); return it; };

/** A row of words.js as elements: a key, a picture of a control, or plain words. With `named` a picture says to a screen reader what it is. */
export const spell = (row, named = true) => row.map((part) => {
  if (Array.isArray(part)) return make('kbd', part[0]);
  const which = part.match(/^\{(\w+)\}$/)?.[1];
  return which ? drawn(which, named ? NAMES[which] : '') : make('span', part);
});

/** Gives something the keyboard, where the page may have it. A frame that nobody has touched yet may not, and asking there only fills the console. */
export const take = (it) => { if (it && document.activeElement !== it && (document.hasFocus() || navigator.userActivation?.isActive)) it.focus({ preventScroll: true }); };
