// Small hooks along the far rim and the arms that lead to it, none like another. All day they lie flat under the sea, and stand up as the rim rises.
import { BLEND, LIP } from './wall.js';
import { blade } from './shapes.js';

const THORN = [[14, -12, -26, -12, 13], [10, 10, -20, 14, 11], [9, 34, -11, 42, 8.5], [14, 56, 0, 68, 6], [27, 74, 20, 84, 3], [44, 81, 43, 83, 0]];

export function create({ scene, kit, coast }) {
  const { THREE } = kit, smooth = THREE.MathUtils.smoothstep, dice = kit.random(612), kinds = [3, 8].map((seed) => coast.bakery.skin({ name: `thorn ${seed}`, ...blade(THREE, THORN, { seed, size: .22 }), size: [256, 512], mesh: [30, 44] }));
  const rows = kinds.map(() => ({ at: [], uv: [], turn: [], foot: [], side: [], faces: [] })), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let k = 0; k < 96; k++) {
    // Thick in the bend at the back, thin along the arms.
    if (dice() < .22) { dice(); continue; }
    const u = (k + dice() * 1.9) / 98, t = 7.4 + 9.2 * u, i = Math.floor(t), f = t - i, x = LIP[i][0] + (LIP[i + 1][0] - LIP[i][0]) * f, z = LIP[i][1] + (LIP[i + 1][1] - LIP[i][1]) * f;
    const l = Math.hypot(LIP[i + 1][0] - LIP[i][0], LIP[i + 1][1] - LIP[i][1]), out = [-(LIP[i + 1][1] - LIP[i][1]) / l, (LIP[i + 1][0] - LIP[i][0]) / l];
    const middle = smooth(t, BLEND[0], BLEND[1]) * (1 - smooth(t, BLEND[2], BLEND[3])), big = (.20 + .95 * dice() ** 2.6) * (.55 + 1.15 * Math.min(Math.abs(t - 12.2) / 4, 1)), back = 4 + dice() * 34;
    // Their points look into the hollow, more or less.
    q.setFromEuler(e.set((dice() - .5) * .5, Math.atan2(-out[1], out[0]) + (dice() - .5) * 1.1 + middle * (t < 11.9 ? 1.1 : -1.1), (dice() - .5) * .5 - .12));
    const which = k % 2, it = kinds[which], r = rows[which], n = it.at.length / 3, from = r.at.length / 3, left = 1 - smooth(t, BLEND[0], BLEND[1]), right = smooth(t, BLEND[2], BLEND[3]), v = new THREE.Vector3(), uv = it.shape.attributes.uv.array, wide = .8 + dice() * .5;
    for (let c = 0; c < n; c++) {
      v.fromArray(it.at, c * 3); v.x *= wide; v.multiplyScalar(big).applyQuaternion(q);
      r.at.push(v.x, v.y, v.z); r.uv.push(uv[c * 2], uv[c * 2 + 1]); r.turn.push(q.x, q.y, q.z, q.w); r.foot.push(x - out[0] * back, -13 - 33 * middle, z - out[1] * back); r.side.push(left, 1 - left - right, right);
    }
    for (const c of it.shape.index.array) r.faces.push(c + from);
  }
  const all = rows.map((r, k) => {
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(r.at, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(r.uv, 2)).setAttribute('turn', new THREE.Float32BufferAttribute(r.turn, 4))
      .setAttribute('foot', new THREE.Float32BufferAttribute(r.foot, 3)).setAttribute('side', new THREE.Float32BufferAttribute(r.side, 3)).setIndex(r.faces);
    const it = new THREE.Mesh(g, coast.stone(kinds[k], { thorn: true })); it.frustumCulled = false; scene.add(it); return it;
  });
  return { update(s) { for (const it of all) it.visible = s.rise > .02; } };
}
