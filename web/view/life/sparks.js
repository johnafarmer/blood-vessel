// A store of small things that fly and die: bubbles, sparks of living light, vapor, drops of blood, flashes. The parts of life share it, as `ctx.sparks`.
export const BUBBLE = 0, SPARK = 1, VAPOR = 2, DROP = 3, FLASH = 4;
const ROOM = 14000;

export function create({ scene, kit, state }) {
  const { THREE } = kit, dice = kit.random(4021), row = () => new THREE.BufferAttribute(new Float32Array(ROOM * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const from = row(), go = row(), look = row(), shape = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(ROOM * 3), 3)).setAttribute('aFrom', from).setAttribute('aGo', go).setAttribute('aLook', look);
  const it = new THREE.Points(shape, kit.shader({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: '#include <life_spark_vert>', fragmentShader: '#include <life_spark>' }));
  it.frustumCulled = false; it.renderOrder = 20; it.visible = false; scene.add(kit.onClear(it));
  let next = 0, first = -1, count = 0, until = -1; const v = new THREE.Vector3(), way = new THREE.Vector3();
  return {
    /** `at` a place, `along` a direction with the speed as its length, `wide` how far it scatters, 0 a beam and 1 to all sides, `room` how big the place is it starts in. */
    throw(kind, many, at, { along = null, speed = 3, wide = 1, room = 0, size = .05, life = 1.2, bright = 1, carry = null }) {
      if (along) way.copy(along).normalize(); else way.set(0, 0, 0);
      for (let k = 0; k < many; k++) {
        const i = next; next = (next + 1) % ROOM; if (first < 0) first = i; count++; const a = dice() * Math.PI * 2, b = dice() * 2 - 1, r = Math.sqrt(1 - b * b);
        v.set(Math.cos(a) * r, b, Math.sin(a) * r); const x = v.x * room * dice(), y = v.y * room * dice(), z = v.z * room * dice();
        v.multiplyScalar(wide).add(way); if (along) v.multiplyScalar(1); v.multiplyScalar(speed * (.25 + .95 * dice()));
        if (carry) v.add(carry);
        const lasts = life * (.45 + .75 * dice());
        from.setXYZW(i, at.x + x, at.y + y, at.z + z, state.time); go.setXYZW(i, v.x, v.y, v.z, lasts); look.setXYZW(i, kind, size * (.35 + 1.1 * dice() * dice() + .2 * dice()), dice(), bright);
        until = Math.max(until, state.time + lasts);
      }
    },
    update(s) {
      it.visible = s.time < until; if (until > s.time + 60) until = s.time;
      // Only what is new goes to the card, in two pieces when the row turned over.
      if (!count) return; const end = first + count;
      for (const a of [from, go, look]) { a.clearUpdateRanges(); if (count < ROOM) { a.addUpdateRange(first * 4, (Math.min(end, ROOM) - first) * 4); if (end > ROOM) a.addUpdateRange(0, (end - ROOM) * 4); } a.needsUpdate = true; }
      first = -1; count = 0;
    },
  };
}
