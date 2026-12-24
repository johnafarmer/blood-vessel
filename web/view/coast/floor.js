// The rock under the sea. Every pinnacle of the view block is a stand of crags that can be touched. Between and around them stand others that are only seen: low ones under
// the deepest way she goes, and far ones outside the hunting water, which sink out of sight before anybody comes to them. Together they stand in layers wherever one looks.
import { GROUND, SPIRE } from './shapes.js';

const FLOOR = -230, DEEPEST = -146;
/** Which of a kind's shapes is drawn up to how far, in meters. */
const STEPS = [62, 135, 235];
/** How far off a crag can still be made out: a low one, and a high one that stands against the haze. */
const SEEN = 300, SEEN_HIGH = 640;

export function create({ scene, camera, kit, coast, state }) {
  const { THREE } = kit, { skin } = coast.bakery, dice = kit.random(17), crags = [];
  const kinds = [2.3, 7.9, 13.1].map((seed) => skin({ name: `crag ${seed}`, code: SPIRE, uniforms: { uSeed: { value: seed } }, size: [1024, 1024], mesh: [144, 184] }));
  /** How far a pinnacle reaches from its middle at a height, as coast.flank in Blood. */
  const flank = (wide, top, y) => { const down = Math.min(Math.max((top - y) / (top - FLOOR), 0), 1); return wide * (.48 * down ** .25 + .52 * down * down); };
  function crag(x, high, z, thick, { sinks = false, lean = .20 } = {}) {
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler((dice() - .5) * lean, dice() * 6.28, (dice() - .5) * lean));
    crags.push({ kind: crags.length % 3, at: [x, high, z], turn: turn.toArray(), size: [thick, (high - FLOOR + 24) / 200, thick], sinks, far: 0 });
  }
  /** A stand: the highest in the middle, the others around it, each lower and as far out as the rock is allowed to be there. */
  function stand(x, z, wide, top, many, more) {
    const start = dice() * 6.28;
    crag(x, top, z, .52 + wide / 230, more);
    for (let k = 1; k < many; k++) {
      const a = start + k * 6.28 / (many - 1) + dice() * .6, high = top - 3 - dice() ** 1.7 * 58, thick = (.42 + dice() * .50) * (.6 + wide / 260), far = Math.max(flank(wide, top, high - 26) - 17 * thick, 9) * (.82 + .22 * dice());
      crag(x + Math.cos(a) * far, high, z + Math.sin(a) * far, thick, more);
    }
  }
  const solid = []; for (let i = 0; i < state.stones.length; i += 4) if (state.stones[i + 2]) solid.push([...state.stones.slice(i, i + 4)]);
  for (const [x, z, wide, top] of solid) stand(x, z, wide, top, wide > 100 ? 11 : wide > 80 ? 8 : 5);
  const free = (x, z, room) => solid.every(([a, b, wide]) => Math.hypot(x - a, z - b) > wide * .75 + room);
  // Low ones all over the floor, so there is something under her and ahead wherever the water is open.
  for (let z = 260; z > -2250; z -= 92) for (let x = -640; x <= 640; x += 104) { const px = x + (dice() - .5) * 88, pz = z + (dice() - .5) * 78; if (free(px, pz, -10)) crag(px, DEEPEST - dice() * 38, pz, .5 + dice() * .6, { lean: .3 }); }
  // Far ones around all of it, high and broad.
  for (let z = 420; z > -2300; z -= 150) for (const side of [-1, 1]) for (const out of [980, 1150]) stand(side * (out + dice() * 110), z + (dice() - .5) * 110, 150 + dice() * 90, -9 - dice() * 30, 4, { sinks: true });
  for (let x = -820; x <= 820; x += 165) for (const z of [480, 660]) stand(x + (dice() - .5) * 90, z + dice() * 80, 140 + dice() * 80, -9 - dice() * 30, 4, { sinks: true });

  const uniforms = (it) => ({ uSkinNormal: { value: it.normal }, uSkinLook: { value: it.look }, uStoneGrain: { value: coast.grain } });
  const program = (far) => ({ vertexShader: `attribute vec3 at, size; attribute vec4 turn; varying vec2 vSkin; varying vec3 vWorld, vPlace; varying vec4 vTurn;
      void main() { vSkin = uv; vec3 p = position * size; vPlace = p; vTurn = turn; p += 2. * cross(turn.xyz, cross(turn.xyz, p) + turn.w * p); vWorld = p + at; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.); }`, fragmentShader: `${far ? '#define FAR\n' : ''}#include <rock_spire>` });
  /** Many of one shape. `push` puts one more there, and `done` sends them to the card. */
  function many(shape, material, most, order) {
    const g = new THREE.InstancedBufferGeometry(), at = new Float32Array(most * 10), rows = new THREE.InstancedInterleavedBuffer(at, 10).setUsage(THREE.DynamicDrawUsage); let n = 0;
    g.index = shape.index; for (const name of ['position', 'uv']) g.setAttribute(name, shape.attributes[name]);
    [['at', 3, 0], ['size', 3, 3], ['turn', 4, 6]].forEach(([name, size, from]) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(rows, size, from)));
    const it = new THREE.Mesh(g, material); it.frustumCulled = false; it.renderOrder = order; scene.add(it);
    return { it,
      push(s, sunk = 0) { if (n >= most) return; const i = n++ * 10; at.set(s.at, i); at[i + 1] -= sunk; at.set(s.size, i + 3); at.set(s.turn, i + 6); },
      done() { g.instanceCount = n; it.visible = n > 0; if (n) { rows.clearUpdateRanges(); rows.addUpdateRange(0, n * 10); rows.needsUpdate = true; } n = 0; } };
  }
  const sets = kinds.map((k) => { const near = kit.shader({ ...program(false), uniforms: uniforms(k) }), far = kit.shader({ ...program(true), uniforms: uniforms(k) }); return [[k.shape, near], [k.mid, near], [k.far, far], [k.least, far]].map(([shape, material], i) => many(shape, material, 260, -4 + i)); });
  const ground = skin({ name: 'ground', code: GROUND, size: [1024, 1024], mesh: [240, 240], around: false, flip: true }), floor = many(ground.mid, kit.shader({ ...program(true), uniforms: uniforms(ground) }), 1, 0);
  floor.push({ at: [0, 0, 0], size: [1, 1, 1], turn: [0, 0, 0, 1] }); floor.done();

  const ahead = new THREE.Vector3(), seen = [];
  return {
    update(s) {
      const below = s.eye_under > -4, [x, , z] = s.eye_pos; floor.it.visible = below; seen.length = 0;
      ahead.set(0, 0, -1).applyQuaternion(camera.quaternion); const l = Math.hypot(ahead.x, ahead.z), steep = l < .5, ax = ahead.x / (l || 1), az = ahead.z / (l || 1);
      for (const it of crags) {
        const dx = it.at[0] - x, dz = it.at[2] - z, wide = 75 * it.size[0], reach = !below ? 90 : it.at[1] > -48 ? SEEN_HIGH : SEEN; if (Math.abs(dx) > reach + wide || Math.abs(dz) > reach + wide) continue;
        it.far = Math.hypot(dx, dz); if (it.far - wide > reach) continue;
        // Only what is before the eye, and a good deal beside it.
        if (!steep && it.far > wide && (dx * ax + dz * az) + wide * 1.2 < it.far * .52) continue;
        seen.push(it);
      }
      // The nearest first, so what stands behind it is not worked out at all.
      seen.sort((a, b) => a.far - b.far);
      for (const it of seen) { const d = it.far - 30 * it.size[0], step = d < STEPS[0] ? 0 : d < STEPS[1] ? 1 : d < STEPS[2] ? 2 : 3, near = it.sinks ? Math.min(Math.max((215 - it.far) / 110, 0), 1) : 0; sets[it.kind][step].push(it, near * near * (3 - 2 * near) * (it.at[1] - DEEPEST)); }
      for (const k of sets) for (const one of k) one.done();
    },
  };
}
