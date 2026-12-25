// The mouse: a drag with the main button turns the view, a click fires where the view looks, as it is let go.
import { follow } from './feel.js';

/** How far it goes before it turns the view, in pixels. */
const NEAR = 4;

export function mouse({ canvas, drag, fire, hold, onSea, playing, ui }) {
  let press = null;
  const mine = (e) => press && e.pointerId === press.id;
  function begin(e) {
    press = { id: e.pointerId, path: follow(e, NEAR), alone: true };
    hold('look', 'mouse', true);
    canvas.focus({ preventScroll: true });
    try { canvas.setPointerCapture(e.pointerId); } catch { /* It was gone already. */ }
  }
  function letGo() { press = null; hold('look', 'mouse', false); }
  function move(e) { const by = press.path.move(e); if (by) drag(...by); }
  const inside = (e) => e.clientX >= 0 && e.clientY >= 0 && e.clientX < canvas.clientWidth && e.clientY < canvas.clientHeight;
  function end(e) { move(e); const click = press.alone && inside(e) && press.path.click(e); letGo(); if (click) fire(); }

  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    ui.wake(); ui.device('keys');
    if (!press && !e.button && playing() && onSea(e.target)) begin(e);
  }, true);
  // While one button is down, the others come and go as moves. A press that another button joined is no click, nor is one whose end was never told.
  addEventListener('pointermove', (e) => {
    if (!mine(e)) return;
    if (e.buttons !== 1) press.alone = false;
    if (e.buttons & 1) move(e); else end(e);
  });
  addEventListener('pointerup', (e) => { if (mine(e)) end(e); });
  for (const name of ['pointercancel', 'lostpointercapture']) addEventListener(name, (e) => { if (mine(e)) letGo(); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return { letGo };
}
