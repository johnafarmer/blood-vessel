// Four small lanterns that hang on bent arms from the bulwark. Each is a weight on a short chain in the world, not on the ship, so it stays behind when she rolls, swings back, and takes its light along.
import { cap, deck, inside } from './form.js';
import { LANTERNS } from './lights.js';
import { Shape, TURN, place } from './shape.js';

/** The length of the chain, a step in seconds, and the cosine of the widest swing. */
const LONG = .40, STEP = 1 / 120, FAR = .64, PLACES = [[-10.4, -1], [-10.4, 1], [4.0, -1], [4.0, 1]];
/** Where each one hangs from. */
export const HOOKS = PLACES.map(([z, side]) => [side * (inside(z) - .52), Math.max(cap(z) + .62, deck(z) + 1.75), z]);

export function create({ ship, kit, skins }) {
  const { THREE } = kit, arms = new Shape(), body = new Shape(), look = [1, .6, .5, 0];
  PLACES.forEach(([z, side], i) => { const [x, y] = HOOKS[i], foot = [side * (inside(z) + .12), cap(z) + .02, z]; arms.sweep([foot, [foot[0], y - .22, z], [foot[0] - side * .20, y + .06, z], [x + side * .04, y + .03, z], [x, y - .02, z]], (t) => .030 * (1 - t * .5), { steps: 22, around: 8, up: [0, 0, 1], look }); arms.lathe([[0, 0], [.075, 0], [.07, .03], [.035, .06]], { around: 12, turn: place(foot), look }); });
  // The lantern: a chain, a cap, six bars around a flame. It hangs from 0 down.
  for (let k = 0; k < 3; k++) body.ring(.022, .006, { steps: 12, around: 5, turn: place([0, -.03 - k * .036, 0], [0, k * Math.PI / 2, 0]), look });
  body.lathe([[0, -.13], [.018, -.135], [.03, -.16], [.075, -.20], [.092, -.215], [.092, -.23], [.07, -.235]], { around: 18, look }); body.lathe([[.066, -.425], [.086, -.43], [.086, -.45], [.05, -.47], [.02, -.49], [.012, -.515], [0, -.52]], { around: 18, look });
  for (let k = 0; k < 6; k++) { const a = k / 6 * TURN; body.sweep([[Math.sin(a) * .076, -.23, Math.cos(a) * .076], [Math.sin(a) * .090, -.33, Math.cos(a) * .090], [Math.sin(a) * .076, -.43, Math.cos(a) * .076]], () => .0065, { steps: 8, around: 5, look }); }
  const metal = skins.bronze(), fixed = kit.casts(new THREE.Mesh(arms.geometry, metal)); fixed.frustumCulled = false; ship.add(fixed);
  const shape = body.geometry, all = HOOKS.map((hook, i) => {
    const glass = new Shape().carry('aLamp', LANTERNS + i).lathe([[.055, -.24], [.070, -.33], [.055, -.42]], { around: 14, look }).geometry, uv = glass.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, .5, .5 + (glass.attributes.position.getY(k) + .33) * 3);
    const it = new THREE.Group(); it.position.set(...hook); it.add(kit.casts(new THREE.Mesh(shape, metal)), new THREE.Mesh(glass, skins.glow())); it.userData.tiny = true; ship.add(it);
    return { it, hook: new THREE.Vector3(...hook), at: new THREE.Vector3(), was: new THREE.Vector3(), top: new THREE.Vector3(), before: new THREE.Vector3(), light: skins.shared.uGlow.value[LANTERNS + i], late: 0, known: false, begun: false };
  });
  const q = new THREE.Quaternion(), from = new THREE.Vector3(), way = new THREE.Vector3(), held = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  return { update(s, dt) {
    from.fromArray(s.ship_pos); q.fromArray(s.ship_quat);
    for (const l of all) {
      l.top.copy(l.hook).applyQuaternion(q).add(from);
      if (!l.known || l.top.distanceTo(l.before) > 4) { l.at.copy(l.top).addScaledVector(down, LONG); l.was.copy(l.at); l.before.copy(l.top); l.known = true; l.begun = false; l.rise = undefined; l.late = 0; }
      const n = Math.min(Math.floor((l.late + dt) / STEP), 16); l.late = Math.min(l.late + dt - n * STEP, STEP);
      // It begins hanging still on a ship that already sails, so it has her way from the first moment.
      if (n && !l.begun) { way.copy(l.top).sub(l.before); if (way.lengthSq() > 0) { l.was.copy(l.at).addScaledVector(way, -1 / n); l.begun = true; } }
      // Up and down it goes with her: where the bow drops faster than things fall, its chain stays taut. Only what goes sideways swings it.
      if (n) { const rise = (l.top.y - l.before.y) / n; l.was.y -= rise - (l.rise ?? rise); l.rise = rise; }
      for (let k = 1; k <= n; k++) {
        // The air goes with the ship, so it is slowed against her and not against the sea.
        const mx = (l.top.x - l.before.x) / n, my = (l.top.y - l.before.y) / n, mz = (l.top.z - l.before.z) / n, x = l.at.x, y = l.at.y, z = l.at.z, keep = .982; held.lerpVectors(l.before, l.top, k / n);
        l.at.set(x + (x - l.was.x - mx) * keep + mx, y + (y - l.was.y - my) * keep + my - 9.8 * STEP * STEP, z + (z - l.was.z - mz) * keep + mz); l.was.set(x, y, z);
        way.copy(l.at).sub(held).setLength(LONG); l.at.copy(held).add(way);
      }
      if (n) l.before.copy(l.top);
      // Back on the ship: which way it hangs, and where its light is now.
      way.copy(l.at).sub(l.before).applyQuaternion(q.invert()).normalize(); q.invert();
      // Its arm lets it go so far and no further.
      const out = Math.hypot(way.x, way.z); if (way.y > -FAR) { const k = Math.sqrt(1 - FAR * FAR) / (out || 1); way.set(way.x * k, -FAR, way.z * k); held.copy(way).applyQuaternion(q).multiplyScalar(LONG).add(l.before); l.was.add(held).sub(l.at).lerp(held, .5); l.at.copy(held); } if (s.shudder > 0) way.x += Math.sin(s.time * 29 + l.hook.z) * s.shudder * .12;
      l.it.quaternion.setFromUnitVectors(down, way.normalize()); l.light.x = l.hook.x + way.x * .33; l.light.y = l.hook.y + way.y * .33; l.light.z = l.hook.z + way.z * .33;
    }
  } };
}
