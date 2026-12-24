// Harpoons, the lines they carry, what a shot and a hit throw up, and the pearl that comes home along the line.
import { clay } from './clay.js';
import { BUBBLE, DROP, FLASH, SPARK, VAPOR } from './sparks.js';
import { PEARL } from './skate_shape.js';

const FLYING = 1, STUCK = 2, REELING = 3;

/** A barbed bolt, its point toward -Z, 2.4 long, its middle at the origin. */
function bolt(kit) {
  const c = clay(kit), no = () => [0, 0, 0, 0];
  c.paint('#2b201b').rod(10, 9, (t) => [0, 0, .98 - t * 1.62], (t) => .030 + .008 * Math.sin(t * Math.PI) + (t > .93 ? .012 : 0), no);
  for (const z of [.92, .40, -.18, -.56]) c.paint('#4a3324').rod(3, 9, (t) => [0, 0, z + .05 - t * .10], (t) => .046 + .008 * Math.sin(t * Math.PI), no);
  // Black cord where the head is bound in.
  c.paint('#0c0809').rod(26, 6, (t) => [Math.cos(t * 44) * .040, Math.sin(t * 44) * .040, -.58 - t * .13], () => .011, no);
  // The head is one long tooth of ivory with four barbs that point back.
  c.paint('#e6d6b8').rod(12, 7, (t) => [0, .010 * Math.sin(t * 3), -.60 - t * .74], (t) => .044 * Math.pow(1 - t, .75) + .003 * (1 - t), no);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .4, z = k % 2 ? -.98 : -.82, x = Math.cos(a), y = Math.sin(a); c.rod(7, 5, (t) => { const r = .012 + .125 * Math.pow(t, 1.25); return [x * r, y * r, z + .015 * t + .20 * t * t]; }, (t) => .019 * Math.pow(1 - t, .8) + .0008, no); }
  // A ring behind for the line, and three thin vanes.
  c.paint('#1b1412').rod(18, 5, (t) => [Math.cos(t * 6.283) * .058, 0, 1.04 + Math.sin(t * 6.283) * .058], () => .013, no);
  c.paint('#cdbb9c'); for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5, x = Math.cos(a), y = Math.sin(a); c.rod(6, 4, (t) => [x * (.03 + .075 * Math.sin(t * 2.6)), y * (.03 + .075 * Math.sin(t * 2.6)), .50 + t * .42], (t) => .010 * Math.sin(t * Math.PI) + .002, no); }
  return c.done();
}

export function create({ scene, kit, state, sparks, height }) {
  const { THREE } = kit, shape = bolt(kit), skin = kit.solid({ vertexColors: true, roughness: .34, metalness: .25, head: '#include <noise>', surface: 'float worn = noise(vPlace * vec3(60., 60., 14.)); diffuseColor.rgb *= .65 + .6 * worn; roughnessFactor = mix(.22, .6, worn);' });
  const SEGMENTS = 120, at = [], faces = []; for (let i = 0; i <= SEGMENTS; i++) { at.push(i / SEGMENTS, -1, 0, i / SEGMENTS, 1, 0); if (i < SEGMENTS) { const a = i * 2; faces.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const strip = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)).setIndex(faces);
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const V = () => new THREE.Vector3(), q = new THREE.Quaternion(), ship = new THREE.Quaternion(), ahead = new THREE.Vector3(0, 0, -1), a = V(), b = V(), gun = [V(), V()], mouth = [V(), V()], sail = V(), spot = V(), side = V(), dir = V();

  const all = Array.from({ length: 6 }, () => {
    const it = new THREE.Mesh(shape, skin), u = { uGun: { value: V() }, uEnd: { value: V() }, uHang: { value: new THREE.Vector4() }, uLit: { value: 0 } };
    const line = new THREE.Mesh(strip, kit.shader({ ...over, side: THREE.DoubleSide, uniforms: u, vertexShader: '#include <life_line_vert>', fragmentShader: '#include <life_line>' }));
    it.frustumCulled = line.frustumCulled = false; line.renderOrder = 7; scene.add(it, kit.onClear(line)); it.visible = line.visible = false;
    return { it, line, u, was: 0, held: 0, sag: 0, fall: 0, ring: 0, since: 0, coil: 0, last: V(), spot: V(), wound: V(), turn: new THREE.Quaternion(), dir: V() };
  });

  // The pearls on their way to the ship, one for each hunted place.
  const card = new THREE.PlaneGeometry(2, 2), pearls = Array.from({ length: 4 }, () => {
    const show = { value: new THREE.Vector4(1 / 7, 1, 1, 0) }, size = { value: 1 }, it = new THREE.Mesh(card, kit.shader({ ...over, uniforms: { uPearlShow: show, uSize: size },
      vertexShader: '#include <shared>\nuniform float uSize; varying vec3 vWorld; varying vec2 vAt; void main() { vAt = position.xy; vec4 p = viewMatrix * vec4(modelMatrix[3].xyz, 1.); p.xy += vAt * uSize; vWorld = modelMatrix[3].xyz; gl_Position = projectionMatrix * p; }', fragmentShader: '#include <life_halo>' }));
    it.frustumCulled = false; it.visible = false; it.renderOrder = 15; scene.add(kit.onClear(it)); return { it, size, from: 0, home: false, last: V() };
  });

  /** Whether a place is in the sea. While she drains, much of the air is below zero. */
  const inSea = (p) => p.y < height(p.x, p.z);
  /** Where a shot leaves the shut ship: it goes out through her skin, and only there is it in the sea. */
  function outside(from, dir, to) {
    to.copy(from); if (state.fold < .6) return to; const back = q.copy(ship).invert();
    for (let k = 0; k < 40; k++) { side.copy(to).sub(b.fromArray(state.ship_pos)).applyQuaternion(back); if (Math.abs(side.x) > 6.3 * Math.sqrt(Math.max(1 - Math.pow(Math.abs(side.z + 1) / 26, 3), 0)) || side.y > 9.7 || side.z < -23) break; to.addScaledVector(dir, .4); }
    return to;
  }
  function shot(h, g) {
    const a = dir.fromArray(h.dir); sail.fromArray(state.ship_vel); outside(mouth[g], a, spot);
    if (inSea(spot)) {
      sparks.throw(BUBBLE, 210, spot, { along: a, speed: 30, wide: .17, room: .10, size: .024, life: .85, bright: .8, carry: sail }); sparks.throw(BUBBLE, 60, spot, { along: a, speed: 7, wide: .55, room: .25, size: .036, life: 1.0, bright: .8, carry: sail });
      if (state.fold > .6) sparks.throw(VAPOR, 10, mouth[g], { along: a, speed: 5, wide: .4, room: .15, size: .12, life: .6, bright: .6, carry: sail });
    } else { sparks.throw(VAPOR, 26, mouth[g], { along: a, speed: 11, wide: .24, room: .2, size: .30, life: 1.5, carry: sail }); sparks.throw(VAPOR, 12, mouth[g], { along: a, speed: 2.5, wide: .9, room: .3, size: .34, life: 2.1, carry: sail }); }
  }
  function hit(h, spot) {
    const what = Math.round(h.holds);
    if (what > 0 && what <= 16) {
      // Light, not gore: a short flash in the wound, a fine spray of sparks back along the shot, and a slower cloud that goes on with the animal for a while.
      const p = state.prey[what - 1], big = Math.sqrt(p.size), size = Math.pow(p.size, .35); a.fromArray(h.dir).negate(); sail.set(0, 0, -6).applyQuaternion(q.fromArray(p.quat));
      sparks.throw(FLASH, 1, spot, { speed: 0, size: .24 * big, life: .16, bright: 6, carry: sail });
      sparks.throw(SPARK, 420, spot, { along: a, speed: 8 * big, wide: .55, room: .05 * big, size: .021 * size, life: 1.2, bright: 2.0, carry: sail }); sparks.throw(SPARK, 260, spot, { speed: 3.0 * big, wide: 1, room: .10 * big, size: .017 * size, life: 2.2, bright: 1.5, carry: sail });
      sparks.throw(SPARK, 26, spot, { along: a, speed: 5 * big, wide: .8, size: .055 * size, life: 1.0, bright: 1.1, carry: sail }); sparks.throw(BUBBLE, 40, spot, { along: a, speed: 4 * big, wide: .7, size: .030, life: .9 });
    } else if (what) sparks.throw(DROP, 90, spot, { along: ahead.clone().set(0, 1, 0), speed: 5, wide: .7, room: .6, size: .055, life: 1.3 });
  }

  return {
    update(s) {
      const dt = Math.min(s.dt || 0, .1); ship.fromArray(s.ship_quat); b.fromArray(s.ship_pos);
      for (const g of [0, 1]) {
        const { yaw, pitch } = s.guns[g]; gun[g].set(g ? 3.9 : -3.9, 5.2, -3);
        mouth[g].set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(2.1).add(gun[g]).applyQuaternion(ship).add(b); gun[g].applyQuaternion(ship).add(b);
      }
      all.forEach((f, i) => {
        const h = s.harpoons[i], now = Math.round(h.state), g = h.from ? 1 : 0; f.it.visible = f.line.visible = now > 0;
        if (!now) { if (!s.title) f.was = 0; return; }
        a.fromArray(h.pos);
        const fresh = now === FLYING && (f.was !== FLYING || a.distanceTo(gun[g]) < f.last.distanceTo(gun[g]) - 12);
        if (fresh) { shot(h, g); f.sag = f.fall = f.ring = 0; f.coil = 1; f.last.copy(mouth[g]); }
        const prey = h.holds >= 1 && h.holds <= 16 ? s.prey[Math.round(h.holds) - 1] : null;
        if (now === STUCK && f.was !== STUCK) {
          f.ring = 1; f.since = 0; f.fall = -9;
          // Where it went in, and how it stands there, is kept as the animal sees it.
          if (prey) { q.fromArray(prey.quat).invert(); f.dir.fromArray(h.dir).applyQuaternion(q); f.spot.copy(f.dir).multiplyScalar(-(.95 + .03 * prey.size)).add(b.set(0, .02, .02 + .10 * ((i * 7) % 5 - 2) / 2).multiplyScalar(prey.size)); }
          // The wound is at the point of it, in the animal's side, and not where the flight was last seen.
          if (prey) { a.fromArray(prey.pos); f.wound.copy(f.spot).addScaledVector(f.dir, 1.15).applyQuaternion(q.fromArray(prey.quat)).add(a); hit(h, f.wound); a.fromArray(prey.pos); } else hit(h, a);
        }
        if (now === STUCK && prey) { a.fromArray(prey.pos); q.fromArray(prey.quat); f.it.position.copy(f.spot).applyQuaternion(q).add(a); f.it.quaternion.setFromUnitVectors(ahead, b.copy(f.dir).applyQuaternion(q)); }
        else {
          f.it.position.copy(a);
          if (now === REELING) b.copy(a).sub(gun[g]).normalize(); else b.fromArray(h.dir);
          if (now === STUCK) b.copy(a).sub(gun[g]).setY(-Math.abs(a.distanceTo(gun[g])) * .4).normalize();
          f.it.quaternion.setFromUnitVectors(ahead, b);
        }
        // In flight it pulls a thin seam of bubbles behind it below, and of drops where it goes in or out.
        if (now === FLYING && dt > 0) {
          const far = f.last.distanceTo(a), many = Math.min(Math.round(far * 5), 60), was = inSea(f.last), is = inSea(a);
          for (let k = 0; k < many; k++) { b.lerpVectors(f.last, a, k / many); if (k * 2 < many ? was : is) sparks.throw(BUBBLE, 1, b, { speed: .5, room: .05, size: .022, life: .8, bright: .8 }); }
          if (was !== is) sparks.throw(DROP, 60, a, { along: ahead.clone().set(0, 1, 0), speed: 4.5, wide: .5, size: .05, life: 1.1 });
        }
        f.last.copy(a); f.was = now;
        const u = f.u; u.uGun.value.copy(gun[g]); u.uEnd.value.set(0, 0, 1.08).applyQuaternion(f.it.quaternion).add(f.it.position);
        // The sag is a weight on a spring, so a line that comes tight throws itself straight and quivers.
        const long = u.uGun.value.distanceTo(u.uEnd.value), loose = 1 - h.line_tension, want = long * (now === FLYING ? .015 : .13 * loose * loose + .004);
        f.fall += ((want - f.sag) * 95 - f.fall * 6.5) * dt; f.sag += f.fall * dt; f.sag = THREE.MathUtils.clamp(f.sag, -long * .03, long * .2);
        f.since += dt; f.ring *= Math.exp(-dt * 2.1); f.coil += ((now === FLYING ? .75 : now === REELING ? .35 : 0) - f.coil) * (1 - Math.exp(-dt * 9));
        u.uHang.value.set(f.sag, f.coil * .55, Math.min(long * .011, .55) * (f.ring + .08 * h.line_tension * (now === STUCK ? 1 : 0)), f.since);
        u.uLit.value = prey && now === STUCK ? .30 * f.ring + .012 : 0; if (prey) f.held = Math.round(h.holds);
      });
      pearls.forEach((f, i) => {
        const p = s.prey[i], t = p.kind > 0 ? THREE.MathUtils.clamp((p.dying - .52) / .46, 0, 1) : 0, on = t > 0 && t < 1; f.it.visible = on; if (s.title) return;
        if (!on) { if (f.home && p.kind === 0) sparks.throw(SPARK, 120, f.last, { speed: 2.6, size: .014, life: 1.1, bright: 1.6 }); f.home = false; return; }
        const line = all.find((h) => h.held === i + 1); f.from = line ? (line.u.uGun.value.distanceTo(gun[1]) < .1 ? 1 : 0) : f.from; f.home = true;
        // First it hangs where the animal was, then it is drawn in, faster and faster, and slows at the rail.
        const go = t * t * (3 - 2 * t), end = mouth[f.from]; a.set(...PEARL).multiplyScalar(p.size).applyQuaternion(q.fromArray(p.quat)).add(b.fromArray(p.pos));
        f.it.position.lerpVectors(a, end, go); const swing = Math.sin(go * Math.PI) * a.distanceTo(end) * .05; f.it.position.y -= swing; f.it.position.x += Math.sin(s.time * 5) * swing * .25;
        f.size.value = THREE.MathUtils.lerp(Math.max(.047 * p.size, .20), .26, Math.min(go * 1.6, 1)) * 7; f.last.copy(f.it.position);
        if (dt > 0) sparks.throw(SPARK, 16, f.it.position, { speed: .7, room: .24, size: .022, life: 1.7, bright: 1.9 });
      });
    },
  };
}
