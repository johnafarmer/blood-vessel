// The hands that play the act for tools/play.mjs. They see what a player sees, the ship, the needle, what swims near and the boats, and have a player's faults:
// they are late, they aim beside, and they do not always lead a shot.
import { KEYS } from '../web/sim.js';

/** late: seconds until something new is answered. off: how far the aim strays, in radians. leads: how much of the right lead is given. sail: the trim it likes. */
const GOOD = { late: .25, off: .010, leads: .95, sail: 1, hand: 9 };
const AVERAGE = { late: 1.1, off: .05, leads: .55, sail: .85, hand: 4, strays: true };
export const STYLES = {
  good: GOOD,
  average: AVERAGE,
  /** Fires at everything the moment it is in range, at full sail. */
  eager: { ...GOOD, eager: true },
  /** Touches nothing. The world waits. */
  idle: { idle: true, endless: true, most: 420 },
  /** Will not dive, sails away, and dives when everybody else is saving boats. */
  stubborn: { ...AVERAGE, stubborn: true, most: 3600 },
  /** Hunts well, and is far off to one side before the dawn. */
  wide: { ...GOOD, wide: true, most: 1800 },
  /** Stays below from the night on. */
  under: { ...GOOD, under: true },
  /** Holds every key and clicks all the time. */
  every: { every: true, endless: true, most: 420 },
};

const TURN = Math.PI * 2, near = (a) => a - TURN * Math.floor(a / TURN + .5), clamp = (x, lo, hi) => Math.min(Math.max(x, lo), hi);
const heading = (v) => Math.atan2(v[0], -v[2]), climb = (v) => Math.atan2(v[1], Math.hypot(v[0], v[2])), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], long = (v) => Math.hypot(...v);
function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export function player(sim, name, seed) {
  const how = STYLES[name], { state: s } = sim, roll = dice(seed * 77 + name.length), held = {}, was = new Map();
  let think = 0, beat = -1, beatAt = 0, off = [0, 0], wait = 0, stray = 0, straying = 0, seenAt = {}, holdsAt = 0, told = false, upAt = 0;
  const press = (key, on) => { if (!!held[key] !== on) { held[key] = on; sim.key(KEYS[key], on ? 1 : 0); } };
  const none = () => { for (const k of Object.keys(held)) press(k, false); };
  const newOff = () => { const a = roll() * TURN, r = Math.sqrt(-2 * Math.log(roll() + 1e-9)) * how.off; off = [Math.cos(a) * r, Math.sin(a) * r]; };

  function steer(to) { const by = near(to - s.heading), turns = Math.abs(by) > .13; press('starboard', turns && by > 0); press('port', turns && by < 0); }
  function trim(want) { press('more', s.sail < want - .06); press('less', s.sail > want + .06); }
  /** Holds a depth. It lets go of the way up before that would bring her out. */
  function keep(depth) { const by = clamp(depth, 17, 115) - s.depth; press('down', by > 5); press('up', by < -5 && s.depth > 19); }

  /** Turns the view to a place that moves, and answers whether the aim is on it, as far as this player can tell. */
  function aim(id, at, dt) {
    const p = [...at], old = was.get(id), t = s.time; let go = [0, 0, 0];
    if (old && t > old.t) { const k = 1 / (t - old.t); go = sub(p, old.p).map((v, i) => old.go[i] + (v * k - old.go[i]) * .25); }
    was.set(id, { p, t, go });
    const to = sub(p, s.eye_pos), far = long(to), late = far / 82 * how.leads, goal = to.map((v, i) => v + (go[i] - 0) * late);
    const yaw = near(heading(goal) + off[0] - heading(s.aim_dir)), pitch = climb(goal) + off[1] - climb(s.aim_dir), k = 1 - Math.exp(-how.hand * dt);
    sim.look(yaw * k, pitch * k);
    return Math.hypot(yaw, pitch) < .012 + how.off * .4 && far < 145;
  }
  function shoot(on, dt) {
    wait -= dt;
    if (on && wait <= 0 && (s.guns[0].loaded >= 1 || s.guns[1].loaded >= 1)) { sim.click(); newOff(); wait = how.late + roll() * how.late; }
  }
  const nearest = (most) => { let best = -1, far = most; for (let i = 0; i < 4; i++) { const p = s.prey[i]; if (!p.kind || p.dying > 0) continue; const d = long(sub(p.pos, s.ship_pos)); if (d < far) { far = d; best = i; } } return [best, far]; };

  /** The big one is up there: it broke through the surface, or swims just under it, and this player has seen it. */
  function follows() {
    const big = s.prey[3], up = big.kind === 3 && !big.dying && big.pos[1] > (s.depth > 0 || upAt ? -8 : 0);
    upAt = up ? upAt || s.time : 0; return upAt && s.time - upAt > how.late * 2;
  }

  function hunt(dt) {
    const [i, far] = nearest(how.eager ? 175 : 165), since = s.time - beatAt;
    if (how.stubborn) press('down', false);
    else if (s.beat === 4 && !how.under && follows()) { if (s.depth > 0) rise(); else { press('up', false); press('down', false); } trim(how.sail); }
    else if (!s.fold && !s.depth) { press('down', since > 6 + how.late * 8 && s.beat !== 4 || since > 14 + how.late * 6); trim(how.sail); }
    else if (s.sealed && i >= 0) keep(8 - s.prey[i].pos[1]);
    else if (s.sealed) keep(34);
    if (i < 0) { shoot(false, dt); return steer(s.heading + s.needle); }
    // Not into it, but beside it, and slower when it is near.
    trim(far < 45 ? .35 : how.sail);
    steer(s.heading + s.needle + (far < 40 ? .5 : 0));
    if (far < 150) shoot(aim(i, s.prey[i].pos, dt), dt);
  }

  /** Back up on the surface, once and for all. */
  function rise() { press('down', false); press('up', s.depth > 0 || s.fold > .9); }
  const out = () => Math.atan2(s.ship_pos[0] - s.void_pos[0], -(s.ship_pos[2] - s.void_pos[2]));

  function save(dt) {
    let best = -1, far = 150; const now = s.time;
    // It takes most people a while to understand what is happening, and they only know of what is in front of them.
    if (how.strays && now - beatAt < 9) return trim(1);
    const inView = (p) => Math.abs(near(heading(sub(p, s.eye_pos)) - heading(s.aim_dir))) < .7;
    s.boats.forEach((b, i) => { if (b.state !== 2) { delete seenAt[i]; return; } if (inView(b.pos) || !how.strays) seenAt[i] ??= now; const d = long(sub(b.pos, s.ship_pos)); if (d < far && now - seenAt[i] > how.late * 2.5) { far = d; best = i; } });
    const lines = s.boats.filter((b) => b.state === 3).length; trim(1);
    // One who has played before sails out from the first moment. The others turn once a line holds, and it takes them a moment to understand.
    if (lines) holdsAt ||= now; else holdsAt = 0;
    if (!how.strays || (holdsAt && now - holdsAt > 1.5)) steer(out()); else if (best >= 0) steer(heading(sub(s.boats[best].pos, s.ship_pos))); else if (now - beatAt > 25) steer(out()); else { press('port', false); press('starboard', false); }
    if (best >= 0) shoot(aim(`b${best}`, s.boats[best].pos, dt), dt);
    // Nothing in front: look from side to side for where they come from.
    else sim.look(clamp(near(s.heading + 1.3 * Math.sin(now * .9) - heading(s.aim_dir)), -.6, .6) * how.hand * dt, -climb(s.aim_dir) * dt);
  }

  function move(dt) {
    if (how.idle) return;
    if (how.every) { for (const k of Object.keys(KEYS)) if (k !== 'swap') press(k, true); sim.click(); press('swap', Math.floor(s.time) % 9 === 0); return sim.look(.05, .02 * Math.sin(s.time)); }
    if (s.beat !== beat) { beat = s.beat; beatAt = s.time; none(); newOff(); }
    think -= dt;
    // Now and then somebody looks at the sea instead.
    if (how.strays && s.beat < 7) { stray -= dt; if (stray < 0) { stray = 35 + roll() * 40; straying = 3 + roll() * 6; } if (straying > 0) { straying -= dt; none(); return; } }
    if (how.stubborn && s.beat < 7) {
      press('down', false); trim(1);
      // Away from everything, but it does look over the side at what swims by.
      if (s.beat < 5) { const [i, far] = nearest(120); steer(i >= 0 && far < 90 ? s.heading + s.needle : Math.PI * .8); if (i >= 0) shoot(aim(i, s.prey[i].pos, dt), dt); return; }
      return steer(Math.PI * .8);
    }
    if (s.beat === 0) { trim(how.sail); return steer(s.time < 14 ? .5 : s.heading + s.needle); }
    if (s.beat === 1 || s.beat === 2 || s.beat === 4) return hunt(dt);
    if (s.beat === 3) {
      trim(how.sail); if (how.eager) return hunt(dt); if (how.under && s.sealed) { none(); return steer(s.heading + s.needle); }
      // The average player follows the light until something tells them to come up.
      if (how.strays && s.say === 8 && s.say_seen > .9) told = true;
      if (s.depth > 0 && (!how.strays || told || s.fold < .9)) rise(); else press('up', false);
      return steer(s.heading + s.needle);
    }
    if (s.beat < 7) {
      trim(how.sail);
      if (how.under) { if (!s.fold && !s.depth) press('down', true); else { press('down', false); press('up', false); } } else if (s.depth > 0) rise(); else none();
      if (how.wide && (s.beat === 5 || s.time - beatAt < 60)) return steer(Math.PI / 2);
      return s.beat === 5 && s.time - beatAt < 40 && how.strays ? undefined : steer(s.heading + s.needle);
    }
    press('up', false);
    // Most people look first at what comes up in front of them, and only then turn.
    if (s.beat === 7) { trim(1); return how.strays || how.wide ? (s.time - beatAt < 15 ? undefined : steer(out())) : steer(out()); }
    if (s.beat === 8) { if (how.stubborn) { press('down', s.time - beatAt > 10); return steer(out()); } return save(dt); }
    none();
  }
  return { move };
}
