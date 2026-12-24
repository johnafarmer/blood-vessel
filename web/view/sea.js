// The surface of the sea: a fan of rings before the eye, moved by Blood's tiles and long waves.
const SPOKES = 500, RINGS = 470, NEAR = .5, FAR = 13000;
/** The angle between two spokes when the eye looks ahead, and when it looks down so far that it sees all around. */
const FINE = Math.PI * 2 / 1240, ROUND = Math.PI * 2 / (SPOKES - 2);

export function create({ scene, kit, camera, uniforms, state, renderer }) {
  const { THREE } = kit, at = new Float32Array((SPOKES + 1) * (RINGS + 1) * 3), faces = new Uint32Array(SPOKES * RINGS * 6);
  let i = 0, f = 0;
  // Rings lie closest from a few meters to a few hundred, where a crest stands against what is behind it.
  const ease = THREE.MathUtils.smoothstep, dense = (t) => .42 + .58 * ease(t, .16, .24) * (1 - ease(t, .56, .72)), out = [];
  let all = 0; for (let k = 0; k < 4096; k++) all += dense(k / 4096);
  for (let k = 0, sum = 0; out.length <= RINGS && k <= 4096; k++) { while (out.length <= RINGS && sum >= all * out.length / RINGS - 1e-6) out.push(k / 4096); sum += dense(k / 4096); }
  while (out.length <= RINGS) out.push(1);
  for (let r = 0; r <= RINGS; r++) for (let a = 0; a <= SPOKES; a++) { at[i++] = a; at[i++] = out[r]; at[i++] = 1 / dense(out[r]) * all / 4096; }
  for (let r = 0; r < RINGS; r++) for (let a = 0; a < SPOKES; a++) { const p = r * (SPOKES + 1) + a, q = p + SPOKES + 1; faces.set([p, p + 1, q, q, p + 1, q + 1], f); f += 6; }
  const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)).setIndex(new THREE.BufferAttribute(faces, 1));
  uniforms.uRollers.value = state.rollers;
  // The skin of the blood, drawn once: fibres and lace.
  const weave = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  const bake = kit.screen('#include <sea_weave>'); kit.once(() => { kit.pass(bake, weave); bake.dispose(); }); uniforms.uWeave.value = weave.texture;
  // Her outline as a small picture. Between its numbers the card takes the middle.
  const { front, step, heights, half } = kit.HULL, wide = half[0].length, outline = new THREE.DataTexture(new Uint16Array(half.flat().map((x) => THREE.DataUtils.toHalfFloat(x))), wide, heights.length, THREE.RedFormat, THREE.HalfFloatType);
  Object.assign(outline, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 2, needsUpdate: true });
  const hull = { value: outline }, hullAt = { value: new THREE.Vector4(front - step / 2, heights[0] - .5, 1 / (wide * step), 1 / heights.length) };
  const spokes = { value: new THREE.Vector2() }, high = { value: 1 }, fan = { value: new THREE.Vector4(NEAR, FAR, RINGS, SPOKES) };
  const it = new THREE.Mesh(shape, kit.shader({
    side: THREE.DoubleSide, uniforms: { uFan: fan, uSpokes: spokes, uHigh: high, uHull: hull, uHullAt: hullAt },
    vertexShader: '#include <sea_vert>', fragmentShader: '#include <sea_frag>',
  }));
  it.frustumCulled = false; scene.add(kit.onSea(it));
  const look = new THREE.Vector3(), corner = new THREE.Vector3();
  return {
    update(s) {
      // How high the seas run, from trough to crest, the way a sailor would call it.
      let sum = (.05 * (1 - s.swell) + 0.85 * (s.swell + s.storm * .22)) ** 2; for (let k = 0; k < 20; k += 4) sum += s.rollers[k + 2] ** 2 / 2;
      high.value = 4 * Math.sqrt(sum);
      // From high up nothing is near, and the rings are better spent further out.
      fan.value.x = Math.max(NEAR, Math.min(Math.abs(s.eye_under) * .5, 40));
      look.set(0, 0, -1).applyQuaternion(camera.quaternion);
      // The fan covers what the eye can see and as much more as the waves carry its edges sideways, which is a lot right under the eye, or all around when it looks steeply down or up.
      const tall = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), ahead = Math.atan2(look.z, look.x); let wide = 0;
      for (let k = 0; k < 4; k++) {
        corner.set((k % 2 * 2 - 1) * tall * camera.aspect, (k < 2 ? -1 : 1) * tall, -1).applyQuaternion(camera.quaternion);
        const flat = Math.hypot(corner.x, corner.z), off = Math.atan2(corner.z, corner.x) - ahead, far = Math.abs(s.eye_under) * flat / Math.max(corner.y * Math.sign(s.eye_under), 1e-4);
        wide = Math.max(wide, Math.abs(off - Math.PI * 2 * Math.round(off / (Math.PI * 2))) + Math.atan2(high.value * .6, far));
      }
      const half = SPOKES * .5, by = [FINE, FINE * 1.5].find((step) => wide + .06 < step * half) ?? ROUND;
      spokes.value.y = by; spokes.value.x = (by === ROUND ? 0 : Math.round(ahead / by) - half) * by;
    },
  };
}
