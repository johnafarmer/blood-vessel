// The small ones far off that nobody hunts: a school of tiny lit skates, each with hair-fine streaks behind it. Blood leads twelve of them, and a few more keep to each leader.
const FIRST = 4, LEADERS = 12, EACH = 6, MANY = LEADERS * EACH, HAIRS = 6, KNOTS = 18;

/** Fins and body as a few dozen faces, then the hairs as strips. `aPart`: 0 the body, 1 a hair, then which one, how far along it, and which edge. */
function little(THREE) {
  const at = [], part = [], faces = [], add = (p, q = [0, 0, 0, 0]) => { at.push(...p); part.push(...q); return at.length / 3 - 1; };
  const ROWS = 7, lerp = (a, b, t) => a + (b - a) * t;
  for (const side of [-1, 1]) {
    const first = at.length / 3;
    for (let i = 0; i <= ROWS; i++) { const t = i / ROWS, x = .5 * Math.sin(t * 1.5708), lead = lerp(-.20, .26, t * t), back = lerp(.16, .26, Math.pow(t, 1.6)) - .10 * Math.sin(t * Math.PI); for (const v of [0, .5, 1]) add([side * x, 0, lerp(lead, back, v)]); }
    for (let i = 0; i < ROWS; i++) for (const j of [0, 1]) { const a = first + i * 3 + j; faces.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  }
  const ring = [[-.66, .004], [-.40, .012], [-.24, .034], [-.04, .046], [.14, .020], [.24, .002]].map(([z, r]) => Array.from({ length: 5 }, (_, k) => add([Math.cos(k / 5 * 6.283) * r, Math.sin(k / 5 * 6.283) * r * .8, z])));
  for (let i = 0; i < ring.length - 1; i++) for (let k = 0; k < 5; k++) { const a = ring[i][k], b = ring[i][(k + 1) % 5], c = ring[i + 1][k], d = ring[i + 1][(k + 1) % 5]; faces.push(a, b, c, b, d, c); }
  for (let h = 0; h < HAIRS; h++) for (let i = 0; i <= KNOTS; i++) { const a = add([0, 0, 0], [1, h, i / KNOTS, -1]); add([0, 0, 0], [1, h, i / KNOTS, 1]); if (i < KNOTS) faces.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.InstancedBufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)).setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(part), 4)); g.setIndex(faces); return g;
}

export function create({ scene, kit }) {
  const { THREE } = kit, dice = kit.random(613), shape = little(THREE), place = new Float32Array(MANY * 4), way = new Float32Array(MANY * 4), mood = new Float32Array(MANY * 4);
  const row = (a) => new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage), rows = [row(place), row(way), row(mood)];
  shape.setAttribute('aPlace', rows[0]).setAttribute('aWay', rows[1]).setAttribute('aMood', rows[2]); shape.instanceCount = MANY;
  const it = new THREE.Mesh(shape, kit.shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: '#include <life_school_vert>', fragmentShader: '#include <life_school>' }));
  it.frustumCulled = false; it.renderOrder = 6; scene.add(kit.onClear(it));
  const V = () => new THREE.Vector3(), q = new THREE.Quaternion(), a = V(), b = V(), c = V();
  const all = Array.from({ length: MANY }, (_, i) => {
    const k = i % EACH;
    // The leader in front, the others behind and beside it, none in line.
    return { lead: Math.floor(i / EACH), off: k ? new THREE.Vector3((dice() - .5) * 26, (dice() - .5) * 11, 4 + k * 4.5 + dice() * 6) : V(), size: k ? .9 + 1.3 * dice() * dice() : 2.3, at: V(), go: V(), way: new THREE.Vector3(0, 0, -1), turn: 0, beat: dice() * 6.28, seed: dice(), kind: 0 };
  });
  return {
    update(s) {
      const dt = Math.min(s.dt || 0, .1); it.visible = s.eye_under > 0; let n = 0;
      for (const f of all) {
        const p = s.prey[FIRST + f.lead], here = p.kind > 0; q.fromArray(p.quat); c.fromArray(p.pos); b.copy(f.off).applyQuaternion(q).add(c);
        b.y += Math.sin(s.time * .35 + f.seed * 40) * 1.2 * (f.off.z ? 1 : 0); b.x += Math.sin(s.time * .27 + f.seed * 70) * 1.6 * (f.off.z ? 1 : 0);
        if (!f.kind || f.at.distanceTo(b) > 40) { f.at.copy(b); f.go.set(0, 0, 0); f.way.set(0, 0, -1).applyQuaternion(q); f.kind = 1; }
        else if (dt > 0) {
          // Drawn to its place in the school, a little late, never exactly there.
          a.copy(b).sub(f.at).multiplyScalar(2.2); f.go.lerp(a, 1 - Math.exp(-dt * 2.5)); f.at.addScaledVector(f.go, dt);
          a.copy(f.go); if (a.lengthSq() > .2) { a.normalize(); c.crossVectors(f.way, a); f.turn += (THREE.MathUtils.clamp(-c.y / dt, -1.2, 1.2) - f.turn) * (1 - Math.exp(-dt * 2)); f.way.lerp(a, 1 - Math.exp(-dt * 5)).normalize(); }
          f.beat += dt * (3 + f.go.length() * .5);
        }
        const o = n++ * 4; place[o] = f.at.x; place[o + 1] = f.at.y; place[o + 2] = f.at.z; place[o + 3] = here ? f.size : 0;
        way[o] = f.way.x; way[o + 1] = f.way.y; way[o + 2] = f.way.z; way[o + 3] = f.turn; mood[o] = f.beat; mood[o + 1] = f.seed; mood[o + 2] = p.glow; mood[o + 3] = 1;
      }
      for (const r of rows) r.needsUpdate = true;
    },
  };
}
