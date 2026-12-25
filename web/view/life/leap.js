// When a skate meets the surface: the crown of blood where it leaves and where it falls back, the sheets that run off its fins, and its light under the swell.
// All of it is read from where Blood puts the animal and how high the sea stands there, so it also comes when it only cuts the surface.
import { DROP, FLASH, SPARK } from './sparks.js';

const CROWNS = 4;

export function leaps({ scene, kit, sparks, height }, over) {
  const { THREE } = kit, dice = kit.random(808), V = () => new THREE.Vector3(), nose = V(), at = V(), way = V(), tail = V(), foot = V();
  // A crown is a ring of blood thrown up. position.x goes once around, position.y from the sea to its torn edge.
  const ring = new THREE.PlaneGeometry(1, 1, 220, 26), p = ring.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + .5, p.getY(i) + .5, 0);
  const crowns = Array.from({ length: CROWNS }, () => {
    const u = { uSpot: { value: new THREE.Vector4(0, 0, 0, -99) }, uBurst: { value: new THREE.Vector4(1, 1, 0, 0) }, uGo: { value: V() } };
    const it = new THREE.Mesh(ring, kit.shader({ ...over, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: '#include <life_crown_vert>', fragmentShader: '#include <life_crown>' }));
    it.frustumCulled = false; it.visible = false; it.renderOrder = 14; scene.add(kit.onClear(it)); return { it, u, until: -1 };
  });
  const rings = [];
  let next = 0;

  /** `hard` is 0 to 1, `falls` when it comes down. */
  function burst(s, spot, go, size, hard, falls, glow) {
    const c = crowns[next = (next + 1) % CROWNS], wide = size * (falls ? .24 : .15), tall = size * (falls ? .46 : .36) * hard, up = Math.sqrt(2 * 9.8 * tall);
    c.until = s.time + 2 * up / 9.8 + .5; c.u.uSpot.value.set(spot.x, spot.y, spot.z, s.time); c.u.uBurst.value.set(wide, up, falls ? .55 : .34, glow); c.u.uGo.value.copy(go).multiplyScalar(.30).setY(0);
    const many = Math.round(12 + 34 * hard);
    for (let k = 0; k < many; k++) {
      const a = (k + dice()) / many * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), lobe = .55 + .75 * dice(); foot.set(spot.x + x * wide, spot.y + .1, spot.z + z * wide); way.set(x * (falls ? .62 : .40), 1, z * (falls ? .62 : .40));
      sparks.throw(DROP, 60, foot, { along: way, speed: up * lobe, wide: .15, room: size * .020, size: .0030 * size * (.5 + .9 * dice()), life: 2.6, bright: 1 + .5 * glow, carry: c.u.uGo.value });
      if (k % 2) sparks.throw(SPARK, 5, foot, { along: way, speed: up * lobe * 1.4, wide: .22, size: .0022 * size, life: 1.3, bright: 1.6 * glow });
    }
    if (falls) sparks.throw(FLASH, 1, spot, { speed: 0, size: size * .16, life: .7, bright: .5 * glow });
  }

  /** What follows one animal. `u` are the uniforms of its body, `edge` the hind edge of its fins. */
  function follow(u, edge) {
    const air = u.uAir.value, go = u.uGo.value, veil = new THREE.Mesh(edge, kit.shader({ ...over, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: '#include <life_veil_vert>', fragmentShader: '#include <life_veil>' }));
    veil.frustumCulled = false; veil.renderOrder = 13;
    const g = { uUnder: { value: new THREE.Vector4() }, uTurned: { value: new THREE.Vector4(0, 1, 1, 0) }, uRing: { value: new THREE.Vector4(0, 0, -99, 0) } };
    rings.push(g.uRing.value);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 40, 40), kit.shader({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: g, vertexShader: '#include <life_glimmer_vert>', fragmentShader: '#include <life_glimmer>' }));
    glow.frustumCulled = false; glow.visible = false; glow.renderOrder = 2; scene.add(kit.onClear(glow));
    let was = 0, tailWas = 0, owed = 0;
    return {
      veil, glow,
      step(s, p, ahead, speed, dt, fresh) {
        at.fromArray(p.pos); const size = p.size, sea = height(at.x, at.z), out = at.y - sea; nose.copy(at).addScaledVector(ahead, size * .30); tail.copy(at).addScaledVector(ahead, -size * .16);
        const tip = nose.y - height(nose.x, nose.z), end = tail.y - height(tail.x, tail.z), live = 1 - p.dying;
        if (fresh) { was = tip; tailWas = end; air.set(0, 99, 0, 0); }
        go.copy(ahead).multiplyScalar(speed);
        if (dt > 0) {
          const rise = Math.abs(go.y), hard = Math.min(.18 + rise / 15, 1);
          if (was < 0 && tip >= 0 && rise > 1.5) { air.y = 0; at.copy(nose).setY(nose.y - tip); burst(s, at, go, size, hard, false, p.glow); }
          if (was >= 0 && tip < 0 && rise > 1.5) { at.copy(nose).setY(nose.y - tip); burst(s, at, go, size, hard, true, p.glow); g.uRing.value.set(at.x, at.z, s.time, size); }
          // The last of it lifts a second, lower one as it goes.
          if (tailWas < 0 && end >= 0 && rise > 5) { at.copy(tail).setY(tail.y - end); burst(s, at, go, size, hard * .55, false, p.glow); }
          // While it only cuts the surface it tears it along both sides.
          const cut = Math.max(0, 1 - Math.abs(out) / (size * .10)) * Math.min(speed / 8, 1.5); owed += dt * cut * 34; tail.set(-ahead.z, 0, ahead.x);
          for (; owed >= 1; owed--) { const side = dice() < .5 ? -1 : 1; at.fromArray(p.pos).addScaledVector(ahead, size * (.22 - .3 * dice())).addScaledVector(tail, side * size * .05); at.y = height(at.x, at.z) + .05; way.copy(tail).multiplyScalar(side * .7).setY(.9); sparks.throw(DROP, 9, at, { along: way, speed: size * .26 + rise * .3, wide: .3, size: .0024 * size, life: 1.2, bright: 1 + .3 * p.glow, carry: go }); }
          air.y = Math.min(air.y + dt, 99); air.z = out > -size * .05 ? Math.max(air.z, 1 - Math.min(air.y / 3.4, 1)) * Math.exp(-dt * .25) : 0; was = tip; tailWas = end;
        }
        air.x = THREE.MathUtils.smoothstep(out, -size * .06, size * .10); veil.visible = air.x > .01 && air.y < 4 && s.eye_under <= 0;
        glow.visible = s.eye_under <= 0 && out > -26 && out < size * 1.2 && p.dying < 1; if (!glow.visible) return;
        g.uUnder.value.set(p.pos[0], p.pos[2], out, size); g.uTurned.value.set(ahead.x, ahead.z, p.glow * live, p.open);
      },
    };
  }
  return {
    follow, update(s) { for (const c of crowns) c.it.visible = s.time < c.until && s.eye_under <= 0; },
    /** Another voyage has its own clock, so no fall of the last one may be left: a ring that is still to come would be light without end. */
    fresh() { for (const c of crowns) c.until = -1; for (const r of rings) r.z = -99; },
  };
}
