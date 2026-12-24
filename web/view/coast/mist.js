// Mist at the feet of the stone, all day and thickest in the morning, and what boils up where the coast leaves the sea.
import { along, wallAt } from './wall.js';

export function create({ scene, kit, coast }) {
  const { THREE } = kit, dice = kit.random(88), smooth = THREE.MathUtils.smoothstep, { cloud } = coast;
  const corners = [-1, -1, 1, -1, 1, 1, -1, 1], faces = [0, 1, 2, 0, 2, 3];
  function pieces(rows) {
    const g = new THREE.InstancedBufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap((c, i) => (i % 2 ? [c, 0] : [c])), 3)).setIndex(faces), many = rows.length;
    g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap((r) => r.at)), 3)).setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap((r) => r.size)), 4)); g.instanceCount = many; return g;
  }
  const head = `#include <shared>\nattribute vec3 at; attribute vec4 size; varying vec2 vPiece; varying vec4 vMist; varying vec3 vWorld;
    void put(vec3 middle, vec2 half_, vec4 mist) { vPiece = position.xy; vMist = mist; vec3 across = normalize(vec3(viewMatrix[0].x, 0., viewMatrix[2].x));
      vWorld = middle + across * position.x * half_.x + vec3(0., position.y * half_.y, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.); }\n`;
  const fine = { transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, fragmentShader: '#include <rock_mist>' };

  // Along the feet: x, z, how wide, how high.
  const feet = [];
  for (const [x, z, wide, high, thick] of [
    [-900, -2300, 230, 44, .8], [-700, -2180, 240, 34, .75], [-560, -2230, 210, 46, .85], [-430, -2290, 190, 52, .8], [-330, -2400, 160, 60, .75], [-270, -2520, 130, 46, .7], [-620, -2330, 260, 92, .55], [-480, -2420, 200, 110, .5], [-840, -2420, 260, 120, .5],
    [-240, -2700, 150, 40, .7], [-330, -2900, 210, 70, .8], [-250, -2960, 190, 46, .8], [-180, -3120, 170, 34, .75], [-420, -2850, 200, 100, .6], [-1000, -2800, 330, 120, .7], [-1220, -2700, 340, 100, .7],
    [400, -2480, 130, 24, .55], [540, -2440, 190, 30, .6], [720, -2450, 240, 34, .65], [900, -2480, 240, 34, .65], [60, -3300, 420, 30, .5],
  ]) feet.push({ at: [x, high * .42, z], size: [wide, high, dice() * 40, thick] });
  const thick = { value: 1 }, day = new THREE.Mesh(pieces(feet), kit.shader({ ...fine, uniforms: { uCoastCloud: { value: cloud }, uThick: thick },
    vertexShader: `${head}uniform float uThick; void main() { put(at + vec3(sin(uTime * .021 + size.z) * 26., sin(uTime * .05 + size.z) * 3., 0.), size.xy, vec4(size.z, size.w * uThick, 0., .25)); }` }));
  day.frustumCulled = false; day.renderOrder = 4; scene.add(kit.onClear(day));

  // Where the wall stands in the sea while it comes up, each piece climbs, spreads and is gone, and begins again.
  const rows = [], put = (t, far, wide, high, thick) => { const w = wallAt(along(t), 0, far); rows.push({ at: [w.at[0], 0, w.at[2]], size: [wide, high, dice() * 40, thick] }); }, sides = (t) => smooth(Math.abs(t - 11.9), 5.2, 7.8);
  // Close to the rock and low, further out in torn banks, and tall plumes at the feet of the falls and on both sides. The middle stays black.
  for (let k = 0; k < 32; k++) { const u = (k + dice()) / 32, t = u < .55 ? .8 + u / .55 * 7 : 16.4 + (u - .55) / .45 * 5.8; put(t, 34 + dice() * 40, 110 + dice() * 90, 40 + dice() * 46, .85 * sides(t)); }
  for (let k = 0; k < 14; k++) { const t = k % 2 ? 1 + dice() * 4.6 : 18.6 + dice() * 3.8; put(t, 150 + dice() * 170, 190 + dice() * 120, 52 + dice() * 60, .6); }
  for (const [t, far, wide, high] of [[4.45, 96, 62, 120], [4.7, 70, 46, 84], [2.95, 100, 84, 130], [3.5, 130, 80, 96], [1.75, 110, 110, 160], [2.3, 190, 120, 140], [19.35, 80, 52, 110], [18.8, 70, 40, 74], [20.5, 90, 76, 130], [20.0, 130, 70, 92], [21.7, 100, 96, 160], [21.1, 190, 110, 140], [7.65, 60, 44, 70], [16.5, 54, 36, 64], [5.8, 60, 50, 76], [17.6, 50, 40, 70]]) { const thick = sides(t) * .55 + .3; put(t, far, wide * 1.35, high * 1.15, thick); put(t + .12, far + 20, wide * 1.1, high * .8, thick * .85); }
  // And along the feet of both slopes at the far ends, which stand further out by then than they did in the morning.
  for (const [x, z, wide, high] of [[1500, -2180, 210, 70], [1720, -2240, 230, 90], [1930, -2330, 250, 100], [2130, -2450, 270, 80], [2330, -2590, 300, 60], [-980, -2130, 200, 80], [-1180, -2190, 220, 95], [-1380, -2290, 240, 90], [-1580, -2420, 270, 70], [-1770, -2560, 300, 55]]) for (let k = 0; k < 2; k++) rows.push({ at: [x + (dice() - .5) * 90, 0, z + k * 60], size: [wide, high * (1 - .3 * k), dice() * 40, .8] });
  const boils = { value: 0 }, inward = { value: 0 }, boil = new THREE.Mesh(pieces(rows), kit.shader({ ...fine, fragmentShader: '#include <rock_boil>', uniforms: { ...coast.told, uCoastCloud: { value: cloud }, uBoils: boils, uInward: inward },
    vertexShader: `${head}uniform float uBoils, uInward; void main() { float life = fract(uTime / (9. + mod(size.z, 6.) + size.y * .03) + size.z), grow = .55 + life * .75, tall = size.y / size.x;
      put(at + vec3(sin(size.z * 9.) * 34. * life, size.y * (.05 + .95 * life) * (.45 + .55 * uBoils), 0.) + vec3(-at.x * .55, 20., -260.) * uInward * (.4 + .6 * life) * smoothstep(-2650., -2350., at.z + 200.), size.xy * grow, vec4(size.z, size.w * uBoils * smoothstep(0., .18, life) * smoothstep(1., .45, life), tall, life)); }` }));
  boil.frustumCulled = false; boil.renderOrder = 6; scene.add(kit.onClear(boil));

  return {
    update(s) {
      const above = s.eye_under < 0, h = s.hour, morning = 1 - smooth(Math.abs(h - 6.6), .8, 4), dusk = 1 - smooth(Math.abs(h - 19.5), 1, 3.5);
      thick.value = (.28 + .42 * Math.max(morning, dusk * .5, s.night * .55)) * (1 - smooth(s.rise, .02, .3)); day.visible = above && thick.value > .01;
      const { met } = coast.motion, blast = smooth(met, 0, 1.6) * (1 - smooth(met, 5, 8.5)); inward.value = smooth(met, 0, 6); boils.value = .9 * blast + (1 - blast) * smooth(s.rise, .02, .3) * (s.beat > 8 ? 1 - .75 * smooth(s.beat_part, 0, .3) : 1) * (1 - smooth(s.close, .72, .95)) * (1 - .45 * smooth(s.beat + s.beat_part, 8.1, 8.8)); boil.visible = above && boils.value > .01;
    },
  };
}
