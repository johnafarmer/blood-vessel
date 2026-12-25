// The keyboard while she sails, and M anywhere. In a menu the keys belong to the menu.
const HOLDS = {
  KeyA: 'port', ArrowLeft: 'port', KeyD: 'starboard', ArrowRight: 'starboard', KeyW: 'more', ArrowUp: 'more', KeyS: 'less', ArrowDown: 'less',
  KeyC: 'down', Space: 'up', KeyV: 'swap',
};

export function keys({ fire, game, hold, playing, ui }) {
  /** The game took this key, so nobody else hears of it: the Esc that opens the pause must not close it again. */
  const mine = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  addEventListener('keydown', (e) => {
    // While Cmd is down a Mac tells of no other key coming up.
    if (e.key === 'Meta') for (const [code, name] of Object.entries(HOLDS)) hold(name, code, false);
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const name = HOLDS[e.code], pause = e.code === 'KeyP' || e.code === 'Escape', shot = e.code === 'KeyF', on = playing();
    ui.wake();
    if (!on || name || pause || shot) ui.device('keys');
    if (e.code === 'KeyM') { if (!e.repeat) ui.mute(); return mine(e); }
    if (!on || !(name || pause || shot)) return;
    mine(e);
    if (e.repeat) return;
    if (pause) game.pause(); else if (shot) fire(); else hold(name, e.code, true);
  }, true);
  addEventListener('keyup', (e) => { if (HOLDS[e.code]) hold(HOLDS[e.code], e.code, false); }, true);
}
