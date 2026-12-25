// The hunted lantern skates. Blood says where each one is, how it beats its wings, and how it fares. Here it gets a body that bends, tendrils that lag behind, and light.
import { leaps } from './leap.js';
import { HINGE, PEARL, ROOT, edge, shape } from './skate_shape.js';
import { tendrils } from './tendrils.js';

/** The first places of the view block are the hunted ones. */
const HUNTED = 4;
/** Near bodies up to so many spans away, and simpler ones beyond. */
const NEAR = 9;
/** The sign that a shot is good: a hundredth of its width for each meter it is away, so it is as large to the eye near and far. On a small screen it is never under 50 pixels wide. */
const SIGN = .00072, LEAST = .5;

export function create({ scene, kit, camera, sparks, height }) {
  const { THREE } = kit, ages = [0, 0, .5, 1], bodies = [1, 2, 3].map((kind) => [shape(kit, ages[kind], 1), shape(kit, ages[kind], 0)]);
  const card = new THREE.PlaneGeometry(2, 2), hinge = { value: new THREE.Vector3(...HINGE) }, heart = { value: new THREE.Vector3(...PEARL) };
  const over = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const leap = leaps({ scene, kit, sparks, height }, over), edges = [1, 2, 3].map((kind) => edge(kit, ages[kind]));
  const q = new THREE.Quaternion(), lean = new THREE.Quaternion(), ahead = new THREE.Vector3(0, 0, -1), way = new THREE.Vector3(), was = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3();

  const all = Array.from({ length: HUNTED }, () => {
    const u = { uSwim: { value: new THREE.Vector4() }, uMood: { value: new THREE.Vector4() }, uAge: { value: 0 }, uHinge: hinge, uPearl: heart, uShine: { value: new THREE.Vector2(1, 1) }, uSpan: { value: 1 }, uAir: { value: new THREE.Vector4(0, 99, 0, 0) }, uGo: { value: new THREE.Vector3() } };
    const it = new THREE.Group(), bones = new THREE.Mesh(bodies[0][0].bones, kit.shader({ ...over, uniforms: u, side: THREE.DoubleSide, vertexShader: '#include <life_skin_vert>', fragmentShader: '#include <life_bone>' }));
    const glass = new THREE.Mesh(bodies[0][0].glass, kit.shader({ ...over, uniforms: u, side: THREE.DoubleSide, depthWrite: false, vertexShader: '#include <life_skin_vert>', fragmentShader: '#include <life_glass>' }));
    const show = { value: new THREE.Vector4() }, pearl = new THREE.Mesh(card, kit.shader({ ...over, uniforms: { uPearlShow: show, uSize: { value: 1 } }, depthWrite: false,
      vertexShader: '#include <shared>\nuniform float uSize; varying vec3 vWorld; varying vec2 vAt; void main() { vAt = position.xy; vec4 p = viewMatrix * vec4(modelMatrix[3].xyz, 1.); p.xy += vAt * uSize; vWorld = modelMatrix[3].xyz; gl_Position = projectionMatrix * p; }', fragmentShader: '#include <life_halo>' }));
    // This card is drawn a little nearer to the eye than the pearl and as much smaller, so it looks the same and the skate's own body does not hide it.
    const mark = { value: new THREE.Vector4() }, before = { value: 0 }, sign = new THREE.Mesh(card, kit.shader({ ...over, uniforms: { uSign: mark, uBefore: before }, depthWrite: false,
      vertexShader: '#include <shared>\nuniform vec4 uSign; uniform float uBefore; varying vec3 vWorld; varying vec2 vAt; void main() { vAt = position.xy * vec2(max(54. + uSign.z, uSign.w), max(16., uSign.w)); vWorld = modelMatrix[3].xyz; vec4 p = viewMatrix * vec4(vWorld, 1.); p.xy += vAt * uSign.x; p.xyz *= uBefore; gl_Position = projectionMatrix * p; }', fragmentShader: '#include <life_sign>' }));
    const ropes = tendrils(kit, over), above = leap.follow(u, edges[2]);
    pearl.position.set(...PEARL); sign.position.set(...PEARL); it.add(bones, glass, pearl, sign, above.veil); bones.renderOrder = 10; glass.renderOrder = 11; pearl.renderOrder = 12; sign.renderOrder = 16; sign.visible = false; ropes.it.renderOrder = 10;
    for (const o of [bones, glass, pearl, sign]) o.frustumCulled = false;
    it.visible = ropes.it.visible = false; scene.add(kit.onClear(it), kit.onClear(ropes.it));
    return { it, bones, glass, pearl, show, sign, mark, before, u, ropes, above, hurt: 0, hits: 0, faint: 0, last: new THREE.Vector3(), ahead: new THREE.Vector3(), speed: 6, turn: 0, climb: 0, dash: 0, kind: 0 };
  });

  return {
    fresh: leap.fresh,
    update(s, seconds) {
      const dt = Math.min(s.dt || 0, .1);
      all.forEach((f, i) => {
        const p = s.prey[i], kind = Math.min(Math.round(p.kind), 3); f.it.visible = f.ropes.it.visible = kind > 0;
        if (!kind) { if (!s.title) f.kind = 0; f.above.glow.visible = false; return; }
        q.fromArray(p.quat); way.set(0, 0, -1).applyQuaternion(q); was.fromArray(p.pos);
        const fresh = f.kind !== kind || f.last.distanceTo(was) > p.size * 2 + 6;
        if (fresh) { f.kind = kind; f.last.copy(was); f.ahead.copy(way); f.turn = f.dash = f.climb = f.hits = f.faint = 0; f.speed = 6; }
        // Each hit costs it some of its light: much at first, and a little for good.
        if (p.hurt > f.hurt + .3) { f.hits++; f.faint = 1; } f.hurt = p.hurt; f.faint *= Math.exp(-dt / 4); const glow = p.glow * (1 - Math.min(f.hits * .07, .3)) * (1 - .55 * f.faint);
        if (dt > 0) {
          // How fast it goes and how hard it turns are read from its way, whatever Blood does with it.
          const soft = 1 - Math.exp(-dt * 4); side.set(1, 0, 0).applyQuaternion(q);
          f.speed += (Math.max(was.clone().sub(f.last).dot(way) / dt, 0) - f.speed) * soft;
          f.turn += (THREE.MathUtils.clamp(way.clone().sub(f.ahead).dot(side) / dt * .75, -.9, .9) - f.turn) * soft; f.climb += (way.y - f.climb) * soft;
          f.dash += (THREE.MathUtils.smoothstep(f.speed, 7.6, 11.5) - f.dash) * soft * .6;
          f.last.copy(was); f.ahead.copy(way);
        }
        // It leans into a turn, more than its way alone would ask for, and rolls from side to side as it goes.
        f.it.position.copy(was); f.it.quaternion.copy(q).multiply(lean.setFromAxisAngle(ahead, f.turn * .5 + (1 - p.dying) * [0, .30, .42, .85][kind] * Math.sin(s.time * [0, .9, .75, .42][kind] + 2.5 + i * 2.3))); f.it.scale.setScalar(p.size);
        const far = camera.position.distanceTo(was), body = bodies[kind - 1][far / p.size > NEAR ? 1 : 0];
        f.bones.geometry = body.bones; f.glass.geometry = body.glass;
        f.u.uSwim.value.set(p.beat, p.jaw, p.open, p.hurt); f.u.uMood.value.set(p.dying, f.dash, f.turn, f.climb); f.u.uAge.value = ages[kind]; f.u.uSpan.value = p.size;
        f.u.uShine.value.set(glow, 1 - THREE.MathUtils.smoothstep(far / p.size, 4, 14));
        // The young one is nearly all pearl, the old one keeps it hidden.
        const size = [0, .054, .050, .047][kind] * (1 + .12 * p.open), room = 7;
        f.pearl.material.uniforms.uSize.value = Math.max(size * p.size, far * .0040 * p.open) * room; f.show.value.set(1 / room, Math.min(p.open + [0, .30, .15, .06][kind], 1), glow, p.dying);
        // The points stand clear of a large pearl, and come in to it by a little unless there is to be less movement.
        f.sign.visible = p.ready > 0;
        if (f.sign.visible) {
          const one = far * Math.max(SIGN, LEAST * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / innerHeight), wide = f.pearl.material.uniforms.uSize.value / room / one;
          f.mark.value.set(one, p.ready, Math.max(wide * 1.3 - 22, 0) + (s.calm ? 0 : 9 * (1 - p.ready) ** 2), Math.max(17, wide * 1.25)); f.before.value = 1 - Math.min(p.size * .6 / Math.max(far, .1), .5);
        }
        f.above.veil.geometry = edges[kind - 1]; f.above.step(s, p, way, f.speed, dt, fresh);
        up.set(0, 1, 0).applyQuaternion(q); f.ropes.step(f, p, dt, { way, side: side.set(1, 0, 0).applyQuaternion(q), up, fresh, root: ROOT });
      });
      leap.update(s);
    },
  };
}
