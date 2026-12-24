// Makes one shape out of many bent sheets, with smooth normals and one row of four numbers, `aHow`, for every corner. A tint is optional.
//
//   sheet(rows, cols, at, how, wrap)   at(i, j) and how(i, j) give a corner. With `wrap` the last column is the first
//   rod(rows, cols, at, thick, how)    a round thing along at(t), as thick as thick(t), t from 0 to 1, closed at both ends
//   ball(at, size, cols, how)          a stretched ball
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function clay({ THREE }) {
  const place = [], how = [], faces = [], tint = []; let color = null;
  const it = {
    /** What follows is painted with this. */
    paint(c) { color = new THREE.Color(c).toArray(); return it; },
    sheet(rows, cols, at, say, wrap = false) {
      const first = place.length / 3, across = wrap ? cols : cols + 1;
      for (let i = 0; i <= rows; i++) for (let j = 0; j < across; j++) { place.push(...at(i, j)); how.push(...say(i, j)); if (color) tint.push(...color); }
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
        const a = first + i * across + j, b = first + i * across + (j + 1) % across, c = a + across, d = b + across;
        faces.push(a, b, c, b, d, c);
      }
      return it;
    },
    rod(rows, cols, at, thick, say) {
      // A frame that is carried along, so a bent rod does not twist.
      const spots = [], sides = []; let side = null;
      for (let i = 0; i <= rows; i++) {
        const t = i / rows, a = at(Math.max(t - .01, 0)), b = at(Math.min(t + .01, 1)), go = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
        side ??= unit(cross(go, Math.abs(go[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
        const up = unit(cross(side, go)); side = unit(cross(go, up)); spots.push(at(t)); sides.push([side, up]);
      }
      return it.sheet(rows + 2, cols, (i, j) => {
        const k = Math.min(Math.max(i - 1, 0), rows), r = i === 0 || i === rows + 2 ? 0 : thick(k / rows), a = j / cols * Math.PI * 2, p = spots[k], [s, u] = sides[k], c = Math.cos(a) * r, d = Math.sin(a) * r;
        return [p[0] + s[0] * c + u[0] * d, p[1] + s[1] * c + u[1] * d, p[2] + s[2] * c + u[2] * d];
      }, (i) => say(Math.min(Math.max(i - 1, 0), rows) / rows), true);
    },
    ball: (at, size, cols, say) => it.sheet(Math.max(3, cols >> 1), cols, (i, j) => {
      const a = i / Math.max(3, cols >> 1) * Math.PI, b = j / cols * Math.PI * 2, r = Math.sin(a); return [at[0] + Math.cos(b) * r * size[0], at[1] + Math.sin(b) * r * size[1], at[2] - Math.cos(a) * size[2]];
    }, () => say, true),
    /** Moves everything made so far since `from`, a number `here()` gave. */
    here: () => place.length,
    move(from, act) { for (let i = from; i < place.length; i += 3) { const p = act([place[i], place[i + 1], place[i + 2]]); place[i] = p[0]; place[i + 1] = p[1]; place[i + 2] = p[2]; } return it; },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(place), 3)); g.setAttribute('aHow', new THREE.BufferAttribute(new Float32Array(how), 4));
      if (tint.length) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tint), 3));
      g.setIndex(place.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(faces), 1) : new THREE.BufferAttribute(new Uint16Array(faces), 1)); g.computeVertexNormals();
      return g;
    },
  };
  return it;
}
