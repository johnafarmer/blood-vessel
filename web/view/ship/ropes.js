// Everything that runs straight or sags between two places: rigging, and the spars, which are the same thing in bone. One mesh draws all of a kind.
import * as THREE from 'three';

const VERTEX = `
  vec3 a_ = aFrom.xyz, b_ = aTo.xyz, way_ = b_ - a_; float l_ = length(way_), t_ = position.x, turn_ = position.y * 6.2831853; way_ = l_ > .0001 ? way_ / l_ : vec3(0., 1., 0.);
  vec3 hang_ = vec3(0., -4. * t_ * (1. - t_) * aSag.x, 0.), along_ = normalize(way_ * max(l_, .001) + vec3(0., -4. * (1. - 2. * t_) * aSag.x, 0.));
  vec3 side_ = normalize(cross(along_, abs(along_.y) > .95 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), top_ = cross(side_, along_), out_ = side_ * cos(turn_) + top_ * sin(turn_);
  float thick_ = mix(aFrom.w, aTo.w, t_); PROFILE
  transformed = a_ + way_ * l_ * t_ + hang_ + out_ * thick_; objectNormal = out_; vSt = vec2(t_ * l_ / TILE + aSag.y, position.y * WRAPS); vLook = vec4(1., .5, .5, 0.);`;

export function ropes({ ship, kit, material, most, steps = 10, around = 5, tile = '.30', wraps = '1.', bony = false, uniforms = {}, own = '' }) {
  const g = new THREE.InstancedBufferGeometry(), at = [], index = [];
  for (let i = 0; i <= steps; i++) for (let j = 0; j <= around; j++) at.push(bony ? .5 - .5 * Math.cos(i / steps * Math.PI) : i / steps, j / around, 0);
  for (let i = 0; i < steps; i++) for (let j = 0; j < around; j++) { const a = i * (around + 1) + j, b = a + around + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const flat = new Float32Array(at.length); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)); g.setAttribute('normal', new THREE.BufferAttribute(flat.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(at.length / 3 * 2), 2)); g.setAttribute('aLook', new THREE.BufferAttribute(new Float32Array(at.length / 3 * 4).fill(1), 4)); g.setIndex(index);
  const row = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }, from = row('aFrom', 4), to = row('aTo', 4), sag = row('aSag', 2);
  const profile = bony ? 'thick_ *= .78 + .42 * pow(abs(t_ * 2. - 1.), 3.) - .55 * smoothstep(.93, 1., abs(t_ * 2. - 1.));' : '';
  const it = kit.casts(new THREE.Mesh(g, material({ uniforms, own, vertexHead: 'attribute vec4 aFrom, aTo; attribute vec2 aSag;', vertex: VERTEX.replace('PROFILE', profile).replace('TILE', tile).replace('WRAPS', wraps) }))); it.frustumCulled = false; ship.add(it);
  let n = 0;
  return {
    mesh: it, begin() { n = 0; },
    add(a, b, thick, hang = 0, thin = thick) { if (n >= most) throw new Error('More ropes than there is room for.'); if (thick <= 0) return; from.array.set([a[0], a[1], a[2], thick], n * 4); to.array.set([b[0], b[1], b[2], thin], n * 4); sag.array[n * 2] = hang; sag.array[n * 2 + 1] = n * .37 % 1; n++; },
    end() { g.instanceCount = n; it.visible = n > 0; from.needsUpdate = to.needsUpdate = sag.needsUpdate = true; },
  };
}
