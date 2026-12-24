// What drifts in the blood near the eye: flakes and threads, dark until a shaft of light finds them. They keep their places in the world, so they pass the eye as it
// moves, and come in again on the far side of a box around it. Hung in by spray.js.
const MANY = 5200, BOX = 46;

export function specks({ scene, kit, state }) {
  const { THREE } = kit, dice = kit.random(state.seed + 9), at = new Float32Array(MANY * 4); for (let i = 0; i < at.length; i++) at[i] = dice();
  const shape = new THREE.InstancedBufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)).setIndex([0, 1, 2, 2, 1, 3]).setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  shape.instanceCount = MANY;
  const it = new THREE.Mesh(shape, kit.shader({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uBox: { value: BOX } }, vertexShader: '#define VERTEX\n#include <sea_specks>', fragmentShader: '#include <sea_specks>' }));
  it.frustumCulled = false; it.visible = false; scene.add(kit.onClear(it));
  return { update(s) { it.visible = s.eye_under > 0; } };
}
