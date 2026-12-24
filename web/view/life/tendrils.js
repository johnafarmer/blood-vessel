// The two tendrils of a skate. Each is a row of places that are pulled along by the one before and carried by the water, so a turn runs down them a while after the body made it.
const NODES = 22;

export function tendrils(kit, over) {
  const { THREE } = kit, places = Array.from({ length: NODES * 2 }, () => new THREE.Vector3()), go = places.map(() => new THREE.Vector3());
  const LONG = 72, AROUND = 6, at = [], faces = [];
  for (let k = 0; k < 2; k++) for (let i = 0; i <= LONG; i++) for (let j = 0; j < AROUND; j++) at.push(i / LONG, j / AROUND * Math.PI * 2, k);
  for (let k = 0; k < 2; k++) for (let i = 0; i < LONG; i++) for (let j = 0; j < AROUND; j++) { const o = k * (LONG + 1) * AROUND, a = o + i * AROUND + j, b = o + i * AROUND + (j + 1) % AROUND; faces.push(a, b, a + AROUND, b, b + AROUND, a + AROUND); }
  const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)).setIndex(faces);
  const thick = { value: .1 }, show = { value: new THREE.Vector3() };
  const it = new THREE.Mesh(shape, kit.shader({ ...over, side: THREE.DoubleSide, uniforms: { uRope: { value: places }, uThick: thick, uShow: show }, vertexShader: '#include <life_rope_vert>', fragmentShader: '#include <life_rope>' }));
  it.frustumCulled = false;
  const root = new THREE.Vector3(), d = new THREE.Vector3(), flow = new THREE.Vector3();
  return {
    it,
    step(f, p, dt, { way, side, up, fresh, root: [rx, ry, rz] }) {
      const size = p.size, each = size * [0, 1.35, 1.25, 1.15][f.kind] / (NODES - 1), t = p.beat;
      thick.value = size * .0038; show.value.set(p.glow, p.dying, p.hurt);
      for (let k = 0; k < 2; k++) {
        const s = k ? 1 : -1, first = k * NODES;
        root.fromArray(p.pos).addScaledVector(side, (s * rx + f.turn * rz * rz * 1.1 + .012 * Math.sin(t * .5 - rz * 6)) * size).addScaledVector(way, -rz * size).addScaledVector(up, (ry + .003 * Math.sin(t - rz * 4.2)) * size);
        if (fresh) for (let i = 0; i < NODES; i++) { places[first + i].copy(root).addScaledVector(way, -i * each); go[first + i].set(0, 0, 0); }
        const moved = d.copy(root).sub(places[first]).length(); places[first].copy(root);
        // What moves it sideways as a whole, a current for one, moves its water too.
        d.addScaledVector(way, -d.dot(way)).multiplyScalar(.9); for (let i = 1; i < NODES; i++) places[first + i].add(d);
        if (dt <= 0 && moved === 0) continue;
        for (let i = 1; i < NODES; i++) {
          const a = places[first + i], b = places[first + i - 1], far = i / (NODES - 1);
          // The water takes each part backward and to and fro, a little later the further out it is.
          const wave = Math.sin(t * .75 - i * .42 + k * 1.9) * size * .11 * far, lift = Math.cos(t * .58 - i * .36 + k * 2.6) * size * .10 * far;
          flow.copy(way).multiplyScalar(-size * (.22 + .10 * (1 - far)) - f.speed * .35).addScaledVector(side, wave * 2.2 + s * size * .035 * (1 - far)).addScaledVector(up, lift * 2.2);
          go[first + i].lerp(flow, 1 - Math.exp(-dt * 3)); a.addScaledVector(go[first + i], dt);
          d.copy(a).sub(b); const long = d.length() || 1; a.copy(b).addScaledVector(d, each / long);
        }
      }
    },
  };
}
