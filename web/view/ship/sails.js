// The sails: what each looks like spread out, the skin they are made of, and the light that comes through them onto the ship.
import * as THREE from 'three';
import { drawn, grow } from './veins.js';
import { mix } from './shape.js';

const line = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
/** A sail between mast and clew: `tack` and `head` at the mast, `clew` a short edge far out. In meters from the mast and over the sea. */
export const wing = (tack, head, clew, hollow, full = .5) => (u, v) => {
  const low = line(tack, clew, u), high = line(head, [clew[0] - .12, clew[1] + .55], u), lift = Math.sin(Math.PI * Math.pow(u, .85)); low[1] += hollow * lift; high[1] += full * .8 * lift; high[0] += full * .55 * lift; return line(low, high, v);
};
/** A sail with four corners: mast, clew, peak, throat. */
export const lateen = (tack, throat, clew, peak, hollow) => (u, v) => { const a = line(tack, clew, u), b = line(throat, peak, u); a[1] += hollow * Math.sin(Math.PI * u); const p = line(a, b, v); p[0] -= Math.sin(Math.PI * v) * .9 * u * u; return p; };

/** A tear that opens at an edge: from a place, so far along a way, so wide at its mouth. */
export const tear = (x, y, dx, dy, long, wide) => `{ vec2 way = normalize(vec2(${dx.toFixed(3)}, ${dy.toFixed(3)})), q = p - vec2(${x.toFixed(3)}, ${y.toFixed(3)}); float t = dot(q, way) / ${long.toFixed(3)}, s = q.x * way.y - q.y * way.x + (noise(p * 3.1) - .5) * .30 + (noise(p * 13.) - .5) * .07; float gap = ${wide.toFixed(3)} * pow(clamp(1. - t, 0., 1.), .62) * smoothstep(-.6, .0, t); if (t > -.6 && t < 1.) whole = min(whole, smoothstep(gap - .03, gap + .03, abs(s))); }\n`;
/** An edge that has worn: `far` is GLSL for the meters to it. */
export const worn = (far, deep = .16) => `whole = min(whole, smoothstep(-.02, .02, (${far}) - ${deep.toFixed(3)} * pow(noise(p * 1.7), 2.) * 1.6 - ${(deep * .45).toFixed(3)} * noise(p * 11.) + .02));\n`;

export function sails({ ship, sun, kit, renderer, skins, picture }) {
  const stains = new THREE.Scene(), room = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false }); stains.matrixWorldAutoUpdate = false;
  skins.shared.uStain.value = room.texture; const white = new THREE.Color(1, 1, 1), was = new THREE.Color();
  const plane = (fine) => { const g = new THREE.PlaneGeometry(1, 1, fine, fine); g.setAttribute('aLook', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4).fill(1), 4)); return g; }, sheet = plane(56);
  /** Makes the picture of a sail. */
  const web = ({ flat, size, torn, cell, seed, ...rest }) => drawn({ kit, renderer, flat, size, torn, cell, veins: grow({ flat, roll: kit.random(seed), ...rest }) });
  /** Hangs up a cloth: `row` is its place in the picture of all cloths. */
  function hang(row, veins, { gone = { value: 0 }, torn = { value: 0 }, material = null, stain = true, wide = [10, 10] } = {}) {
    const uniforms = { uCloth: { value: picture }, uClothRow: { value: row }, uVeins: { value: veins }, uGone: gone, uTorn: torn, uWide: { value: new THREE.Vector2(...wide) }, uGlass: { value: skins.glass } };
    const vertexHead = '#include <ship_cloth>', vertex = 'clothAt(uv, transformed, objectNormal);', head = 'uniform sampler2D uVeins, uGlass; uniform vec2 uWide; uniform float uTorn;';
    const skin = material ? material({ uniforms, vertexHead, vertex, head }) : skins.finish(kit.solid({ color: '#efe2e4', side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { ...skins.shared, ...uniforms, uStain: { value: skins.plain } }, vertexHead: `${skins.VERTEX_HEAD}\n${vertexHead}`, vertex: `vLook = vec4(1.); vSt = uv; ${vertex}`, head: `${skins.HEAD}\n${head}`, surface: 'if (gone()) discard;\n#include <ship_sail>' }), 0);
    const it = new THREE.Mesh(sheet, skin); it.frustumCulled = false; ship.add(it);
    if (stain) {
      const cast = new THREE.Mesh(sheet, kit.shader({ uniforms: { ...uniforms }, side: THREE.DoubleSide, depthTest: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
        vertexShader: '#include <ship_cloth>\nvarying vec2 vSt; void main() { vec3 p, n; clothAt(uv, p, n); vSt = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.); }',
        fragmentShader: 'uniform sampler2D uVeins; uniform float uGone; varying vec2 vSt; void main() { vec4 w = texture2D(uVeins, vSt); vec3 c = mix(vec3(.80, .50, .44), vec3(.36, .12, .12), smoothstep(.3, .75, w.b)) * mix(vec3(1.), vec3(.30, .03, .05), max(w.r, w.g * .5)); gl_FragColor = vec4(mix(vec3(1.), c, smoothstep(.4, .6, w.a) * (1. - uGone)), 1.); }' }));
      cast.frustumCulled = false; cast.matrixAutoUpdate = false; cast.layers.enable(kit.SHADE); stains.add(cast); it.userData.cast = cast;
    }
    return it;
  }
  /** The light through all of them, seen from where it comes from. */
  function before() {
    for (const cast of stains.children) cast.matrixWorld.copy(ship.matrixWorld);
    sun.shadow.updateMatrices(sun); renderer.getClearColor(was); const alpha = renderer.getClearAlpha();
    renderer.setRenderTarget(room); renderer.setClearColor(white, 1); renderer.clear(); renderer.render(stains, sun.shadow.camera); renderer.setClearColor(was, alpha);
  }
  return { web, hang, before };
}
