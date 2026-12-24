// What is alive in the rock: threads of cold light that branch like roots. Before dawn they can be found under the hooks. Risen, they stand near the sea on both sides.
import { along, wallAt } from './wall.js';

export function create({ scene, kit, coast }) {
  const { THREE } = kit, dice = kit.random(97), rows = { at: [], to: [], kind: [], side: [], faces: [] };
  function piece(a, b, side, wide, glow, late) {
    const from = rows.at.length / 3;
    for (const [end, edge] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { rows.at.push(...a); rows.to.push(...b); rows.kind.push(end, edge * wide, glow, late); rows.side.push(...side); }
    rows.faces.push(from, from + 1, from + 2, from + 2, from + 1, from + 3);
  }
  function tree(s, d, way, wide, left, size, late = 0) {
    let here = wallAt(s, d, 64), turn = 0;
    for (let k = 0; k < 6; k++) {
      const long = size * (5 + dice() * 8), bend = (dice() - .5) * 1.05, PARTS = 4; turn = dice() * 6;
      // Every stretch is a crooked line of its own, thin where it begins.
      for (let j = 0; j < PARTS; j++) {
        way = way * .975 + bend / PARTS; const e = long / PARTS, off = Math.sin(turn + j * 2.4) * .22; s += Math.sin(way + off) * e; d -= Math.cos(way + off) * e; late += e;
        const next = wallAt(s, d, 64 + 5 * Math.sin(late * .2)), fresh = Math.min(late / (size * 14), 1); piece(here.at, next.at, here.side, wide * (.35 + .65 * fresh), (.5 + .5 * Math.min(left / 3, 1)) * fresh, late); here = next; wide *= .982;
      }
      if (left > 0 && k > 0 && dice() < .5) tree(s, d, way + (dice() < .5 ? -1 : 1) * (.45 + dice() * .5), wide * .62, left - 1, size * .8, late);
    }
  }
  // Point of the lip, how deep it begins, which way it grows, how thick, how large.
  for (const [i, d, way, wide, size] of [[2.7, 205, .1, 1.5, 1.5], [3.4, 215, -.2, 1.7, 1.8], [4.05, 195, .3, 1.3, 1.5], [5.1, 232, -.1, 1.1, 1.2], [20.4, 262, -.2, 1.2, 1.2], [19.75, 268, .2, 1.1, 1.1], [21.2, 256, 0, 1.2, 1.3], [18.9, 270, .1, 1.0, 1.0],
    [5.8, 120, .3, .8, .9], [6.5, 135, -.2, .9, 1], [7.1, 110, .2, .8, .9], [7.9, 140, 0, .8, 1], [16.6, 120, -.2, .7, .8], [17.4, 140, .2, .7, .9]]) tree(along(i), d, way, wide, 3, size);
  const g = new THREE.BufferGeometry().setIndex(rows.faces); for (const [n, size] of [['at', 3], ['to', 3], ['kind', 4], ['side', 3]]) g.setAttribute(n === 'at' ? 'position' : n, new THREE.Float32BufferAttribute(rows[n], size));
  const it = new THREE.Mesh(g, kit.shader({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...coast.bones, ...coast.told },
    vertexShader: `#define SOFT\n#include <shared>\n#include <rock_bones>\nattribute vec3 to, side; attribute vec4 kind; varying vec3 vWorld; varying vec4 vKind; varying float vPart;
      void main() {
        vec3 a = risen(position, side), b = risen(to, side); vWorld = mix(a, b, kind.x);
        vec4 p = viewMatrix * vec4(a, 1.), q = viewMatrix * vec4(b, 1.), m = mix(p, q, kind.x);
        // Never thinner than the picture can hold. What is thinner than that gets dimmer instead.
        float point = -m.z * uScreen.w * 2. / projectionMatrix[1][1], half_ = abs(kind.y) * 1.7, real = max(half_, point * 1.6);
        vec2 way = normalize(q.xy - p.xy + 1e-4); m.xy += vec2(-way.y, way.x) * sign(kind.y) * real + way * (kind.x * 2. - 1.) * real * .2;
        vKind = kind; vKind.y = sign(kind.y); vPart = clamp(half_ / real, .22, 1.); gl_Position = projectionMatrix * m;
      }`,
    fragmentShader: `#include <air>\nvarying vec3 vWorld; varying vec4 vKind; varying float vPart; uniform float uChange, uRise, uClose;
      void main() {
        float e = abs(vKind.y), core = exp(-e * e * 26.), halo = exp(-e * e * 5.) * (1. - e);
        // Once in a slow while a pulse runs out along them. Risen, they flicker and never go dark.
        float beat = pow(.5 + .5 * sin(uTime * .55 - vKind.w * .035), 10.), risen_ = uRise * (.62 + .38 * sin(uTime * 2.3 + vKind.w * .07) * sin(uTime * .9)) * (1. - uClose * .7);
        float glow = risen_ * (1.5 + 1.3 * beat) + (1. - uRise) * uChange * (.10 + 1.1 * beat);
        gl_FragColor = vec4(airGlow((vec3(.62, .60, 1.) * core * 1.15 + vec3(.30, .24, .95) * halo * .8) * glow * vKind.z * vPart * mix(1., smoothstep(230., 140., vWorld.y), uRise), vWorld), 1.);
      }`,
  }));
  it.frustumCulled = false; it.renderOrder = 7; scene.add(kit.onClear(it));
  return { update(s) { it.visible = s.rise > .05 || (s.change > .02 && s.eye_under > -4 && s.eye_pos[2] < -2000); } };
}
