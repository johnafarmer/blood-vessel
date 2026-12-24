// The network in the sails and the membrane. A few trunks leave the spar and sweep over the cloth. From them it grows as real ones do: food lies scattered, every bit of it
// draws the nearest vein a little further, and is gone once reached. First few far bits make the great branches, then many near ones the fine. A vein is as thick as what it
// feeds, so each one thins all the way to its end, and ends that come near a neighbor join it. The last hairlines between them are the edges of cells. All of it is drawn into a picture.
import * as THREE from 'three';
import { path } from './shape.js';

/** How u and v turn into meters at a place, the other way around. */
function back(flat, u, v) {
  const e = .004, u1 = Math.min(u + e, 1), u0 = Math.max(u - e, 0), v1 = Math.min(v + e, 1), v0 = Math.max(v - e, 0), a = flat(u1, v), b = flat(u0, v), c = flat(u, v1), d = flat(u, v0), du = u1 - u0, dv = v1 - v0;
  const xu = (a[0] - b[0]) / du, yu = (a[1] - b[1]) / du, xv = (c[0] - d[0]) / dv, yv = (c[1] - d[1]) / dv, k = xu * yv - xv * yu, s = Math.abs(k) < .02 ? .02 * Math.sign(k || 1) : k;
  return [yv / s, -xv / s, -yu / s, xu / s, Math.abs(k)];
}

/**
 * `flat(u, v)` is the cloth spread out, in meters. `trunks` are rows of places in u and v that a trunk goes through. `food` is a row of [how near it is gone, how long a step is], coarse to fine.
 * `hair` and `most` are half the width of the thinnest and the thickest, in meters.
 */
export function grow({ flat, trunks, food, roll, hair = .004, most = .10, lean = .8 }) {
  const x = [], y = [], u = [], v = [], from = [], put = (a, b, p) => { const q = flat(a, b); u.push(a); v.push(b); x.push(q[0]); y.push(q[1]); from.push(p); return x.length - 1; };
  let area = 0, dense = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const k = back(flat, (i + .5) / 12, (j + .5) / 12)[4]; area += k / 144; dense = Math.max(dense, k); }
  for (const row of trunks) {
    const line = path(row.map(([a, b]) => [...flat(a, b), 0])), uv = path(row.map(([a, b]) => [a, b, 0])); let far = 0, p = line(0); for (let i = 1; i <= 20; i++) { const q = line(i / 20); far += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
    const n = Math.max(3, Math.round(far / .22)); let last = -1; for (let i = 0; i <= n; i++) { const q = uv(i / n), w = Math.sin(i * .9 + row.length * 3 + far) * .012; last = put(Math.min(Math.max(q[0], 0), 1), Math.min(Math.max(q[1] + w * Math.min(i / 4, 1), 0), 1), last); }
  }
  let reach = 6;
  for (const [gone, step] of food) {
    const many = Math.round(area / (gone * gone) * 1.15), bx = new Float32Array(many), by = new Float32Array(many), near = new Int32Array(many).fill(-1), dist = new Float32Array(many).fill(1e9), cells = new Map(), key = (a, b) => Math.floor(a / reach) * 4096 + Math.floor(b / reach);
    for (let i = 0; i < many; i++) { let a = roll(), b = roll(); for (let k = 0; k < 6 && roll() * dense > back(flat, a, b)[4]; k++) { a = roll(); b = roll(); } const q = flat(a, b); bx[i] = q[0]; by[i] = q[1]; const c = key(q[0], q[1]); let row = cells.get(c); if (!row) cells.set(c, row = []); row.push(i); }
    let alive = Array.from({ length: many }, (_, i) => i), seen = 0;
    const pullX = [], pullY = [], g2 = gone * gone;
    for (let round = 0; round < 90 && alive.length; round++) {
      const n = x.length;
      for (let k = seen; k < n; k++) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const row = cells.get(key(x[k] + i * reach, y[k] + j * reach)); if (!row) continue;
        for (let m = 0; m < row.length; m++) { const b = row[m], dx = bx[b] - x[k], dy = by[b] - y[k], d = dx * dx + dy * dy; if (d < dist[b]) { dist[b] = d; near[b] = k; } }
      }
      seen = n; const touched = [], left = [];
      for (const b of alive) {
        const k = near[b]; if (dist[b] < g2 || k < 0) continue; left.push(b);
        const d = Math.sqrt(dist[b]); if (pullX[k] === undefined) { pullX[k] = 0; pullY[k] = 0; touched.push(k); } pullX[k] += (bx[b] - x[k]) / d; pullY[k] += (by[b] - y[k]) / d;
      }
      alive = left; if (!touched.length) break;
      for (const k of touched) {
        const px = pullX[k], py = pullY[k], o = from[k], ox = o < 0 ? 0 : x[k] - x[o], oy = o < 0 ? 0 : y[k] - y[o], ol = Math.hypot(ox, oy) || 1, l = Math.hypot(px, py) || 1; pullX[k] = pullY[k] = undefined;
        // It keeps much of the way it came, so branches leave in a bend and not at a corner.
        let wx = px / l + ox / ol * lean + (roll() - .5) * .7, wy = py / l + oy / ol * lean + (roll() - .5) * .7; const wl = step / (Math.hypot(wx, wy) || 1); wx *= wl; wy *= wl;
        const m = back(flat, u[k], v[k]), a = Math.min(Math.max(u[k] + m[0] * wx + m[1] * wy, 0), 1), b = Math.min(Math.max(v[k] + m[2] * wx + m[3] * wy, 0), 1), at = put(a, b, k); if (Math.hypot(x[at] - x[k], y[at] - y[k]) < step * .2) { for (const row of [x, y, u, v, from]) row.pop(); }
      }
      if (x.length === n) break;
    }
    reach = gone * 2.2;
  }
  const n = x.length, feeds = new Float32Array(n), kid = new Int32Array(n).fill(-1);
  for (let i = n - 1; i >= 0; i--) { feeds[i] += 1; const p = from[i]; if (p >= 0) { feeds[p] += feeds[i]; if (kid[p] < 0 || feeds[kid[p]] < feeds[i]) kid[p] = i; } }
  for (let round = 0; round < 4; round++) for (let i = 0; i < n; i++) { const p = from[i], c = kid[i]; if (p < 0 || c < 0) continue; x[i] = x[i] * .5 + (x[p] + x[c]) * .25; y[i] = y[i] * .5 + (y[p] + y[c]) * .25; u[i] = u[i] * .5 + (u[p] + u[c]) * .25; v[i] = v[i] * .5 + (v[p] + v[c]) * .25; }
  let top = 1; for (let i = 0; i < n; i++) top = Math.max(top, feeds[i]);
  const wide = feeds.map((f) => hair + (most - hair) * Math.pow(f / top, .60)), lines = [];
  for (let i = 0; i < n; i++) if (from[i] >= 0) lines.push([from[i], i]);
  // Ends reach over to the neighbor they came near to.
  const join = food.at(-1)[0] * 1.9, spots = new Map(), key = (a, b) => Math.floor(a / join) * 4096 + Math.floor(b / join); for (let i = 0; i < n; i++) { const c = key(x[i], y[i]); let row = spots.get(c); if (!row) spots.set(c, row = []); row.push(i); }
  for (let i = 0; i < n; i++) {
    if (kid[i] >= 0 || from[i] < 0) continue; const p = from[i], dx = x[i] - x[p], dy = y[i] - y[p], dl = Math.hypot(dx, dy) || 1; let best = -1, far = join;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const k of spots.get(key(x[i] + a * join, y[i] + b * join)) ?? []) { const ex = x[k] - x[i], ey = y[k] - y[i], d = Math.hypot(ex, ey); if (d < far && d > .02 && (ex * dx + ey * dy) / (d * dl) > .35) { far = d; best = k; } }
    if (best >= 0) lines.push([i, best]);
  }
  return { x, y, u, v, wide, lines, most };
}

const VERTEX = 'attribute vec4 aAcross; varying vec4 vAcross; varying vec2 vAt; void main() { vAcross = aAcross; vAt = position.xy; gl_Position = vec4(position.xy * 2. - 1., 0., 1.); }';

/**
 * Draws a cloth with its veins. r is the vein, g the red that bleeds from it into the tissue, b how thick the cell is, a whether there is cloth at all: `torn` is GLSL that may lower `whole`, from `p` in
 * meters and `at` in u and v. `cell` is how wide the finest cells are, in meters, 0 for none.
 */
export function drawn({ kit, renderer, flat, veins, size = 1024, torn = '', cell = .3 }) {
  const room = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }), scene = new THREE.Scene(), eye = new THREE.Camera();
  const base = new THREE.PlaneGeometry(1, 1, 32, 32), at = base.attributes.position, meters = new Float32Array(at.count * 4);
  for (let i = 0; i < at.count; i++) { const u = at.getX(i) + .5, v = at.getY(i) + .5; at.setXYZ(i, u, v, 0); meters.set(flat(u, v), i * 4); }
  base.setAttribute('aAcross', new THREE.BufferAttribute(meters, 4));
  const ground = new THREE.Mesh(base, new THREE.ShaderMaterial({ depthTest: false, blending: THREE.NoBlending, vertexShader: VERTEX, fragmentShader: `#include <noise>\nvarying vec4 vAcross; varying vec2 vAt;
  /** How far the edge between two cells is, and the chance of the cell. */
  vec2 cells(vec2 p) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = g + hash2(i + g + 3.1) * .8 + .1 - f; float d = dot(o, o); if (d < a) { b = a; a = d; id = hash(i + g + 9.7); } else b = min(b, d); } return vec2(sqrt(b) - sqrt(a), id); }
  void main() {
    vec2 p = vAcross.xy, at = vAt; float whole = 1., a = fbm(p * .55 + 3.), b = fbm(p * vec2(1.7, 1.1) + a * 3.), hair = 0., tone = 0.;
    ${cell > 0 ? `float e = max(length(fwidth(p)), .001); vec2 q = p + (vec2(noise(p * 2.3), noise(p * 2.3 + 40.)) - .5) * .42 + (vec2(noise(p * 9.), noise(p * 9. + 40.)) - .5) * .07;
    vec2 one = cells(q / ${cell.toFixed(3)}), two = cells(q / ${(cell * .42).toFixed(3)} + 7.); float s = ${cell.toFixed(3)};
    hair = max((1. - smoothstep(.0, .008 / s + e / s, one.x)) * .42, (1. - smoothstep(.0, .010 / s + e / s * 2., two.x)) * .20); tone = (one.y - .5) * .20 + (two.y - .5) * .15;` : ''}
    ${torn}
    gl_FragColor = vec4(hair, hair * .5, clamp(a * .55 + b * .55 + tone, 0., 1.), clamp(whole, 0., 1.)); }` }));
  const { x, y, u, v, wide, lines, most } = veins, n = lines.length, place = new Float32Array(n * 12), across = new Float32Array(n * 16), index = new Uint32Array(n * 6), bleed = (w) => w * 2.2 + Math.min(.03 + w * 3.2, .30);
  lines.forEach(([a, b], i) => {
    const w0 = wide[a], w1 = Math.min(wide[b], wide[a]), l = Math.hypot(x[b] - x[a], y[b] - y[a]) || 1e-4, dx = (x[b] - x[a]) / l, dy = (y[b] - y[a]) / l;
    for (let k = 0; k < 4; k++) {
      const end = k > 1, side = k % 2 ? 1 : -1, w = end ? w1 : w0, r = bleed(w), q = end ? b : a, m = back(flat, u[q], v[q]), ox = -dy * side * r + dx * (end ? w : -w) * .6, oy = dx * side * r + dy * (end ? w : -w) * .6;
      place[(i * 4 + k) * 3] = u[q] + m[0] * ox + m[1] * oy; place[(i * 4 + k) * 3 + 1] = v[q] + m[2] * ox + m[3] * oy; across[(i * 4 + k) * 4] = side * r; across[(i * 4 + k) * 4 + 1] = w; across[(i * 4 + k) * 4 + 2] = w / most;
    }
    index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
  });
  const net = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(place, 3)).setAttribute('aAcross', new THREE.BufferAttribute(across, 4)).setIndex(new THREE.BufferAttribute(index, 1));
  const lined = new THREE.Mesh(net, new THREE.ShaderMaterial({ depthTest: false, side: THREE.DoubleSide, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: VERTEX,
    fragmentShader: `varying vec4 vAcross; varying vec2 vAt; void main() { float d = abs(vAcross.x), w = vAcross.y, soft = fwidth(vAcross.x) * .8 + w * .42, big = pow(clamp(vAcross.z, 0., 1.), .55); float core = 1. - smoothstep(max(w - soft, 0.), w + soft, d);
      gl_FragColor = vec4(core * mix(.40, 1., big), exp(-d / (w * 1.5 + .022)) * mix(.22, 1., big), 0., 0.); }` }));
  ground.frustumCulled = lined.frustumCulled = false; lined.renderOrder = 1; scene.add(ground, lined); scene.matrixWorldAutoUpdate = false;
  kit.once(() => { renderer.setRenderTarget(room); renderer.render(scene, eye); renderer.setRenderTarget(null); });
  return room.texture;
}
