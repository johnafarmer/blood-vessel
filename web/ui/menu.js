// The menus over the picture: the title's and the pause's, and in both the settings and the controls. One thing has the focus, and a pair of spears points at it. Keys,
// mouse, fingers and pads all move that one focus.
import { compass, crest } from './art.js';
import { make, spell, take } from './make.js';
import { BACK, CONTROLS, FIVE, HANDS, MAIN_MENU, OFF, ON, PAUSED, RESUME, RESUME_VOYAGE, SAIL, SETTINGS, TITLE } from './words.js';

const WAYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
/** One step of a slider, of 100. */
const STEP = 5;
/** Pixels a spear keeps from the edge of what can be seen of the picture, and the shortest one. */
const EDGE = 5, SHORT = 11;

export function menus({ settings, game, ui }) {
  const box = document.querySelector('#menu'), canvas = document.querySelector('#ocean'), spears = [make('i'), make('i')];
  let sheet = make('section'), home = null, view = null, on = null;
  const shade = make('div'), deep = make('div');
  shade.className = 'shade'; deep.className = 'shade deep'; spears.forEach((it, i) => { it.className = 'spear'; it.setAttribute('aria-hidden', 'true'); });
  box.append(shade, deep, sheet, ...spears);

  // What a view is made of.
  const entry = (name, text, act) => {
    const it = make('button', '', make('span', text)); it.type = 'button'; it.className = 'entry'; it.dataset.thing = name;
    it.addEventListener('click', () => { if (!game.busy) { focus(it); act(); } });
    return it;
  };
  const into = (name, text) => entry(name, text, () => put(name));
  const heading = (text, ...inside) => { const it = make('h1', inside.length ? '' : text, ...inside); it.id = 'heading'; if (inside.length) it.setAttribute('aria-label', text); return it; };
  const group = (...inside) => { const it = make('div', '', ...inside); it.className = 'group'; return it; };
  const slider = (name) => {
    const bar = make('input'), it = make('label', '', make('span', FIVE[name]), bar); it.className = 'row'; bar.type = 'range'; bar.min = 0; bar.max = 100; bar.step = STEP; bar.dataset.thing = name;
    bar.value = Math.round(settings.get(name) * 100); bar.addEventListener('input', () => settings.set(name, bar.value / 100));
    // Pressed anywhere it goes there, and it follows the finger that holds it. Left to itself a phone moves it only when its small point is met.
    const go = (e) => { const { left, width } = bar.getBoundingClientRect(), was = bar.value; bar.value = (e.clientX - left) / width * 100; if (bar.value !== was) bar.dispatchEvent(new Event('input')); };
    bar.addEventListener('pointerdown', (e) => { if (e.button || game.busy) return; bar.setPointerCapture(e.pointerId); go(e); });
    bar.addEventListener('pointermove', (e) => { if (bar.hasPointerCapture(e.pointerId)) go(e); });
    for (const native of ['mousedown', 'touchstart']) bar.addEventListener(native, (e) => e.preventDefault(), { passive: false });
    return it;
  };
  const toggle = (name) => {
    const says = make('b'), it = make('button', '', make('span', FIVE[name]), says), tell = () => { says.textContent = settings.get(name) ? ON : OFF; it.setAttribute('aria-checked', settings.get(name)); };
    it.type = 'button'; it.className = 'row'; it.dataset.thing = name; it.setAttribute('role', 'switch'); it.setAttribute('aria-label', FIVE[name]); it.tell = tell; tell();
    it.addEventListener('click', () => { if (game.busy) return; focus(it); settings.set(name, !settings.get(name)); });
    return it;
  };
  const back = () => { const it = entry('back', BACK, () => api.back()); it.classList.add('back'); return it; };
  const rows = () => {
    const list = make('dl');
    for (const [does, by] of HANDS) if (by[ui.hand]) { const it = make('div', '', make('dt', does), make('dd', '', ...spell(by[ui.hand], by[ui.hand].every((part) => !/^\w/.test(part))))); it.className = 'row'; list.append(it); }
    return list;
  };
  const VIEWS = {
    title: () => [heading(TITLE, crest()), compass(), group(game.kept ? entry('resume', RESUME_VOYAGE, game.resume) : entry('sail', SAIL, game.sail), into('settings', SETTINGS), into('controls', CONTROLS))],
    pause: () => [heading(PAUSED), compass(), group(entry('resume', RESUME, game.resume), into('settings', SETTINGS), into('controls', CONTROLS), entry('home', MAIN_MENU, game.home))],
    settings: () => [heading(SETTINGS), compass(), group(slider('sound'), slider('sense'), toggle('flip_x'), toggle('flip_y'), toggle('calm')), back()],
    controls: () => [heading(CONTROLS), compass(), rows(), back()],
  };

  const things = () => [...sheet.querySelectorAll('[data-thing]')];
  /** Puts up a view, with the focus on one of its things or the first. */
  function put(name, thing) {
    view = name;
    const was = sheet; sheet = make('section', '', ...VIEWS[name]()); sheet.className = `sheet ${name}`; sheet.setAttribute('aria-labelledby', 'heading');
    if (home === 'pause') { sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); }
    was.replaceWith(sheet); box.dataset.view = name; box.dataset.home = home;
    focus(things().find((it) => it.dataset.thing === thing) ?? things()[0], false);
  }
  function focus(it, glide = true) {
    if (!it) return;
    on = it; for (const other of things()) (other.closest('.row') ?? other).classList.toggle('on', other === it);
    take(it); aim(glide);
  }
  /** Points the spears at what has the focus: from both sides at its word, or at its whole row. */
  function aim(glide = false) {
    if (!on || !home) return;
    const row = on.closest('.row'), at = (row ?? on.firstChild).getBoundingClientRect(), size = parseFloat(getComputedStyle(on).fontSize), gap = row ? size * .35 : size * .5;
    // A notch and a rounded corner are kept clear on both sides: the menu's padding is what they take.
    const safe = getComputedStyle(box), room = Math.min(at.left - parseFloat(safe.paddingLeft), innerWidth - parseFloat(safe.paddingRight) - at.right, (row && parseFloat(getComputedStyle(row.parentElement).columnGap)) || Infinity) - gap - EDGE, long = Math.max(Math.min(size * 2, room), SHORT), y = at.top + at.height / 2;
    box.classList.toggle('still', !glide);
    [at.left - gap - long, at.right + gap].forEach((x, i) => { spears[i].style.width = `${long}px`; spears[i].style.transform = `translate(${x}px, ${y}px) translateY(-50%)${i ? ' scaleX(-1)' : ''}`; });
    if (!glide) { box.offsetWidth; box.classList.remove('still'); }
  }

  const api = {
    get open() { return home !== null; },
    /** `title`, `pause` or null for none. */
    show(which) {
      // Between two scenes it comes and goes in the dark, at once.
      box.classList.toggle('cut', game.busy); home = which; box.hidden = false; box.inert = !which; box.classList.toggle('open', !!which); canvas.inert = !!which;
      if (which) put(which); else on = null;
    },
    move(dx, dy) {
      if (!home || game.busy) return;
      const all = things();
      if (dy) return focus(all[(all.indexOf(on) + dy + all.length) % all.length]);
      if (!dx || !on) return;
      if (on.type === 'range') { on.value = +on.value + dx * STEP; on.dispatchEvent(new Event('input')); } else if (on.getAttribute('role') === 'switch' && (on.getAttribute('aria-checked') === 'true') !== dx > 0) on.click();
    },
    press() { if (home && !game.busy && on && on.type !== 'range') on.click(); },
    back() {
      if (!home || game.busy) return;
      if (view !== home) put(home, view); else if (home === 'pause') game.resume();
    },
    /** Another hand is in use, and the controls are its own. The list keeps the height it has, so nothing under it moves away from the finger that is just coming down. */
    hand() {
      if (!home || view !== 'controls') return;
      const was = sheet.querySelector('dl'), list = rows(); list.style.height = `${was.getBoundingClientRect().height}px`; was.replaceWith(list);
    },
  };

  // The keyboard. It hears a key before the ship does, and keeps what is its own.
  addEventListener('keydown', (e) => {
    if (!home || e.ctrlKey || e.metaKey || e.altKey || e.code === 'KeyM') return;
    const way = WAYS[e.code], does = way || ['Tab', 'Enter', 'NumpadEnter', 'Space', 'Escape', 'KeyP'].includes(e.code);
    ui.wake(); take(on); if (!does) return;
    e.preventDefault(); e.stopImmediatePropagation(); ui.device('keys');
    if (way) return api.move(...way);
    if (e.code === 'Tab') return api.move(0, e.shiftKey ? -1 : 1);
    if (e.repeat) return;
    if (e.code === 'Escape') api.back(); else if (e.code === 'KeyP') { if (home === 'pause') game.resume(); } else api.press();
  }, true);
  // Letting Space go would press the thing once more.
  addEventListener('keyup', (e) => { if (home && e.code === 'Space') e.preventDefault(); }, true);

  // Mouse and fingers. Only a mouse that moves takes the focus along, not one that lies under a menu that opens.
  const thing = (e) => { const it = e.target.closest?.('[data-thing], label.row'); return it?.matches('label') ? it.querySelector('input') : it; };
  box.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || (!e.movementX && !e.movementY)) return; ui.device('keys'); const it = thing(e); if (it && it !== on && !e.buttons) focus(it); });
  box.addEventListener('pointerdown', (e) => { ui.wake(); ui.device(e.pointerType === 'touch' ? 'touch' : 'keys'); if (thing(e)) focus(thing(e)); else take(on); });
  // Nothing beside the things takes the focus away.
  box.addEventListener('mousedown', (e) => { if (!thing(e)) e.preventDefault(); });
  box.addEventListener('focusin', (e) => { const it = thing(e); if (it && it !== on) focus(it); });
  box.addEventListener('contextmenu', (e) => e.preventDefault());
  // The page has the keyboard, for the first time or again.
  addEventListener('focus', () => { if (home) take(on); });
  addEventListener('resize', () => { const list = sheet.querySelector('dl'); if (list) list.style.height = ''; aim(); });
  // A setting that was changed elsewhere, the sound by its key for one.
  settings.on((name, value) => { const it = things().find((one) => one.dataset.thing === name); if (it?.type === 'range') it.value = Math.round(value * 100); else it?.tell(); });
  return api;
}
