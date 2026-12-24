// The wake: a picture of the sea from above, drawn anew each frame along the way the ship has come. The sea takes its ridges and its froth from it, so the wake
// lies on the waves and moves with them. It stays where the blood is and not where the ship is.
const MANY = 230, EVERY = 2, ACROSS = 380, SIDE = 1024;
/** From her middle to the stem. */
const STEM = 22;

export function create({ kit, renderer, uniforms: u }) {
  const { THREE } = kit, ROWS = MANY + 3, at = new Float32Array(ROWS * 2 * 3), row = new Float32Array(ROWS * 2 * 4), faces = [];
  for (let i = ROWS - 2; i >= 0; i--) { const p = i * 2; faces.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); }
  const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('aRow', new THREE.BufferAttribute(row, 4).setUsage(THREE.DynamicDrawUsage)).setIndex(faces);
  // Meters along the path are counted from a round number a little ahead of her, so they stay small and the pattern still stays with the blood.
  const ROUND = 192, along = { value: 0 };
  const material = kit.shader({
    depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uWakeAt: u.uWakeAt, uWakeAlong: along },
    vertexShader: '#include <shared>\nuniform vec4 uWakeAt; attribute vec4 aRow; varying vec4 vRow; varying vec2 vPlace; void main() { vRow = aRow; vPlace = position.xz + uDrift; gl_Position = vec4((position.xz - uWakeAt.xy) * uWakeAt.z * 2., 0., 1.); }',
    fragmentShader: '#include <sea_furrow>',
  });
  // Places along the way have to be exact, or the strands would show steps, so they get a picture of their own that is not mixed: what is newer lies on top.
  const tells = kit.shader({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, defines: { WAY: 1 }, uniforms: { uWakeAlong: along }, vertexShader: material.vertexShader, fragmentShader: material.fragmentShader });
  const strip = new THREE.Mesh(shape, material), alone = new THREE.Scene(), still = new THREE.Camera(); strip.frustumCulled = false; alone.add(strip); alone.matrixWorldAutoUpdate = false;
  const target = new THREE.WebGLRenderTarget(SIDE, SIDE, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const way = new THREE.WebGLRenderTarget(SIDE, SIDE, { type: THREE.FloatType, depthBuffer: false });
  u.uWake.value = target.texture; u.uWakeWay.value = way.texture; u.uWakeAt.value.set(0, 0, 1 / ACROSS, ACROSS / SIDE);

  // Where she has been, the newest first, in the blood's own places. `gone` counts the meters.
  const path = Array.from({ length: MANY }, () => ({ x: 0, z: 0, sin: 0, cos: 1, on: 0, gone: 0 })), clear = new THREE.Color(0, 0, 0), kept = new THREE.Color();
  let gone = 0, last = null;
  const put = (i, x, z, sin, cos, s, on, far) => {
    const wide = 14 + .40 * Math.max(s, 0), n = i * 2;
    for (let k = 0; k < 2; k++) { const o = k ? wide : -wide; at.set([x + cos * o, 0, z + sin * o], (n + k) * 3); row.set([o, s, on, far], (n + k) * 4); }
  };
  return {
    update(s) {
      const x = s.ship_pos[0] + s.drift[0], z = s.ship_pos[2] + s.drift[1], sin = Math.sin(s.heading), cos = Math.cos(s.heading), on = s.depth < 2.5 ? Math.min(Math.max(s.speed - .8, 0) / 8, 1.15) * (1 - Math.max(s.depth, 0) / 2.5) : 0;
      const moved = last ? Math.hypot(x - last.x, z - last.z) : 99;
      if (moved > 60) {
        // She was already sailing before anybody looked.
        path.forEach((p, i) => { const back = (i + 1) * EVERY; p.x = x - sin * back; p.z = z + cos * back; p.sin = sin; p.cos = cos; p.on = on; p.gone = gone - back; });
        last = { x, z };
      } else if (moved > EVERY) { gone += moved; const p = path.pop(); Object.assign(p, { x, z, sin, cos, on, gone }); path.unshift(p); last.x = x; last.z = z; }
      const now = gone + Math.hypot(x - last.x, z - last.z), [dx, dz] = s.drift;
      along.value = (Math.ceil((now + STEM) / ROUND) + 1) * ROUND;
      // From before the stem to her middle she is straight, and behind her it follows the way she came.
      put(0, x + sin * (STEM + 1) - dx, z - cos * (STEM + 1) - dz, sin, cos, -1, on, now + STEM + 1); put(1, x + sin * 8 - dx, z - cos * 8 - dz, sin, cos, STEM - 8, on, now + 8); put(2, x - dx, z - dz, sin, cos, STEM, on, now);
      for (let i = 0; i < MANY; i++) { const p = path[i]; put(i + 3, p.x - dx, p.z - dz, p.sin, p.cos, STEM + now - p.gone, p.on * (1 - i / (MANY - 1)), p.gone); }
      shape.attributes.position.needsUpdate = shape.attributes.aRow.needsUpdate = true;
      const back = path[75], cell = ACROSS / SIDE, w = u.uWakeAt.value; w.x = Math.round(((x + back.x) / 2 - dx) / cell) * cell; w.y = Math.round(((z + back.z) / 2 - dz) / cell) * cell;
    },
    before(s) {
      if (s.eye_under > 0) return;
      renderer.getClearColor(kept); const a = renderer.getClearAlpha(); renderer.setClearColor(clear, 0);
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(alone, still);
      strip.material = tells; renderer.setRenderTarget(way); renderer.clear(); renderer.render(alone, still); strip.material = material; renderer.setClearColor(kept, a);
    },
  };
}
