// The mouse: a drag with the main button turns the view, a short click fires where the view looks.
import { follow } from './feel.js';

/** The little shake of a click, in pixels. */
const NEAR = 4;

export function mouse({ canvas, drag, fire, hold, onSea, playing, ui }) {
  let press = null;
  const mine = (e) => press && e.pointerId === press.id;
  function begin(e) {
    press = { id: e.pointerId, path: follow(e, NEAR) };
    hold('look', 'mouse', true);
    canvas.focus({ preventScroll: true });
    try { canvas.setPointerCapture(e.pointerId); } catch { /* It was gone already. */ }
  }
  function letGo() { press = null; hold('look', 'mouse', false); }
  function move(e) { const by = press.path.move(e); if (by) drag(...by); }
  function end(e) { move(e); const click = press.path.click(e); letGo(); if (click) fire(); }

  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    ui.wake(); ui.device('keys');
    if (!press && !e.button && playing() && onSea(e.target)) begin(e);
  }, true);
  // While one button is down, the others come and go as moves.
  addEventListener('pointermove', (e) => { if (mine(e)) { if (e.buttons & 1) move(e); else end(e); } });
  addEventListener('pointerup', (e) => { if (mine(e)) end(e); });
  for (const name of ['pointercancel', 'lostpointercapture']) addEventListener(name, (e) => { if (mine(e)) letGo(); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return { letGo };
}
