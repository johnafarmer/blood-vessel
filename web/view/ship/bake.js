// How open every place of the ship lies to the sky, worked out once on the card: she is looked at from many sides, and each corner of her shape counts from how many it is seen.
import * as THREE from 'three';

const WIDE = 1024, SIDES = 56, REACH = 34, SHARP = 1024;

/** `seen` are meshes that lie still on the ship and get their `aLook.x` darkened, `others` only stand in the light. */
export function shadeIn({ renderer, seen, others }) {
  const many = seen.reduce((n, it) => n + it.geometry.attributes.position.count, 0), high = Math.ceil(many / WIDE), places = new Float32Array(WIDE * high * 4), ways = new Float32Array(WIDE * high * 4); let at = 0;
  for (const { geometry: g } of seen) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++, at++) { places.set([p.getX(i), p.getY(i), p.getZ(i), 1], at * 4); ways.set([n.getX(i), n.getY(i), n.getZ(i), 0], at * 4); } }
  const picture = (data) => { const t = new THREE.DataTexture(data, WIDE, high, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; }, uPlaces = picture(places), uWays = picture(ways);
  const room = new THREE.WebGLRenderTarget(SHARP, SHARP, { depthTexture: new THREE.DepthTexture(SHARP, SHARP, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), sum = new THREE.WebGLRenderTarget(WIDE, high, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const stage = new THREE.Scene(), plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); for (const it of [...seen, ...others]) { const m = new THREE.Mesh(it.geometry, plain); m.frustumCulled = false; stage.add(m); }
  const eye = new THREE.OrthographicCamera(-REACH, REACH, REACH, -REACH, 1, 2 * REACH + 20), uView = { value: new THREE.Matrix4() }, uWay = { value: new THREE.Vector3() }, uHeavy = { value: 1 };
  const count = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new THREE.ShaderMaterial({
    uniforms: { uPlaces: { value: uPlaces }, uWays: { value: uWays }, uDepth: { value: room.depthTexture }, uView, uWay, uHeavy }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D uPlaces, uWays, uDepth; uniform mat4 uView; uniform vec3 uWay; uniform float uHeavy; void main() { ivec2 q = ivec2(gl_FragCoord.xy); vec4 p = texelFetch(uPlaces, q, 0); vec3 n = texelFetch(uWays, q, 0).xyz; float w = max(dot(n, uWay) + .12, 0.) * uHeavy;
      vec4 s = uView * vec4(p.xyz + n * .07 + uWay * .05, 1.); s.xyz = s.xyz * .5 + .5; float open = s.z - .0006 < texture2D(uDepth, s.xy).x ? 1. : 0.; gl_FragColor = vec4(w * open, w, 0., 1.); }` })), alone = new THREE.Scene(), still = new THREE.Camera();
  count.frustumCulled = false; alone.add(count); const middle = new THREE.Vector3(0, 4, -4);
  renderer.setRenderTarget(sum); renderer.setClearColor(0, 0); renderer.clear();
  for (let i = 0; i < SIDES; i++) {
    // Evenly around, more of them from above.
    const y = 1 - (i + .5) / SIDES * 1.62, r = Math.sqrt(1 - y * y), a = i * 2.39996; uWay.value.set(Math.cos(a) * r, y, Math.sin(a) * r); uHeavy.value = y < 0 ? .35 : 1;
    eye.position.copy(middle).addScaledVector(uWay.value, REACH + 10); eye.up.set(0, Math.abs(y) > .9 ? 0 : 1, Math.abs(y) > .9 ? 1 : 0); eye.lookAt(middle); eye.updateMatrixWorld(); uView.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    renderer.setRenderTarget(room); renderer.clear(); renderer.render(stage, eye); renderer.setRenderTarget(sum); renderer.render(alone, still);
  }
  // Bytes can be read back on every card.
  const share = new THREE.WebGLRenderTarget(WIDE, high, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), pen = new THREE.ShaderMaterial({ uniforms: { uSum: { value: sum.texture } }, depthTest: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D uSum; void main() { vec4 s = texelFetch(uSum, ivec2(gl_FragCoord.xy), 0); gl_FragColor = vec4(s.y > .001 ? s.x / s.y : 1., 0., 0., 1.); }' }), first = count.material;
  count.material = pen; renderer.setRenderTarget(share); renderer.render(alone, still); const back = new Uint8Array(WIDE * high * 4); renderer.readRenderTargetPixels(share, 0, 0, WIDE, high, back); renderer.setRenderTarget(null); at = 0;
  for (const { geometry: g } of seen) { const look = g.attributes.aLook, n = look.count; for (let i = 0; i < n; i++, at++) { const open = back[at * 4] / 255; look.setX(i, Math.min(look.getX(i), 1) * (.10 + .90 * Math.min(Math.pow(open * 1.18, .9), 1))); } look.needsUpdate = true; }
  for (const it of [uPlaces, uWays, room, sum, share, plain, first, pen, count.geometry]) it.dispose();
}
