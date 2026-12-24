// Blood flung from the bow and torn along the hull: beads, the ropes between them, torn sheets and mist. What is thrown, where and how hard comes from how she cuts
// the sea; the flight itself is worked out on the card from the moment of the throw, so nothing is carried from frame to frame here.
import { specks } from './specks.js';
const MANY = 30000, BEAD = 0, ROPE = 1, SHEET = 2, MIST = 3;
/** Jets to each side: where along her they stand, how hard each one throws, and how far out. The first ones are at the stem. */
const JETS = [[-22.2, 1, .8], [-21.4, .95, 1.0], [-20.2, .8, 1.2], [-18.4, .62, 1.25], [-15.8, .46, 1.2], [-12.4, .36, 1.1]];

export function create({ scene, kit, state, renderer, height }) {
  const { THREE } = kit, dice = kit.random(state.seed + 1), row = (n) => new THREE.InstancedBufferAttribute(new Float32Array(MANY * n), n).setUsage(THREE.DynamicDrawUsage);
  const drops = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), bake = kit.screen('#include <sea_drops>');
  kit.once(() => { kit.pass(bake, drops); bake.dispose(); });

  const shape = new THREE.InstancedBufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)).setIndex([0, 1, 2, 2, 1, 3]);
  const from = row(4), go = row(4), next = row(4), kind = row(3), back = row(3); shape.setAttribute('aFrom', from).setAttribute('aGo', go).setAttribute('aNext', next).setAttribute('aKind', kind).setAttribute('aBack', back); shape.instanceCount = MANY; from.array.fill(-99);
  const now = { value: 0 }, it = new THREE.Mesh(shape, kit.shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uNow: now, uDrops: { value: drops.texture } }, vertexShader: '#define VERTEX\n#include <sea_spray>', fragmentShader: '#include <sea_spray>' }));
  it.frustumCulled = false; scene.add(kit.onClear(it));

  const adrift = specks({ scene, kit, state }), p = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), nose = new THREE.Vector3(), a = new THREE.Vector3(), w = new THREE.Vector3();
  const jets = [-1, 1].flatMap((side) => JETS.map(([z, hard, out], i) => ({ side, z, hard, out, turn: dice() * 40, owed: 0, last: new THREE.Vector3(), way: new THREE.Vector3(), when: 0, fresh: false, i })));
  let one = 0, first = -1, count = 0, was = null, before = null, rest = 0; const owed = [0, 0, 0], stood = [0, 0];
  const some = (lo, hi) => lo + (hi - lo) * dice(), half = (z) => 5 * Math.pow(Math.min(Math.max((z + 22) / 16, .004), 1), .7), few = (k) => Math.pow(dice(), k);
  function put(what, at, way, size, life, when = now.value, on = null) {
    const i = one; one = (one + 1) % MANY; if (first < 0) first = i; count++;
    from.setXYZW(i, at.x, at.y, at.z, when); go.setXYZW(i, way.x, way.y, way.z, size); kind.setXYZ(i, what, life, dice());
    if (on) { next.setXYZW(i, on.last.x, on.last.y, on.last.z, on.when); back.setXYZ(i, on.way.x, on.way.y, on.way.z); }
  }
  /** A place at her side, just over the sea. */
  function beside(s, side, z, out) { p.set(side * (half(z) + out), 0, z).applyQuaternion(q); p.x += s.ship_pos[0]; p.y += s.ship_pos[1]; p.z += s.ship_pos[2]; p.y = Math.max(height(p.x, p.z), s.ship_pos[1] - 1) + .1; return p; }
  /** Speed as she sees it, turned into the world. She drags the air and the blood along with her. */
  const thrown = (s, x, y, z, drag) => { v.set(x, y, z).applyQuaternion(q); v.x += s.ship_vel[0] * drag; v.z += s.ship_vel[2] * drag; return v; };

  /** A jet throws without a break while the bow cuts deep, and slowly swings, so what it throws hangs in the air as a rope that comes apart. */
  function jet(s, j, dt, cut) {
    const t = now.value, swing = Math.sin(t * 2.3 + j.turn) * .5 + Math.sin(t * 5.1 + j.turn * 1.7) * .3 + Math.sin(t * 11.7 + j.turn * 2.9) * .2, hard = cut * j.hard * (.75 + .45 * swing);
    if (hard < .10) { j.fresh = false; return; }
    j.owed += dt * (34 + 90 * hard); const many = Math.floor(j.owed); j.owed -= many;
    for (let k = 0; k < many; k++) {
      const late = dt * (1 - (k + 1) / many), quick = .72 + .75 * hard;
      beside(s, j.side, j.z, .15); p.x -= s.ship_vel[0] * late; p.z -= s.ship_vel[2] * late;
      thrown(s, j.side * (2.2 + 1.6 * swing) * j.out * quick, (5.4 + 2.4 * Math.sin(t * 3.7 + j.turn * .6)) * quick, -s.speed * (.48 - .09 * j.i) * quick, .80);
      v.x += some(-.4, .4); v.y += some(-.5, .5); v.z += some(-.4, .4);
      if (j.fresh && dice() < .9) put(ROPE, p, v, (.020 + .050 * few(2)) * (.6 + hard), some(.35, 1.25), t - late, j);
      j.last.copy(p); j.way.copy(v); j.when = t - late; j.fresh = true;
      for (let n = 1 + Math.floor(hard * 20 * dice()); n > 0; n--) { a.set(some(-1, 1), some(-.7, 1), some(-1, 1)).multiplyScalar(.2 + 2.4 * few(3)).add(v); put(BEAD, p, a, .008 + .062 * few(5) * (.6 + hard), some(.8, 1.9), t - late); }
      if (dice() < .30 * hard) put(SHEET, p, v, some(.6, 1.7) * (.6 + hard), some(.5, .95), t - late);
      if (dice() < .09) { a.copy(v).multiplyScalar(.7); put(MIST, p, a, some(.5, 1.3) * (.6 + hard), some(.8, 1.7), t - late); }
    }
  }
  /** She cuts a crest: on both sides of the stem a sheet stands up in one moment, thrown ahead and out like a crown. What is thrown harder runs ahead of the rest, so
      the sheet stretches, tears into ropes, and the ropes into beads. `hard` is 0 to 1, and `low` how many meters under the bow the sea stands: from there it has further to go. */
  function burst(s, hard, low) {
    const t = now.value, RAYS = 20, STEPS = 10, much = .92 + .33 * hard + .13 * low;
    for (const side of [-1, 1]) {
      let last = null; const lean = some(-.12, .12);
      for (let i = 0; i < RAYS; i++) {
        const part = i / (RAYS - 1), angle = .12 + 1.5 * part + lean, strong = much * (1 - .22 * part) * some(.78, 1.12), row_ = [];
        beside(s, side, -22.5 + 15 * part * part, .1); w.copy(p);
        for (let n = 0; n < STEPS; n++) {
          const k = n / (STEPS - 1), up = (3.2 + 10.6 * k) * strong, flat = (1.0 + 7.8 * k) * strong; v.copy(thrown(s, side * Math.sin(angle) * flat, up, -Math.cos(angle) * flat * 1.15, .86)); v.x += some(-.55, .55); v.y += some(-.6, .6); v.z += some(-.55, .55);
          const node = { last: w.clone(), way: v.clone(), when: t + k * .05 }; row_.push(node); p.copy(w); const thin = 1 - .62 * k;
          if (n) put(ROPE, w, v, some(.05, .11) * thin * (.7 + .5 * hard), some(.35, 1.0), node.when, row_[n - 1]);
          if (last && n < 8 && dice() < .8 - .07 * n) put(ROPE, w, v, some(.04, .085) * thin, some(.30, .72), node.when, last[n]);
          if (n > 0 && dice() < .75 - .05 * n) put(SHEET, w, v, some(.8, 1.9) * (.65 + .5 * hard), some(.7, 1.35), node.when);
          for (let m = 5 + Math.floor(dice() * (4 + 8 * hard)); m > 0; m--) { a.set(some(-1, 1), some(-.8, 1), some(-1, 1)).multiplyScalar(.25 + 3.0 * few(3.5)).add(v); put(BEAD, w, a, .013 + .100 * few(4.2) * (1 - .35 * k), some(1.1, 2.4), node.when); }
          if (n % 3 === 1 && dice() < .7) { a.copy(v).multiplyScalar(.75); put(MIST, w, a, some(.7, 1.7) * much, some(.9, 1.9), node.when); }
        }
        last = row_;
      }
    }
  }
  /** The band along the hull: low hops of beads and mist where the bow wave falls over. */
  function along(s, dt, way) {
    owed[0] += dt * way * 1500; owed[1] += dt * way * 60; owed[2] += dt * way * 16;
    for (; owed[0] >= 1; owed[0]--) { const z = some(-17, 21), side = dice() < .5 ? -1 : 1; beside(s, side, z, .2 + 3.2 * few(1.6)); thrown(s, side * some(.2, 2.2), (some(1.0, 3.4) + 4.2 * few(3)) * (.6 + .6 * way), some(-1, 1), some(.05, .5)); put(BEAD, p, v, .009 + .040 * few(4), some(.4, .85)); }
    for (; owed[1] >= 1; owed[1]--) { const z = some(-19, 20), side = dice() < .5 ? -1 : 1; beside(s, side, z, some(.4, 3.4)); thrown(s, side * some(.4, 1.6), some(1.2, 4.2), 0, .35); put(MIST, p, v, some(.35, .95), some(.7, 1.5)); }
    for (; owed[2] >= 1; owed[2]--) { const z = some(-16, 8), side = dice() < .5 ? -1 : 1; beside(s, side, z, some(.2, 1.5)); thrown(s, side * some(.8, 2.4), some(2.4, 5.2), 0, .4); put(SHEET, p, v, some(.35, .8), some(.45, .8)); }
  }
  return {
    update(s, dt) {
      adrift.update(s);
      // Put elsewhere, she throws nothing from where she was.
      if (Math.hypot(s.ship_pos[0] - stood[0], s.ship_pos[2] - stood[1]) > 60) { before = null; for (const j of jets) j.fresh = false; }
      stood[0] = s.ship_pos[0]; stood[1] = s.ship_pos[2];
      it.visible = s.eye_under <= 0 && s.depth < 3; now.value = s.time;
      if (was !== null && (s.time < was || s.time - was > 1)) from.array.fill(-99);
      was = s.time; if (!dt || !it.visible) return;
      q.fromArray(s.ship_quat); first = -1; count = 0;
      // How fast the sea and the bow come together.
      nose.set(0, 0, -19).applyQuaternion(q); const deep = height(s.ship_pos[0] + nose.x, s.ship_pos[2] + nose.z) - (s.ship_pos[1] + nose.y), closing = before === null ? 0 : Math.min(Math.max((deep - before) / dt, 0), 6); before = deep;
      const way = Math.min(Math.max(s.speed - 2.5, 0) / 8, 1.2) * (s.depth < 1.2 ? 1 : 0) * (.3 + .7 * (1 - s.fold)), cut = Math.min(.42 + Math.max(deep, 0) * .34 + closing * .16, 1.15) * way;
      // A crest is cut when the bow goes in fast, and then not again for a moment.
      rest -= dt; const blow = .16 + (closing - .30) * .34 + Math.max(deep, 0) * .24;
      // Running with the long seas she still meets the short ones, so it never stays quiet for long.
      if (rest <= 0 && way > .35 && s.fold < .3 && ((deep > -1 && closing > .15) || (rest < -.9 && deep > -4))) { burst(s, Math.min(Math.max(blow, .2), 1) * Math.min(way, 1), Math.min(Math.max(-deep, 0), 3)); rest = some(1.3, 2.4); }
      if (way > 0) { for (const j of jets) jet(s, j, dt, cut); along(s, dt, way); }
      if (first >= 0) for (const row_ of [from, go, next, kind, back]) { row_.clearUpdateRanges(); const n = row_.itemSize; if (first + count <= MANY) row_.addUpdateRange(first * n, count * n); else { row_.addUpdateRange(first * n, (MANY - first) * n); row_.addUpdateRange(0, (first + count - MANY) * n); } row_.needsUpdate = true; }
    },
  };
}
