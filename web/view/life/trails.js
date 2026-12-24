// The trail of the followed skate and the four lesser ones: thousands of specks along the ways the view block gives, newest place first.
// Blood moves every place one further back each time it adds one. Here each place keeps its column in a small picture, so a speck stays where it was shed.
const LONG = 256, LESSER = 4, SHORT = 32, SPECKS = 110000, MILK = 2000, FEW = 260;

export function create({ scene, kit, camera, state }) {
  const { THREE } = kit, dice = kit.random(77), places = new Float32Array(LONG * (LESSER + 1) * 4);
  const ways = new THREE.DataTexture(places, LONG, LESSER + 1, THREE.RGBAFormat, THREE.FloatType); ways.needsUpdate = true;
  // For each trail: the newest column, how many columns, and the newest place as it was.
  const turns = Array.from({ length: LESSER + 1 }, (_, i) => new THREE.Vector4(0, i ? SHORT : LONG, 0, 0)), last = turns.map(() => new Float32Array(4));
  const uniforms = { uWays: { value: ways }, uTurns: { value: turns }, uUnclip: { value: new THREE.Matrix4() } };

  function specks(kind, many, few) {
    const all = many + few * LESSER, seed = new Float32Array(all * 4), rest = new Float32Array(all * 4);
    for (let i = 0; i < all; i++) {
      const trail = i < many ? 0 : 1 + ((i - many) % LESSER), long = trail ? SHORT : LONG;
      seed.set([Math.floor(dice() * long), dice(), 0, trail], i * 4); rest.set([dice(), dice(), dice(), dice()], i * 4);
    }
    const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(all * 3), 3)).setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)).setAttribute('aDice', new THREE.BufferAttribute(rest, 4));
    const it = new THREE.Points(shape, kit.shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...uniforms, uKind: { value: kind }, uCrowd: { value: 1 }, uFace: { value: 1.1 } }, vertexShader: '#include <life_trail_vert>', fragmentShader: '#include <life_trail>' }));
    it.frustumCulled = false; it.renderOrder = 8; scene.add(kit.onClear(it)); return it;
  }
  const all = [specks(1, MILK, 0), specks(0, SPECKS, FEW)];

  /** Copies one trail to its row, and turns the row on by as many places as Blood added since. */
  function lay(trail, from, start, long) {
    const t = turns[trail], was = last[trail];
    for (let k = 1; k <= 6; k++) if (from[start + k * 4] === was[0] && from[start + k * 4 + 1] === was[1] && from[start + k * 4 + 2] === was[2] && from[start] !== was[0]) { t.x = (t.x + k) % long; break; }
    for (let c = 0; c < 4; c++) was[c] = from[start + c];
    for (let i = 0; i < long; i++) { const to = (trail * LONG + (t.x - i + long) % long) * 4, at = start + i * 4; for (let c = 0; c < 4; c++) places[to + c] = from[at + c]; }
  }
  const { trail, lesser } = state;
  return {
    update(s) {
      const on = s.trail_len > 0, under = s.eye_under > 0;
      if (on) lay(0, trail, 0, LONG); else for (let i = 0; i < LONG; i++) places[i * 4 + 3] = 0;
      for (let k = 0; k < LESSER; k++) lay(k + 1, lesser, k * SHORT * 4, SHORT);
      ways.needsUpdate = true;
      for (const it of all) { it.material.depthTest = under; it.visible = on && (under || it !== all[0]) || it === all[1]; }
      // From above a third of the specks are enough for a glimmer. The lesser ones come last and are only seen below.
      all[1].geometry.setDrawRange(under && !on ? SPECKS : 0, under ? Infinity : on ? SPECKS / 3 : 0);
    },
    before() { uniforms.uUnclip.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); },
  };
}
