// Everything that runs off the stone. By day a few thin red falls come down from the ledges. When the coast rises, sheets of blood pour off the whole lip of it,
// and thin out while it stands there.
import { along, wallAt } from './wall.js';

const FRAGMENT = '#include <rock_fall>';

export function create({ scene, kit, coast }) {
  const { THREE } = kit, dice = kit.random(31), smooth = THREE.MathUtils.smoothstep;

  /** By day: strips that lie on a block of land, from its edge down into the sea. */
  function clinging(name, [from, to], top) {
    const { at, across, along } = coast.skins.find((s) => s.name === name), line = across + 1, a0 = Math.round(from * across), a1 = Math.round(to * across), many = a1 - a0;
    const places = [], falls = [], outs = [], faces = [], P = (a, b) => { const i = (b * line + (a % across)) * 3; return [at[i], at[i + 1], at[i + 2]]; };
    const mid = P(Math.round((a0 + a1) / 2), Math.round(along * .5)), hub = P(0, 0), l = Math.hypot(mid[0] - hub[0], mid[2] - hub[2]), out = [(mid[0] - hub[0]) / l, (mid[2] - hub[2]) / l];
    const wide = Math.hypot(P(a1, Math.round(along * .5))[0] - P(a0, Math.round(along * .5))[0], P(a1, Math.round(along * .5))[2] - P(a0, Math.round(along * .5))[2]);
    // Down the middle first: how far out it is thrown, never back in under what it has run over.
    const path = []; let most = -1e9, first = null;
    for (let b = Math.round(along * top); b <= along; b++) {
      let sum = 0, high = 0; for (let a = a0; a <= a1; a++) { const p = P(a, b); sum = Math.max(sum, a === a0 ? -1e9 : (p[0] - hub[0]) * out[0] + (p[2] - hub[2]) * out[1]); high += p[1] / (many + 1); }
      most = Math.max(most, sum); if (first === null) first = high; path.push([most + 1.6, high]); if (high < -6) break;
    }
    // It does not know every ledge it runs over.
    for (let i = 0; i < 6; i++) for (let k = 1; k < path.length - 1; k++) path[k][0] = Math.max(path[k][0], (path[k - 1][0] + path[k + 1][0]) / 2);
    for (let k = 0; k < path.length; k++) for (let c = 0; c <= 8; c++) {
      const u = c / 8 - .5, w = wide * (1 + .25 * k / path.length), [far, high] = path[k], round = -Math.abs(u) * Math.abs(u) * wide * .5;
      places.push(hub[0] + out[0] * (far + round) - out[1] * u * w + (mid[0] - hub[0] - out[0] * l), high, hub[2] + out[1] * (far + round) + out[0] * u * w);
      falls.push(c / 8, first - high, w, name.length + from * 91); outs.push(out[0], .1, out[1]);
      if (k && c) { const i = k * 9 + c; faces.push(i - 10, i - 9, i - 1, i - 1, i - 9, i); }
    }
    return { places, falls, outs, faces };
  }
  const strips = [['shelf', [.266, .280], .40], ['shelf', [.200, .207], .41], ['shelf', [.345, .353], .42], ['low', [.215, .227], .41], ['low', [.286, .293], .42], ['low', [.158, .164], .43]].map((s) => clinging(...s));
  const day = new THREE.BufferGeometry(), all = { places: [], falls: [], outs: [], faces: [] };
  for (const s of strips) { const from = all.places.length / 3; all.places.push(...s.places); all.falls.push(...s.falls); all.outs.push(...s.outs); all.faces.push(...s.faces.map((i) => i + from)); }
  day.setAttribute('position', new THREE.Float32BufferAttribute(all.places, 3)).setAttribute('fall', new THREE.Float32BufferAttribute(all.falls, 4)).setAttribute('out_', new THREE.Float32BufferAttribute(all.outs, 3)).setIndex(all.faces);
  const runs = { value: 1 }, daily = new THREE.Mesh(day, kit.shader({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...coast.told, uRuns: runs, uCoastCloud: { value: coast.cloud }, uThreads: { value: coast.threads } },
    vertexShader: `attribute vec4 fall; attribute vec3 out_; varying vec3 vWorld, vOut; varying vec4 vFall; varying vec2 vSeed; uniform float uRuns;
      void main() { vec4 w = modelMatrix * vec4(position, 1.); vWorld = w.xyz; vOut = normalize(mat3(modelMatrix) * out_); vFall = vec4(fall.xyz, uRuns); vSeed = vec2(fall.w, 420.); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: FRAGMENT,
  }));
  daily.matrixAutoUpdate = false; daily.frustumCulled = false; scene.add(kit.onClear(daily));

  // When it rises: from behind the lip over it and down in front of the wall, wherever that is by then.
  const pour = { places: [], outs: [], sides: [], falls: [], more: [], faces: [] }, DOWN = 30;
  function sheet(t, wide, much, throw_, deep = 0, long = 900) {
    const from = pour.places.length / 3, seed = dice() * 9, s0 = along(t), ACROSS = wide > 30 ? 8 : 4;
    for (let k = 0; k <= DOWN; k++) for (let c = 0; c <= ACROSS; c++) {
      const w = wallAt(s0 + (c / ACROSS - .5) * wide, deep, 14);
      pour.places.push(...w.at); pour.outs.push(w.out[0], w.out[1], throw_); pour.sides.push(...w.side); pour.falls.push(c / ACROSS, k / DOWN, wide, seed); pour.more.push(much, long);
      if (k && c) { const i = from + k * (ACROSS + 1) + c, r = ACROSS + 1; pour.faces.push(i - r - 1, i - r, i - 1, i - 1, i - r, i); }
    }
  }
  // A few great ones on both sides.
  sheet(4.2, 66, 1.5, 104, 0, 600); sheet(3.45, 104, 1.5, 70, 0, 560); sheet(19.0, 34, 1.5, 76, 0, 460); sheet(19.75, 52, 1.5, 50, 0, 420); sheet(20.8, 78, 1.4, 50, 0, 380); sheet(7.65, 40, 1.3, 40, 0, 460); sheet(16.45, 26, 1.3, 34, 0, 380);
  // Then any number of small ones, a cluster here and nothing there, many of them from ledges, and few that reach the sea whole.
  for (let g = 0; g < 17; g++) { const middle = 2.3 + 18.9 * (g + .2 + dice() * .6) / 17, many = 2 + Math.floor(dice() * 4); for (let k = 0; k < many; k++) { const low = dice() < .4; sheet(middle + (dice() - .5) * .55, 5 + dice() ** 2 * 24, .8 + dice() * .7, 24 + dice() * 18, low ? 16 + dice() * 110 : 0, 110 + dice() ** 2 * 380); } }
  const g = new THREE.BufferGeometry().setIndex(pour.faces); for (const [n, row, size] of [['position', pour.places, 3], ['out_', pour.outs, 3], ['side', pour.sides, 3], ['fall', pour.falls, 4], ['much', pour.more, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(row, size));
  const poured = { value: 0 }, sheets = new THREE.Mesh(g, kit.shader({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...coast.told, ...coast.bones, uPoured: poured, uCoastCloud: { value: coast.cloud }, uThreads: { value: coast.threads } },
    vertexShader: `#include <noise>\n#include <rock_bones>\nuniform float uPoured, uTime; attribute vec4 fall; attribute vec3 out_, side; attribute vec2 much; varying vec3 vWorld, vOut; varying vec4 vFall; varying vec2 vSeed;
      void main() {
        vec3 top = risen(position, side), out3 = vec3(out_.x, 0., out_.y), beside = vec3(-out_.y, 0., out_.x); float high = clamp(top.y + 25., 1., much.y * 1.3), down = fall.y * fall.y * high;
        // Over the lip in a curve, in long folds that wander, and swaying as one lower down.
        float fold = noise(vec2(fall.x * fall.z * .07 + fall.w * 10., down * .004 - uTime * .16)) - .5, sway = (noise(vec2(uTime * .23 + fall.w * 10., down * .006 - uTime * .4)) - .5) * down * .05;
        vec3 w = top + out3 * (out_.z * (sqrt(fall.y) * .62 + min(fall.y * 9., 1.) * .38) * smoothstep(0., 90., high) + fold * min(fall.z * .22, 14.) + sway * .5) + beside * (sway - (fall.x - .5) * fall.z * .22 * smoothstep(0., .8, fall.y)) + vec3(0., 9. * (1. - min(fall.y * 9., 1.)) - down, 0.);
        vWorld = w; vOut = out3; vFall = vec4(fall.x, down, fall.z, much.x * uPoured * smoothstep(2., 26., top.y)); vSeed = vec2(fall.w, much.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
      }`,
    fragmentShader: '#include <rock_pour>',
  }));
  sheets.frustumCulled = false; scene.add(kit.onClear(sheets));

  return {
    update(s) {
      // They are thinner at the last dawn, and stop when the coast moves.
      runs.value = (1.15 - .30 * s.change) * (1 - smooth(s.rise, .004, .05)); daily.visible = runs.value > .02 && s.eye_under < 0;
      daily.matrix.copy(coast.motion.left); daily.matrixWorldNeedsUpdate = true;
      // Most of it comes while the lip leaves the sea. What is left keeps running.
      const after = s.beat > 7 ? 1 - .55 * smooth(s.beat - 8 + s.beat_part, 0, .6) : 1;
      poured.value = smooth(s.rise, .02, .16) * (1 - smooth(s.close, .05, .5)) * after * (1 - .16 * smooth(s.rise, .8, 1)); sheets.visible = s.rise > .01;
    },
  };
}
