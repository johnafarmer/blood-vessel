// Fingers, as many as there are. Each is followed by its own id from where it landed until it is lifted, and does one thing all the while: the helm, the harpoon,
// down, up, a small button, or, anywhere else, the view.
import { course, follow } from './feel.js';

/** How far a finger may wander and still be a tap, in pixels. */
const NEAR = 10;
/** The helm's dead middle, sideways and up, and how far its zero stays behind a thumb that slides on, in ways from the middle to all the way. */
const DEAD = [.12, .26], TRAILS = 1.35;
/** Seconds that down or up is held for somebody who presses it without a finger, as a screen reader does. */
const PRESSED = .6;

export function touch({ canvas, drag, fire, game, glass, hold, onSea, playing, state, ui }) {
  const fingers = new Map(), helm = { steer: 0, trim: 0 }, touches = (e) => e.pointerType !== 'mouse';
  const small = { view() { hold('swap', 'tap', true); hold('swap', 'tap', false); }, pause: () => game.pause() };

  function steer(f, e) {
    let x = e.clientX - f.x, y = e.clientY - f.y;
    const far = Math.hypot(x, y) / f.way, k = Math.max(1 - TRAILS / far, 0);
    if (k) { f.x += x * k; f.y += y * k; x -= x * k; y -= y * k; }
    [helm.steer, helm.trim] = course(x / f.way, -y / f.way, DEAD);
    glass.thumb(x / f.way, y / f.way);
  }
  function look(f, e) {
    const by = f.path.move(e);
    if (!by) return;
    hold('look', f.id, true); drag(...by);
  }

  function begin(e) {
    // Another finger on a helm that is held does nothing.
    const at = glass.what(e.target), does = at === 'helm' && [...fingers.values()].some((f) => f.does === 'helm') ? 'nothing' : at ?? 'look';
    const f = { id: e.pointerId, does, x: e.clientX, y: e.clientY, path: follow(e, NEAR), way: glass.way() };
    fingers.set(f.id, f);
    glass.press(does, true);
    if (does === 'fire') fire();
    if (does === 'look') hold('look', f.id, true);
    if (does === 'down' || does === 'up') hold(does, f.id, true);
    canvas.focus({ preventScroll: true });
    // The picture catches every finger, because a button under one may go while it is held.
    try { canvas.setPointerCapture(f.id); } catch { /* It was gone already. */ }
  }
  function move(e) {
    const f = fingers.get(e.pointerId);
    if (f?.does === 'helm') steer(f, e); else if (f?.does === 'look' || f?.does === 'fire') look(f, e);
  }
  function drop(id) {
    const f = fingers.get(id);
    if (!f) return;
    fingers.delete(id);
    hold('look', id, false);
    if (f.does === 'down' || f.does === 'up') hold(f.does, id, false);
    if (f.does === 'helm') { helm.steer = helm.trim = 0; glass.thumb(0, 0); }
    if (![...fingers.values()].some((other) => other.does === f.does)) glass.press(f.does, false);
  }
  function end(e) {
    move(e);
    const f = fingers.get(e.pointerId);
    drop(e.pointerId);
    if (f?.does === 'look' && f.path.click(e)) fire();
    if (small[f?.does] && glass.over(f.does, e.clientX, e.clientY)) small[f.does]();
  }

  addEventListener('pointerdown', (e) => {
    if (!touches(e)) return;
    ui.wake();
    // A touch in the last dark brings the pause, for there is nothing left to see that could be touched.
    const dark = !glass.light(state);
    ui.device('touch');
    if (!playing() || !onSea(e.target)) return;
    if (dark) game.pause(); else begin(e);
  }, true);
  addEventListener('pointermove', (e) => { if (touches(e)) move(e); });
  addEventListener('pointerup', (e) => { if (touches(e)) { ui.wake(); end(e); } });
  addEventListener('pointercancel', (e) => drop(e.pointerId));
  // A button loses its finger to the picture right at the start. Only when the picture loses it is it gone.
  addEventListener('lostpointercapture', (e) => { if (e.target === canvas) drop(e.pointerId); });
  // No mouse, no click, no magnifier and no page that moves comes after a finger on the sea.
  for (const name of ['touchstart', 'touchmove']) addEventListener(name, (e) => { if (e.cancelable && playing() && onSea(e.target)) e.preventDefault(); }, { passive: false });
  glass.element.addEventListener('contextmenu', (e) => e.preventDefault());
  // So a click that does come was made without a finger.
  glass.element.addEventListener('click', (e) => {
    const does = glass.what(e.target);
    if (!playing() || !does) return;
    if (does === 'fire') fire();
    if (does === 'down' || does === 'up') { hold(does, 'press', true); setTimeout(() => hold(does, 'press', false), PRESSED * 1000); }
    small[does]?.();
  });
  return {
    get steer() { return helm.steer; }, get trim() { return helm.trim; },
    letGo() { for (const id of [...fingers.keys()]) drop(id); },
  };
}
