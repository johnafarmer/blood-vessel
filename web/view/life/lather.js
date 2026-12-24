// The beads that peel off the hull while she swims below: from the bow, along the keel and off the feet of the ribs, into a long cloud astern.
// Each bead begins where the ship was at that moment, and stays in the sea while she goes on. So the card gets a short memory of where she has been, and works out the rest.
const MANY = 24000, ROWS = 160, EVERY = .085, RIBS = [-13.5, -8.4, -3.2, 2, 7.2, 12.4];

export function create({ scene, kit }) {
  const { THREE } = kit, dice = kit.random(5150), from = new Float32Array(MANY * 4), rest = new Float32Array(MANY * 4), been = new Float32Array(ROWS * 2 * 4);
  for (let i = 0; i < MANY; i++) {
    const where = dice(), side = dice() < .5 ? -1 : 1; let x, y, z;
    if (where < .46) { z = -19.5 + 9 * dice() * dice(); y = -2.7 + 2.6 * dice(); x = side * (.25 + .24 * (z + 20) * (.45 + .2 * (y + 3))); }
    else if (where < .74) { z = -12 + 27 * dice(); y = -3.6 + 1.7 * (dice() + dice()) * .5; x = side * (.2 + .9 * dice()); }
    else { z = RIBS[Math.floor(dice() * 6)] + .8 * dice(); y = -2.4 + 1.2 * dice(); x = side * (4.6 + 2.2 * dice()); }
    from.set([x, y, z, side], i * 4); rest.set([dice(), dice(), dice(), dice()], i * 4);
  }
  const memory = new THREE.DataTexture(been, 2, ROWS, THREE.RGBAFormat, THREE.FloatType), head = { value: new THREE.Vector4() }, way = { value: new THREE.Vector4() };
  const it = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(MANY * 3), 3)).setAttribute('aFrom', new THREE.BufferAttribute(from, 4)).setAttribute('aRest', new THREE.BufferAttribute(rest, 4)), kit.shader({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uBeen: { value: memory }, uHead: head, uWay: way }, vertexShader: '#include <life_lather_vert>', fragmentShader: '#include <life_lather>',
  }));
  it.frustumCulled = false; it.renderOrder = 5; it.visible = false; scene.add(kit.onClear(it));
  let row = 0, last = -1; const put = (r, s) => { been.set(s.ship_pos, r * 8); been.set(s.ship_quat, r * 8 + 4); };
  return {
    update(s) {
      const jump = Math.hypot(been[row * 8] - s.ship_pos[0], been[row * 8 + 2] - s.ship_pos[2]) > 12 || s.time < last || s.time - last > 1;
      if (jump) { for (let r = 0; r < ROWS; r++) put(r, s); last = s.time; } else if (s.time - last >= EVERY) { row = (row + 1) % ROWS; last = s.time; }
      put(row, s); memory.needsUpdate = true; head.value.set(row, s.time - last, EVERY, ROWS);
      // It needs way on her, and the sea around her.
      const on = THREE.MathUtils.smoothstep(s.speed, 1.5, 7) * THREE.MathUtils.smoothstep(s.depth, 3, 9); way.value.set(on, s.speed, 0, 0); it.visible = on > .01 && s.eye_under > 0;
    },
  };
}
