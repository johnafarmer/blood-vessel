// Relief for the ring of the wheel. Leaves and scrolls are drawn as rounded strokes into a picture of heights, the higher over the lower, and from it comes a picture of how the bronze leans,
// where it is worn bright and where it lies deep. One tile is the arc from one handle to the next, with the handle in the middle, and the two halves mirror each other.
import * as THREE from 'three';
import { path } from './shape.js';

/** The tile in meters: along the ring, and from its inner edge to its outer. */
export const ARC = .362, BAND = .158;
const TURN = Math.PI * 2;

/** A row of places that rolls up: it comes from the places before and winds around a middle. */
const roll = (before, [x, y], r, start, turns) => [...before, ...Array.from({ length: 13 }, (_, i) => { const t = i / 12, a = start + turns * TURN * t, k = r * Math.pow(1 - t, .8) + .0016; return [x + Math.cos(a) * k, y + Math.sin(a) * k]; })];

/** Places, half its width in the middle, its height, and how deep the groove along it is. Half a tile, from the handle outward. */
const STROKES = [
  // The spray under the handle.
  { at: [[0, .148], [0, .10], [0, .022]], wide: .0085, high: 1, groove: .5 }, { at: [[.004, .150], [.015, .108], [.017, .060], [.008, .030]], wide: .0072, high: .92, groove: .5 },
  { at: [[.008, .152], [.029, .122], [.036, .080], [.027, .050]], wide: .0070, high: .86, groove: .5 }, { at: [[.012, .154], [.042, .138], [.055, .108], [.049, .082]], wide: .0062, high: .8, groove: .5 }, { at: [[0, .040], [.010, .024], [.024, .016], [.040, .018]], wide: .0055, high: .7, groove: .4 },
  // The long vine: out of the spray, down, and up into a great scroll in the middle between two handles.
  { at: roll([[.016, .036], [.044, .024], [.074, .030], [.104, .054], [.122, .092]], [.150, .092], .030, 2.9, -1.35), wide: .0068, high: 1, groove: .25 },
  // A smaller one that rolls the other way, against the rim.
  { at: roll([[.052, .030], [.060, .058], [.066, .092], [.082, .122]], [.098, .116], .0175, 2.6, -1.2), wide: .0050, high: .86, groove: .2 },
  { at: roll([[.096, .046], [.112, .030], [.132, .024]], [.140, .038], .0140, -1.2, 1.15), wide: .0044, high: .8, groove: .2 },
  // Leaves along the vine, each with a rib and a tip that turns over.
  { at: [[.052, .026], [.070, .012], [.094, .010], [.114, .018]], wide: .0070, high: .8, groove: .55 }, { at: [[.078, .036], [.090, .058], [.088, .082], [.074, .096]], wide: .0076, high: .84, groove: .55 }, { at: [[.108, .062], [.106, .084], [.114, .104], [.128, .134]], wide: .0070, high: .84, groove: .55 },
  { at: [[.120, .084], [.128, .118], [.148, .136], [.172, .134]], wide: .0074, high: .8, groove: .55 }, { at: [[.126, .070], [.140, .058], [.160, .054], [.176, .064]], wide: .0064, high: .72, groove: .5 }, { at: [[.148, .024], [.160, .014], [.172, .016], [.181, .028]], wide: .0058, high: .7, groove: .5 },
  { at: [[.060, .100], [.052, .124], [.064, .146], [.086, .148]], wide: .0056, high: .66, groove: .45 }, { at: [[.104, .134], [.116, .148], [.136, .150]], wide: .0046, high: .6, groove: .4 },
];

export function carved({ kit, renderer }) {
  const place = [], across = [], index = [], stroke = ({ at, wide, high, groove }, side) => {
    const line = path(at.map(([x, y]) => [x, y, 0])), n = Math.max(14, at.length * 4), first = place.length / 3;
    for (let i = 0; i <= n; i++) {
      const t = i / n, p = line(t), a = line(Math.max(t - .01, 0)), b = line(Math.min(t + .01, 1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wide * (.16 + .84 * Math.pow(Math.sin(Math.PI * Math.min(t * .82 + .16, 1)), .75)), nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w;
      for (const s of [-1, 1]) { place.push(.5 + side * (p[0] + nx * s) / ARC, (p[1] + ny * s) / BAND, 0); across.push(s, high, groove, w); }
      if (i) { const k = first + i * 2; index.push(k - 2, k - 1, k, k, k - 1, k + 1); }
    }
  };
  for (const s of STROKES) for (const side of [-1, 1]) stroke(s, side);
  const room = (type) => new THREE.WebGLRenderTarget(1024, 512, { type, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, anisotropy: 8 }), heights = room(THREE.HalfFloatType), done = room(THREE.UnsignedByteType);
  const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(place), 3)).setAttribute('aAcross', new THREE.BufferAttribute(new Float32Array(across), 4)).setIndex(index), scene = new THREE.Scene(), eye = new THREE.Camera();
  const it = new THREE.Mesh(shape, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'attribute vec4 aAcross; varying vec4 vAcross; void main() { vAcross = aAcross; gl_Position = vec4(position.xy * 2. - 1., 0., 1.); }',
    fragmentShader: 'varying vec4 vAcross; void main() { float d = abs(vAcross.x); gl_FragColor = vec4(vAcross.y * sqrt(max(1. - d * d, 0.)) * (1. - vAcross.z * exp(-d * d * 26.)) * min(vAcross.w / .0045, 1.), 0., 0., 1.); }' })); it.frustumCulled = false; scene.add(it); scene.matrixWorldAutoUpdate = false;
  const lean = kit.screen(`#include <noise>\nuniform sampler2D uHigh; varying vec2 vAt; float h(vec2 p) { return textureLod(uHigh, p, 0.).r; }
    void main() { vec2 e = vec2(1. / 1024., 1. / 512.); float here = h(vAt), wide = textureLod(uHigh, vAt, 5.).r, near = textureLod(uHigh, vAt, 3.).r; vec2 d = vec2(h(vAt + vec2(e.x, 0.)) - h(vAt - vec2(e.x, 0.)), h(vAt + vec2(0., e.y)) - h(vAt - vec2(0., e.y))) * 5.5;
      gl_FragColor = vec4(clamp(d * .5 + .5, 0., 1.), smoothstep(.62, 1., here) * smoothstep(-.05, .35, here - near) , clamp(.30 + here * .75 - wide * .42, 0., 1.)); }`, { uniforms: { uHigh: { value: heights.texture } } });
  kit.once(() => { renderer.setRenderTarget(heights); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(scene, eye); kit.pass(lean, done); renderer.setRenderTarget(null); });
  return done.texture;
}
