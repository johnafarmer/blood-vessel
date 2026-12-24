// A sack that shapes are poured into, and one geometry comes out of. Everything of the ship is a sheet of points: a skin, a sweep along a path, or a turned piece.
//
// Each point has a place, a normal, `uv` in tiles of its skin, and `aLook`: how open it lies to the sky, how worn its edge is, a chance of its own, how thin it is.
import * as THREE from 'three';

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const long = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => { const l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, t) => a + (b - a) * t;
export const blend = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const clamp = (x, a = 0, b = 1) => Math.min(Math.max(x, a), b);
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const TURN = Math.PI * 2;

/** A smooth line through knots `[at, value]`, where value is a number or a row of them. */
export function through(knots) {
  const n = knots.length, many = Array.isArray(knots[0][1]), size = many ? knots[0][1].length : 1, at = Float64Array.from(knots, (k) => k[0]), row = new Float64Array(n * size), lean = new Float64Array(n * size);
  for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) row[i * size + c] = many ? knots[i][1][c] : knots[i][1];
  for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) { const a = Math.max(i - 1, 0), b = Math.min(i + 1, n - 1); lean[i * size + c] = (row[b * size + c] - row[a * size + c]) / (at[b] - at[a]); }
  const pick = (i, c, w, t) => { const t2 = t * t, t3 = t2 * t, a = i * size + c, b = a + size; return row[a] * (2 * t3 - 3 * t2 + 1) + lean[a] * w * (t3 - 2 * t2 + t) + row[b] * (3 * t2 - 2 * t3) + lean[b] * w * (t3 - t2); };
  const find = (x) => { let i = 0; while (i < n - 2 && x > at[i + 1]) i++; return i; };
  if (!many) return (x) => { const i = find(x), w = at[i + 1] - at[i]; return pick(i, 0, w, clamp((x - at[i]) / w)); };
  return (x) => { const i = find(x), w = at[i + 1] - at[i], t = clamp((x - at[i]) / w), out = new Array(size); for (let c = 0; c < size; c++) out[c] = pick(i, c, w, t); return out; };
}

/** A smooth path through places, 0 to 1 from end to end, at an even pace between them. */
export const path = (places) => { const at = [0]; for (let i = 1; i < places.length; i++) at.push(at[i - 1] + long(sub(places[i], places[i - 1]))); return through(places.map((p, i) => [at[i] / at.at(-1), p])); };

class Row {
  constructor(Kind, size) { this.all = new Kind(size); this.n = 0; }
  room(more) { if (this.n + more > this.all.length) { const next = new this.all.constructor(Math.max(this.all.length * 2, this.n + more)); next.set(this.all); this.all = next; } }
  get done() { return this.all.slice(0, this.n); }
}

export class Shape {
  constructor() { this.at = new Row(Float32Array, 3 << 12); this.out = new Row(Float32Array, 3 << 12); this.st = new Row(Float32Array, 2 << 12); this.look = new Row(Float32Array, 4 << 12); this.index = new Row(Uint32Array, 6 << 12); this.far = new Row(Uint32Array, 6 << 10); this.more = {}; this.stamp = {}; }
  get count() { return this.at.n / 3; }

  /** From now on every point also carries `name`, so many numbers, until told otherwise. Set all names before the first shape. */
  carry(name, ...value) { this.more[name] ??= Object.assign(new Row(Float32Array, value.length << 10), { size: value.length }); this.stamp[name] = value; return this; }

  /**
   * A sheet of `across` by `down` cells. `place(u, v)` gives each point, u and v 0 to 1. `round` closes it in v.
   * `uv` and `look` are rows, or functions of (u, v). `flip` turns the sheet inside out. `turn` is a Matrix4 for the whole sheet.
   */
  sheet(across, down, place, { round = false, uv = [1, 1], look = [1, 0, .5, 0], flip = false, turn = null } = {}) {
    const wide = across + 1, high = down + 1, n = wide * high, first = this.count, p = new Float32Array(n * 3), v3 = new THREE.Vector3(), m3 = turn && new THREE.Matrix3().getNormalMatrix(turn);
    for (let j = 0, k = 0; j < high; j++) for (let i = 0; i < wide; i++, k += 3) { const q = place(i / across, j / down); p[k] = q[0]; p[k + 1] = q[1]; p[k + 2] = q[2]; }
    this.at.room(n * 3); this.out.room(n * 3); this.st.room(n * 2); this.look.room(n * 4); this.index.room(across * down * 6);
    for (const row of Object.values(this.more)) row.room(n * row.size);
    const spot = (i, j) => (j * wide + i) * 3, sign = flip ? -1 : 1;
    // Where a sheet runs together in one point it looks away from the ring next to it.
    const pole = (i, at) => { const n = i === 0 ? 1 : across - 1, m = [0, 0, 0]; for (let j = 0; j < down; j++) for (let c = 0; c < 3; c++) m[c] += p[spot(n, j) + c] / down; const w = [p[at] - m[0], p[at + 1] - m[1], p[at + 2] - m[2]]; return Math.hypot(...w) < 1e-9 ? [0, 1, 0] : w; };
    for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
      const l = spot(Math.max(i - 1, 0), j), r = spot(Math.min(i + 1, across), j);
      const d = spot(i, j > 0 ? j - 1 : round ? down - 1 : 0), t = spot(i, j < down ? j + 1 : round ? 1 : down);
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[t] - p[d], by = p[t + 1] - p[d + 1], bz = p[t + 2] - p[d + 2];
      let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const at = spot(i, j);
      if (Math.hypot(x, y, z) < 1e-9) [x, y, z] = pole(i, at); else { x *= sign; y *= sign; z *= sign; }
      const s = 1 / (Math.hypot(x, y, z) || 1); x *= s; y *= s; z *= s;
      if (turn) { v3.set(p[at], p[at + 1], p[at + 2]).applyMatrix4(turn); this.at.all.set([v3.x, v3.y, v3.z], this.at.n); v3.set(x, y, z).applyMatrix3(m3).normalize(); x = v3.x; y = v3.y; z = v3.z; } else { this.at.all[this.at.n] = p[at]; this.at.all[this.at.n + 1] = p[at + 1]; this.at.all[this.at.n + 2] = p[at + 2]; }
      this.at.n += 3; const o = this.out; o.all[o.n++] = x; o.all[o.n++] = y; o.all[o.n++] = z;
      const u = i / across, v = j / down, w = typeof uv === 'function' ? uv(u, v) : [u * uv[0], v * uv[1]], c = typeof look === 'function' ? look(u, v) : look;
      this.st.all[this.st.n++] = w[0]; this.st.all[this.st.n++] = w[1]; this.look.all.set(c, this.look.n); this.look.n += 4;
      for (const [name, row] of Object.entries(this.more)) { row.all.set(this.stamp[name], row.n); row.n += row.size; }
    }
    const fill = (q, i1, j1) => {
      q.room(Math.ceil(across / i1) * Math.ceil(down / j1) * 6);
      for (let j = 0; j < down; j += j1) for (let i = 0; i < across; i += i1) { const a = first + j * wide + i, b = a + i1, c = a + j1 * wide, d = c + i1, all = q.all; if (flip) { all[q.n++] = a; all[q.n++] = c; all[q.n++] = b; all[q.n++] = b; all[q.n++] = c; all[q.n++] = d; } else { all[q.n++] = a; all[q.n++] = b; all[q.n++] = c; all[q.n++] = b; all[q.n++] = d; all[q.n++] = c; } }
    };
    // From far a sheet needs only every second or third row.
    const every = (n) => (n >= 12 && n % 3 === 0 ? 3 : n >= 6 && n % 2 === 0 ? 2 : 1); fill(this.index, 1, 1); fill(this.far, every(across), every(down));
    return this;
  }

  /**
   * Something round along a path. `thick(t)` is its radius, or a row of two: along `up` and across it. `up` keeps it from twisting, a row or a function of t.
   * `bulge(angle, t)` shapes the section, 1 for round. `tile` is how many meters of it one tile of the skin covers, along and around.
   */
  sweep(line, thick, { steps = 24, around = 10, up = [0, 1, 0], bulge = null, tile = [2, 1], look = [1, 0, .5, 0], pace = null, turn = null, close = true } = {}) {
    const go = typeof line === 'function' ? line : path(line), rings = [], total = [0];
    for (let i = 0; i <= steps; i++) {
      const t = pace ? pace(i / steps) : i / steps, e = .002, at = go(t), way = unit(sub(go(Math.min(t + e, 1)), go(Math.max(t - e, 0)))), hold = typeof up === 'function' ? up(t) : up;
      const side = unit(cross(way, hold)), top = cross(side, way), r = thick(t);
      rings.push({ t, at, side, top, r: Array.isArray(r) ? r : [r, r] });
      if (i) total.push(total[i - 1] + long(sub(at, rings[i - 1].at)));
    }
    const widest = Math.max(...rings.map((q) => Math.max(...q.r))), wraps = Math.max(1, Math.round(widest * TURN / tile[1])), start = (rings[0].at[0] * 7.13 + rings[0].at[2] * 3.7) % 1;
    const seen = typeof look === 'function' ? (u, v) => look(rings[Math.round(u * steps)].t, v * TURN) : look;
    return this.sheet(steps, around, (u, v) => {
      const q = rings[Math.round(u * steps)], a = v * TURN, k = bulge ? bulge(a, q.t) : 1, x = Math.cos(a) * q.r[0] * k, y = Math.sin(a) * q.r[1] * k;
      return [q.at[0] + q.top[0] * x + q.side[0] * y, q.at[1] + q.top[1] * x + q.side[1] * y, q.at[2] + q.top[2] * x + q.side[2] * y];
    }, { round: close, flip: true, uv: (u, v) => [start + total[Math.round(u * steps)] / tile[0], v * wraps], look: seen, turn });
  }

  /** Something turned on a lathe around y. `line` is a row of [radius, height]. `bulge(angle, t)` shapes it. */
  lathe(line, { around = 20, turn = null, tile = [1, 1], look = [1, 0, .5, 0], bulge = null } = {}) {
    const n = line.length - 1, wide = Math.max(...line.map((p) => p[0])), wraps = Math.max(1, Math.round(wide * TURN / tile[1])); let far = 0; const along = line.map((p, i) => (far += i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0));
    const seen = typeof look === 'function' ? (u, v) => look(u, v * TURN) : look;
    return this.sheet(n, around, (u, v) => { const [r, y] = line[Math.round(u * n)], a = v * TURN, k = bulge ? bulge(a, u) : 1; return [Math.sin(a) * r * k, y, Math.cos(a) * r * k]; }, { round: true, flip: true, uv: (u, v) => [along[Math.round(u * n)] / tile[0], v * wraps], look: seen, turn });
  }

  /** A ring: a path that closes. `thick` as in `sweep`. */
  ring(radius, thick, { turn = null, steps = 48, around = 8, tile = [1, .5], look = [1, 0, .5, 0], from = 0, to = TURN, bulge = null } = {}) {
    return this.sweep((t) => { const a = mix(from, to, t); return [Math.sin(a) * radius, Math.cos(a) * radius, 0]; }, typeof thick === 'function' ? thick : () => thick, { steps, around, up: [0, 0, 1], tile, look, turn, bulge });
  }

  /** A block with six flat sides. */
  block(size, { turn = new THREE.Matrix4(), look = [1, 0, .5, 0], tile = 1 } = {}) {
    const [x, y, z] = size.map((s) => s / 2), side = (o, a, b) => this.sheet(1, 1, (u, v) => add(add(o, a, u * 2 - 1), b, v * 2 - 1), { turn, look, uv: [long(a) * 2 / tile, long(b) * 2 / tile] });
    side([0, 0, z], [x, 0, 0], [0, y, 0]); side([0, 0, -z], [-x, 0, 0], [0, y, 0]); side([x, 0, 0], [0, 0, -z], [0, y, 0]);
    side([-x, 0, 0], [0, 0, z], [0, y, 0]); side([0, y, 0], [x, 0, 0], [0, 0, -z]); return side([0, -y, 0], [x, 0, 0], [0, 0, z]);
  }

  get geometry() {
    const g = new THREE.BufferGeometry(), put = (name, row, size) => g.setAttribute(name, new THREE.BufferAttribute(row.done, size));
    put('position', this.at, 3); put('normal', this.out, 3); put('uv', this.st, 2); put('aLook', this.look, 4);
    for (const [name, row] of Object.entries(this.more)) put(name, row, row.size);
    g.userData.far = new THREE.BufferAttribute(this.far.done, 1);
    return g.setIndex(new THREE.BufferAttribute(this.index.done, 1));
  }
}

/** Where to put a piece: at a place, turned by x, y and z, so big. */
export const place = (at = [0, 0, 0], turn = [0, 0, 0], size = 1) => new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, 'YXZ')), new THREE.Vector3(...(Array.isArray(size) ? size : [size, size, size])));
/** Puts a piece that stands along y between two places, or at one of them with its y along a direction. */
export function stand(at, way, size = 1) { return new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...unit(way))), new THREE.Vector3(...(Array.isArray(size) ? size : [size, size, size]))); }
