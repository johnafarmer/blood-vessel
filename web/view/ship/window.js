// The window: what she is from the wheel once she is shut. On each side a broad fluted rib leans in over the rail and parts toward the top, and the corner sail, the very one that hung there
// a moment before, has been drawn over both and thinned to a clear skin with its veins in it. Only the view from the wheel has it. What the others see is ribs.js.
import { cap } from './form.js';
import { Shape, blend, clamp, dot, ease, mix, path, sub, unit } from './shape.js';

/** The eye at the wheel, and how high its picture is at 16 by 9, as a tangent. Other pictures are taller or lower, and the window with them, so its corners stay in the corners. */
const EYE = 7.5, HIGH = .4556;
/** Everything over the eye is as much taller as the picture is. */
export const taller = (p, tall) => (p[1] > EYE ? [p[0], EYE + (p[1] - EYE) * tall, p[2]] : p);

// Out from the middle, up, and along her. The rib from the rail to the ridge, the arm that leaves it, and the arch behind the eye.
const RIB = path([[4.86, 5.35, 11.0], [4.72, 6.10, 10.6], [4.50, 7.05, 10.1], [4.12, 8.45, 9.55], [3.82, 9.45, 9.25], [3.42, 10.35, 9.0], [2.25, 11.95, 8.9], [-.16, 12.75, 8.8]]);
const ARM = path([[4.12, 8.45, 9.55], [4.02, 9.15, 8.9], [3.78, 10.05, 8.0], [2.72, 11.2, 6.7], [1.50, 11.90, 6.1], [-.10, 12.25, 5.9]]);
const AFT = path([[4.90, 5.80, 13.2], [4.98, 7.4, 13.0], [4.80, 8.9, 12.8], [4.30, 10.3, 12.6], [2.7, 12.0, 12.4], [0, 12.9, 12.2]]);
const FORK = (() => { let best = 0; for (let t = 0; t < 1; t += .002) if (Math.abs(RIB(t)[1] - 8.45) < Math.abs(RIB(best)[1] - 8.45)) best = t; return best; })();
/** The edge of the skin toward the bow: up the rib as far as the fork, then along the arm. */
const front = (v) => (v < .30 ? RIB(FORK * v / .30) : ARM((v - .30) / .70));
/** The skin, u 0 behind the eye to 1 at its front edge, v 0 low to 1 at the ridge. It lies over the rib, not under it. */
export function skinned(side, u, v) {
  const p = blend(AFT(v), front(v), u), out = Math.sin(Math.PI * u) * .30 * (1 - v * .4) + .10 * v * (1 - v); return [side * (p[0] + out * (1 - v * .6)), p[1] + out * .8 * v, p[2]];
}

/** How near a rib a place lies as the eye at the wheel sees it: 1 along it, 0 from about a fifth of the field on. There the skin is clear, so whatever swims by is seen whichever way one looks. */
const EYE_AT = [0, EYE, 15], BONES = Array.from({ length: 80 }, (_, i) => [RIB(i / 79), ARM(i / 79)]).flat();
function beside([x, y, z], side) {
  const way = unit(sub([x * side, y, z], EYE_AT)); let best = -1; for (const p of BONES) best = Math.max(best, dot(way, unit(sub(p, EYE_AT)))); return Math.pow(1 - ease(.03, .30, Math.acos(Math.min(best, 1))), 1.35);
}

export function window_({ ship, kit, skins, pose, webs, wide }) {
  const { THREE } = kit, uRib = { value: new Float32Array(6) }, uTall = { value: 1 }, uGone = { value: 0 }, uThin = { value: 0 }, uShown = { value: 0 }, uAlive = { value: 0 }, zero = { value: 0 };
  const moving = { uRib, uTall, uGone, uSeat: zero, uTight: zero, uSwim: zero, uThin, uShown, uAlive }, tall = `transformed.y += max(transformed.y - ${EYE.toFixed(1)}, 0.) * (uTall - 1.);`;
  // It grows out of the rail along its own line, and swings in as it goes.
  const grown = { open: .16, mid: .62, shut: 1 }, shapes = Object.entries(grown).map(([name, far]) => {
    const sack = new Shape().carry('aRib', 5, 5, 0), swing = name === 'mid' ? .4 : 0;
    for (const side of [-1, 1]) {
      const at = (t) => { const p = RIB(t * far); return [side * (p[0] + swing * .9 * t * t), p[1] + swing * .4 * t, p[2] + swing * .5 * t]; };
      const flute = (a, t) => 1 - .19 * Math.pow(Math.max(Math.cos(a * 4 + .5 + t * .8), 0), 3) + .035 * Math.cos(a * 2) + .012 * Math.sin(t * 31 + a * 3), end = name === 'shut' ? () => 1 : (t) => Math.pow(clamp((1 - t) * 1.6), .6);
      const look = (t, a) => [mix(.62, 1, .5 + .5 * Math.cos(a)) * (1 - .45 * Math.pow(Math.max(Math.cos(a * 4 + .5 + t * .8), 0), 3)), clamp(.35 + .5 * Math.pow(Math.max(Math.cos(a * 4 + .5 + Math.PI), 0), 2)), .5, .35], swell = (t, m, w) => 1 + .34 * Math.exp(-Math.pow((t - m) / w, 2));
      sack.sweep(at, (t) => { const k = mix(.265, .115, Math.pow(t, .8)) * swell(t, FORK, .075) * end(t); return [k * .82 + .008, k + .008]; }, { steps: 70, around: 26, tile: [2.3, 1.1], up: [side * .75, .25, -.45], bulge: flute, look });
      const arm = (t) => { const p = ARM(t), q = at(1); return name === 'shut' ? [side * p[0], p[1], p[2]] : name === 'mid' ? at(mix(FORK, .97, t)) : q; };
      sack.sweep(arm, (t) => { const k = name === 'open' ? .004 : (mix(.20, .085, Math.pow(t, .45)) + .10 * Math.exp(-t * 14)) * ease(-.02, .07, t) * (name === 'mid' ? .45 * (1 - t) + .01 : 1); return [k * .85, k]; }, { steps: 54, around: 16, tile: [2.1, .8], up: [side * .6, .6, -.3], bulge: flute, look });
    }
    // Where the two sides meet a thin ridge of bone holds them.
    const top = [ARM(1), RIB(1), AFT(1)].map(([, y, z]) => [0, y + .03, z]), from = [0, 12.7, 8.8]; sack.sweep(path(top.map((p) => (name === 'shut' ? p : blend(from, p, .02)))), () => (name === 'shut' ? .062 : .002), { steps: 20, around: 10, tile: [2.1, .8], up: [0, 1, 0], look: [.9, .5, .5, .3] });
    return sack.geometry;
  });
  const [bone, mid, shut] = shapes; for (const [name, g] of [['aMid', mid], ['aShut', shut]]) { bone.setAttribute(name, g.attributes.position); bone.setAttribute(`${name}Out`, g.attributes.normal); }
  const ribs = kit.casts(new THREE.Mesh(bone, skins.bone({ roughness: .38, thin: .95, uniforms: moving, vertexHead: '#include <ship_ribs>\nuniform float uTall;', vertex: `closing(uRib[5], transformed, objectNormal); ${tall}`, own: 'if (gone()) discard;' })));

  // Everything clear that lives outside is behind it, so it is drawn after all of that.
  // The skin, one piece for each side with the veins of the sail that hung there, and a piece behind the eye that comes down on the quarterdeck.
  const films = [-1, 1].map((side, i) => {
    const sheet = new Shape().sheet(30, 40, (u, v) => skinned(side, u, v), { flip: side < 0, uv: [1, 1], look: (u, v) => [1, beside(skinned(side, u, v), side), .5, 0] }), back = new Shape();
    back.sheet(16, 30, (u, v) => { const p = skinned(side, 0, v), low = skinned(side, 0, 0), z = mix(p[2], 20.4, u), high = Math.pow(1 - Math.pow(u, 1.45), .86); return [p[0] * mix(1, .86, u * u), cap(z) + .1 + (p[1] - low[1]) * high + (low[1] - cap(p[2]) - .1) * (1 - u), z]; }, { flip: side > 0, uv: (u, v) => [u * .8, v], look: [1, 0, .5, 0] });
    return [sheet, back].map((it, k) => { const film = new THREE.Mesh(it.geometry, skins.finish(kit.clear({ color: '#000', roughness: .24, side: THREE.DoubleSide, uniforms: { ...skins.shared, ...moving, uVeins: { value: webs[k ? 1 - i : i] }, uGlass: { value: skins.glass }, uWide: { value: new THREE.Vector2(...wide[i]) } },
      vertexHead: `${skins.VERTEX_HEAD}\n#include <shared>\nuniform float uTall, uThin;`, vertex: `vLook = vec4(1., aLook.y, 1., 1.); vSt = uv; ${tall} transformed += objectNormal * sin(uTime * 1.1 + position.y * 1.3 + position.z) * .012; transformed += objectNormal * (1. - uThin) * .10 * sin(uTime * 8. + position.y * 2.) * sin(uv.x * 3.14);`,
      head: `${skins.HEAD}\nuniform sampler2D uVeins, uGlass; uniform vec2 uWide; uniform float uThin, uShown, uAlive;`, surface: '#include <ship_window>' }), 0, .55)); film.renderOrder = 40; return kit.onClear(film); });
  }).flat();
  for (const it of [ribs, ...films]) { it.name = 'window'; it.frustumCulled = false; ship.add(it); }
  return { tall: () => uTall.value, update(s) {
    uTall.value = clamp(Math.tan(s.eye_fov / 2) / HIGH, .70, 1.45); uGone.value = Math.max(ease(.12, .40, s.eye_mode), ease(0, 1, pose.ending)); uRib.value[5] = pose.window;
    uShown.value = ease(.72, .84, pose.fold) * (1 - uGone.value); uThin.value = ease(.80, 1, pose.fold); uAlive.value = clamp(s.depth / 20);
    ribs.visible = uGone.value < 1 && pose.window > .002; for (const it of films) it.visible = uShown.value > .002;
  } };
}
