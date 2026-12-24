// What holds the coast up. One skin on each side comes out of the tip of the hook, runs down the inside of it and over the lip into the sea. Broad tendons of
// ivory stand out of it, part like the root of a tooth and run into one another where they part, and between them it is flesh, stretched and torn open below.
// Smaller ones lie on the wall further out. All day they lie in the stone and under the sea.
import { along, wallAt } from './wall.js';
import { SINEW } from './shapes.js';

const COLUMNS = 49, ROWS = 192, STEPS = 256;
const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const spline = (a, b, c, d, f) => b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
/** How a place on a hook goes over when it bows, in meters when it leans all the way: x and y. As in the materials of the hooks. */
const BOWS = { left: (t) => [190 * Math.max((t - .34) / .66, 0) ** 1.45, 0], right: (t, y) => { const up = Math.max((y - 14) / 102, 0); return [-96 * up * up, -21.12 * up * up]; } };

/** Numbers of a node: place as it lies when the hook leans all the way, how much of that is the leaning, and what it moves with. */
const NODE = 8;

export function create({ scene, kit, coast }) {
  const { THREE } = kit, all = [];

  /** A place on a hook's skin, softened: how far around, how far up, and how far out of it. */
  function hookAt(skin, side, a, t, lift) {
    const { at, across, along: rows } = skin, line = across + 1, b = Math.round(t * rows), sum = [0, 0, 0], hub = [0, 0, 0];
    const add = (to, i, w) => { for (let n = 0; n < 3; n++) to[n] += at[i * 3 + n] * w; }, col = (x) => ((Math.round(x) % across) + across) % across;
    for (let v = -2; v <= 2; v++) { const r = Math.min(Math.max(b + v * 5, 0), rows) * line; for (let u = -2; u <= 2; u++) add(sum, r + col(a * across + u * 6), 1 / 25); for (let u = 0; u < 8; u++) add(hub, r + col(across * u / 8), 1 / 40); }
    const l = Math.hypot(sum[0] - hub[0], sum[1] - hub[1], sum[2] - hub[2]) || 1, p = sum.map((x, n) => x + (x - hub[n]) / l * lift), bow = BOWS[side](t, p[1]);
    return [p[0] + bow[0], p[1] + bow[1], p[2], ...bow, ...(side === 'left' ? [1, 0, 0] : [0, 0, 1])];
  }
  const wallNode = (s, d, off) => { const w = wallAt(s, d, off); return [...w.at, 0, 0, ...w.side]; };

  /** A net of places from a row of nodes for every column, evenly far apart going down. `tight` is the part of it that is pulled straight. */
  function net(nodesOf, tight) {
    const grid = new Float32Array(COLUMNS * ROWS * NODE), MANY = 160; let long = 0;
    for (let c = 0; c < COLUMNS; c++) {
      const nodes = nodesOf(c / (COLUMNS - 1)), last = nodes.length - 1;
      const row = Array.from({ length: MANY }, (_, k) => { const t = k / (MANY - 1) * last, i = Math.min(Math.floor(t), last - 1), N = (j) => nodes[Math.min(Math.max(j, 0), last)]; return nodes[0].map((_, n) => spline(N(i - 1)[n], N(i)[n], N(i + 1)[n], N(i + 2)[n], t - i)); });
      if (tight) { const [a, b] = tight.map((x) => Math.round(x * MANY)); for (let n = 0; n < 90; n++) for (let j = a; j < b; j++) for (let k = 0; k < 3; k++) row[j][k] += (row[j - 1][k] + row[j + 1][k] - 2 * row[j][k]) * .5 * smooth(a, a + 12, j) * smooth(b, b - 14, j); }
      const far = [0]; for (let k = 1; k < MANY; k++) far.push(far[k - 1] + Math.hypot(row[k][0] - row[k - 1][0], row[k][1] - row[k - 1][1], row[k][2] - row[k - 1][2]));
      long += far[MANY - 1] / COLUMNS;
      for (let r = 0, k = 0; r < ROWS; r++) { const want = far[MANY - 1] * r / (ROWS - 1); while (k < MANY - 2 && far[k + 1] < want) k++; const f = (want - far[k]) / (far[k + 1] - far[k]); for (let n = 0; n < NODE; n++) grid[(r * COLUMNS + c) * NODE + n] = row[k][n] + (row[k + 1][n] - row[k][n]) * f; }
    }
    const wide = Array.from({ length: ROWS }, (_, r) => { let sum = 0; for (let c = 1; c < COLUMNS; c++) { const i = (r * COLUMNS + c) * NODE; sum += Math.hypot(grid[i] - grid[i - NODE], grid[i + 1] - grid[i - NODE + 1], grid[i + 2] - grid[i - NODE + 2]); } return sum; });
    return { grid, long, wide };
  }

  /** Lets tendons grow down a net and part on the way. Each of `mains` is [where across it begins, how thick, and the lane it keeps to, from and to]. When one parts, its lane
      is parted too, so they spread over everything and never cross. Answers where every one of them lies on every step. */
  function grow({ long, wide }, mains, { forks, seed, size, opens }) {
    const dice = kit.random(seed), rows = [], width = (v) => wide[Math.min(Math.round(v * (ROWS - 1)), ROWS - 1)], step = long / STEPS;
    function limb({ u, from, r, slope, lane: [lo, hi], left, first = false, born = 0 }) {
      const middle = () => lo + (hi - lo) * (.5 + (dice() - .5) * .3), next = (k) => (left > 0 ? Math.round(k + STEPS * (.08 + dice() * .08)) : 1e9);
      const row = new Float32Array(STEPS * 2), turn = dice() * 6; let goal = middle(), since = from, part = first ? Math.round(STEPS * (opens + (dice() - .5) * .10)) : next(from); rows.push(row);
      for (let k = from; k < STEPS; k++) {
        const at = k / STEPS, w = Math.max(width(at), 6), held = first ? smooth(opens - .24, opens - .02, at) : 1;
        // It bends slowly from the way its elder went toward the middle of its own lane, and never runs quite straight.
        const want = Math.min(Math.max((goal - u) * w / (Math.max(1 - at, .16) * long * .8) * (.6 + 1.5 * smooth(0, .22, at - since / STEPS)), -1.3), 1.3) + .22 * Math.sin(at * 14 + turn);
        slope += (want - slope) * step / (40 * size); u += slope * held * step / Math.max(w, 20); if (held === 1) r *= 1 - step * (left > 0 ? .0008 : .0030) / size ** .6;
        // Inside the hook they lie side by side and fill it. Outside they are as thick as they are. A new one swells up out of its elder.
        const thick = first ? r * held + Math.min(w * .21, r * 1.15) * (1 - held) : born ? r * (.02 + .98 * smooth(0, born, k - from)) : r;
        row[k * 2] = u; row[k * 2 + 1] = thick * (1 - .6 * smooth(.82, 1, at));
        if (r < .8) return;
        if (k === part) {
          const right = dice() < (goal > u ? .35 : .65), cut = right ? lo + (hi - lo) * (.52 + dice() * .14) : lo + (hi - lo) * (.34 + dice() * .14), mine = right ? [lo, cut] : [cut, hi], other = right ? [cut, hi] : [lo, cut];
          limb({ u, from: k, r: r * (.44 + dice() * .32), slope, lane: other, left: left - 1, born: 26 });
          // The elder goes on in the lane that is left to it.
          [lo, hi] = mine; left--; goal = middle(); since = k; part = next(k);
        }
      }
    }
    for (const [u, r, lo, hi] of mains) limb({ u, from: 0, r: r * size, slope: 0, lane: [lo, hi], left: forks, first: true });
    return rows;
  }

  function skin(name, nodesOf, mains, { tight, forks = 3, seed, size = 1, opens = .50, whole = [.40, .90], bake, mesh, from = 0 }) {
    const made = net(nodesOf, tight), limbs = grow(made, mains, { forks, seed, size, opens }), table = (data, w, h, format) => Object.assign(new THREE.DataTexture(data, w, h, format, THREE.FloatType), { needsUpdate: true });
    const places = new Float32Array(COLUMNS * ROWS * 4), lay = new Float32Array(limbs.length * STEPS * 2);
    for (let i = 0; i < COLUMNS * ROWS; i++) { places.set(made.grid.subarray(i * NODE, i * NODE + 3), i * 4); places[i * 4 + 3] = made.wide[Math.floor(i / COLUMNS)]; }
    limbs.forEach((row, i) => { for (let k = 0; k < STEPS; k++) lay.set(row.subarray(k * 2, k * 2 + 2), (k * limbs.length + i) * 2); });
    const net_ = table(places, COLUMNS, ROWS, THREE.RGBAFormat), limbs_ = table(lay, limbs.length, STEPS, THREE.RGFormat);
    const it = coast.bakery.skin({ name, code: SINEW, size: bake, mesh, around: false, flip: true, uniforms: { uNet: { value: net_ }, uLimbs: { value: limbs_ }, uSinew: { value: new THREE.Vector4(limbs.length, made.long, size, seed) }, uWhole: { value: new THREE.Vector3(...whole, from) } } });
    net_.dispose(); limbs_.dispose();
    const { at, across, along: down } = it, many = at.length / 3, bow = new Float32Array(many * 2), side = new Float32Array(many * 3);
    for (let i = 0; i < many; i++) { const c = Math.round((i % (across + 1)) / across * (COLUMNS - 1)), f = Math.floor(i / (across + 1)) / down * (ROWS - 1), r = Math.min(Math.floor(f), ROWS - 2), a = (r * COLUMNS + c) * NODE, b = a + COLUMNS * NODE, g = made.grid, mix = (n) => g[a + n] + (g[b + n] - g[a + n]) * (f - r); bow.set([mix(3), mix(4)], i * 2); side.set([mix(5), mix(6), mix(7)], i * 3); }
    for (const g of [it.shape, it.mid]) g.setAttribute('bow', new THREE.BufferAttribute(bow, 2)).setAttribute('side', new THREE.BufferAttribute(side, 3));
    it.shape.computeVertexNormals(); it.mid.setAttribute('normal', it.shape.attributes.normal);
    const near = new THREE.Mesh(it.shape, kit.shader({
      side: THREE.DoubleSide, uniforms: { ...coast.told, ...coast.bones, uLong: { value: made.long }, uSkinNormal: { value: it.normal }, uSkinLook: { value: it.look }, uCoastCloud: { value: coast.cloud }, uThreads: { value: coast.threads } },
      vertexShader: `#define SOFT
#include <rock_bones>\nuniform float uRise; attribute vec2 bow; attribute vec3 side; varying vec2 vSkin; varying vec3 vWorld, vPlace, vSide;
        void main() {
          vec3 p = position - vec3(bow * (1. - uLean), 0.);
          vSkin = uv; vPlace = position; vSide = side; vWorld = risen(p, side); gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: '#include <rock_sinew>',
    })), mid = new THREE.Mesh(it.mid, near.material);
    for (const m of [near, mid]) { m.frustumCulled = false; scene.add(m); } all.push([near, mid]);
  }

  /** From the tip of a hook: how far around it near the tip and further down, at both edges, then where it goes over the lip and where it ends, at both edges. */
  function fromHook(name, side, [a0, a1], [b0, b1], [lip0, lip1], [end0, end1], ups, deep, off, size) {
    const it = coast.skins.find((s) => s.name === name);
    return (u) => {
      const nodes = ups.map((t, i) => { const f = i / (ups.length - 1); return hookAt(it, side, a0 + (a1 - a0) * u + (b0 + (b1 - b0) * u - a0 - (a1 - a0) * u) * f, t, 2 + 7 * size * f); }), s0 = along(lip0 + (lip1 - lip0) * u), s1 = along(end0 + (end1 - end0) * u);
      const over = wallNode(s0, -7 * size, off * .7), last = nodes.at(-1), mid = last.map((x, n) => x + (over[n] - x) * .5); mid[1] -= 6 * size; nodes.push(mid, over);
      for (const v of [.12, .28, .46, .64, .82, 1]) nodes.push(wallNode(s0 + (s1 - s0) * v ** 1.3, -4 + deep * v, off * (.62 + .85 * Math.sin(Math.min(v * 1.3, 1) * Math.PI))));
      return nodes;
    };
  }
  skin('sinew left', fromHook('great', 'left', [.085, -.045], [.128, -.050], [5.05, 6.95], [3.7, 7.9], [.968, .90, .82, .73, .64, .55, .46, .38], 430, 26, 1),
    [[.20, 17, .02, .30], [.50, 28, .30, .70], [.80, 16, .70, .98]], { tight: [.40, .74], seed: 21, bake: [1024, 1536], mesh: [128, 256], from: .40 });
  skin('sinew right', fromHook('leg', 'right', [-.050, .086], [-.036, .128], [17.0, 18.45], [15.9, 19.9], [.958, .89, .80, .70, .60, .50, .40, .31], 420, 26, .62),
    [[.20, 16, .02, .27], [.48, 28, .27, .64], [.80, 18, .64, .98]], { tight: [.40, .74], seed: 34, size: .62, bake: [1024, 1536], mesh: [128, 256], from: .22 });
  // Further out one more comes slanting down on each side, and some hold the arms that lead back to the far rim.
  for (const [k, [i0, i1, deep, wide, thick, size]] of [[2.35, 4.0, 290, 130, 18, 1], [21.3, 19.1, 300, 90, 20, .62], [8.0, 9.1, 400, 120, 12, .9], [9.7, 10.7, 380, 110, 11, .8], [14.6, 13.6, 400, 90, 13, .7], [16.0, 15.0, 380, 80, 12, .62]].entries()) {
    const s0 = along(i0), s1 = along(i1), l = Math.hypot(s1 - s0, deep), way = [(s1 - s0) / l, deep / l];
    skin(`sinew ${k}`, (u) => Array.from({ length: 9 }, (_, j) => { const v = j / 8, beside = (u - .5) * wide * (.45 + 1.1 * v); return wallNode(s0 + (s1 - s0) * v ** .85 - way[1] * beside, 2 + deep * v ** 1.25 + way[0] * beside, 22 + 12 * Math.sin(v * 3)); }),
      [[.5, thick, .04, .96]], { seed: 50 + k * 7, size, opens: .30, whole: [.05, .74], bake: [512, 768], mesh: [56, 128] });
  }
  return {
    update(s) {
      const seen = s.rise > 0 || (s.eye_under > -4 && s.eye_pos[2] < -1900), close = Math.hypot(s.eye_pos[0] - 80, s.eye_pos[2] + 2600) < 800;
      for (const [near, mid] of all) { near.visible = seen && close; mid.visible = seen && !close; }
    },
  };
}
