// What closes her: six pairs of ribs that grow and curl until their tips meet over the deck, the membrane between them, and the fins that open below.
import { LEAN, PAIRS, away, cap, deck, half, skin, up } from './form.js';
import { drawn, grow } from './veins.js';
import { Shape, add, blend, clamp, cross, ease, mix, path, place, sub, unit } from './shape.js';

/** How high the tips meet, from the bow aft: one low line like the back of a fish. */
const CROWN = [7.9, 8.7, 9.2, 9.6, 9.9, 9.95], HULL = .5, SHAPES = ['open', 'mid', 'shut'];

/** The middle line of a rib in one of its three shapes. The first half lies on the hull and never moves. */
export function rib(i, side, shape) {
  const z0 = PAIRS[i], low = [.03, .14, .30, .48, .66, .82, .95].map((v, k) => skin(z0 - .75 + 2.1 * Math.sin(Math.PI * Math.pow(v, .70)) - LEAN * 1.25 * v * v, v, side, [.04, .24, .40, .46, .45, .42, .38][k])), top = low.at(-1), z = top[2], x = Math.abs(top[0]), h = CROWN[i];
  const high = { open: [[x + .08, top[1] + .60, z - .42], [x + .02, top[1] + 1.25, z - 1.0], [x - .20, top[1] + 2.05, z - 1.95]],
    mid: [[x + .70, top[1] + 1.9, z - 1.4], [x + .95, top[1] + 4.0, z - 2.7], [x + .30, top[1] + 6.2, z - 3.6]],
    shut: [[x + .30, mix(top[1], h, .32), z - 1.45], [x * .86, mix(top[1], h, .70), z - 2.75], [x * .44, mix(top[1], h, .93), z - 3.3], [-.14, h, z - 3.45]] }[shape].map(([a, b, c]) => [a * side, b, c]);
  const a = path(low), b = path([low.at(-2), top, ...high]), join = (() => { let k = 0; for (let t = 0; t <= 1; t += .002) if (Math.abs(b(t)[1] - top[1]) < Math.abs(b(k)[1] - top[1])) k = t; return k; })();
  return (t) => (t <= HULL ? a(t / HULL) : b(mix(join, 1, (t - HULL) / (1 - HULL))));
}

export function create({ ship, kit, renderer, skins, pose, still }) {
  const { THREE } = kit, uRib = { value: new Float32Array(6) }, uSeat = { value: 0 }, uTight = { value: 0 }, uSwim = { value: 0 }, uShown = { value: 1 }, uClear = { value: 0 }, uAlive = { value: 0 }, uFin = { value: 0 }, moving = { uRib, uSeat, uTight, uSwim, uShown, uClear, uAlive, uFin };
  /** Three shapes of one thing in one geometry. `pour(shape, sack)` makes each. */
  function three(pour) {
    const [open, mid, shut] = SHAPES.map((shape) => { const sack = new Shape().carry('aRib', 0, 0, 0); pour(shape, sack); return sack.geometry; });
    for (const [name, g] of [['aMid', mid], ['aShut', shut]]) { open.setAttribute(name, g.attributes.position); open.setAttribute(`${name}Out`, g.attributes.normal); }
    return open;
  }
  const lines = PAIRS.map((_, i) => Object.fromEntries([-1, 1].map((side) => [side, Object.fromEntries(SHAPES.map((s) => [s, rib(i, side, s)]))])));

  const bone = three((shape, sack) => PAIRS.forEach((z, i) => {
    for (const side of [-1, 1]) {
      const line = lines[i][side][shape], own = kit.noise(i * 3.7, side * 2.1) * .06, wide = shape === 'open'
        ? (t) => .90 * ease(-.10, .20, t) * Math.pow(clamp(1 - t), .66)
        : (t) => (.24 + .62 * ease(-.10, .20, t) * Math.pow(clamp(1 - t), .85)) * (shape === 'mid' ? Math.pow(clamp((1 - t) / .55), .6) : 1);
      sack.carry('aRib', i, i, 0);
      sack.sweep(line, (t) => { const w = Math.max(wide(t) * (1 + own), .014), end = shape !== 'shut' ? 1 : ease(1.002, .985, t) * .75 + .25; return [Math.max(w * mix(.55, .84, t), .012) * end, w * end]; },
        { steps: 76, around: 18, tile: [2.4, 1.3], up: (t) => { const o = t < .5 ? away(z, mix(.03, .95, t * 2), side) : unit([side * (1 - (t - .5) * (shape === 'shut' ? 2.1 : .5)), (t - .5) * 2, 0]); return o; },
          bulge: (a, t) => 1 - .075 * Math.pow(Math.max(Math.cos(a * 3 + .6), 0), 4) * ease(1, .7, t) + .02 * Math.sin(t * 19 + i * 2 + a), look: (t, a) => [mix(.55, 1, ease(-1, -.2, Math.cos(a)) * .6 + .4), clamp(.25 + .5 * Math.max(Math.cos(a), 0) + .5 * ease(.8, 1, t)), .5, .3 + .5 * ease(.6, 1, t)] });
      // Where the tips meet, a small carved knot. Open, it is folded into the tip.
      const tip = line(1), big = { open: .02, mid: .12, shut: 1 }[shape];
      sack.lathe([[0, -.30], [.20, -.26], [.30, -.14], [.26, -.05], [.36, .03], [.34, .13], [.22, .17], [.24, .24], [.15, .32], [.05, .37], [0, .40]].map(([r, y]) => [Math.max(r, .001) * big, y * big]), { around: 14, tile: [.8, .6], turn: place(tip, [.12, 0, 0]), look: (u) => [.9, .35 + .5 * u, .5, .3], bulge: (a) => 1 + .10 * Math.cos(a * 6) });
    }
  }));
  const rising = { uniforms: moving, vertexHead: '#include <ship_ribs>', vertex: 'float f_ = shutting(); closing(f_, transformed, objectNormal); transformed.y -= uSeat * (1. - f_) * smoothstep(3.9, 6., position.y) * 1.5;' };
  const ribs = kit.casts(new THREE.Mesh(bone, skins.bone(rising))); ribs.frustumCulled = false; ship.add(ribs); still.others.push(ribs);

  // The membrane: a bay between each two pairs, one before the first that runs out to the bow, and one behind the last that comes down on the quarterdeck.
  const flat = (s, t) => [s * 5.2, t * 8.6], picture = (seed, trunks) => drawn({ kit, renderer, flat, size: 1024, cell: .30, veins: grow({ flat, trunks, roll: kit.random(seed), hair: .0045, most: .072, food: [[1.0, .24], [.46, .15], [.24, .09]] }) });
  const webs = [picture(61, [[[.02, .97], [.24, .74], [.62, .48], [.98, .30]], [[.02, .97], [.12, .60], [.34, .26], [.60, .04]], [[.98, .96], [.70, .86], [.40, .82]], [[0, .10], [.30, .10], [.8, .08]]]), picture(83, [[[.02, .97], [.32, .80], [.70, .62], [.98, .52]], [[.02, .97], [.16, .66], [.44, .32], [.80, .06]], [[.98, .95], [.88, .74], [.84, .5]], [[0, .30], [.14, .16], [.20, .03]]])];
  const bays = webs.map((_, which) => three((shape, sack) => {
    sack.carry('aHem', 0, 0);
    for (let k = -1; k < 6; k++) {
      if ((k + 1) % 2 !== which) continue;
      for (const side of [-1, 1]) sack.sheet(18, 30, (s, t) => {
        const at = .5 + t * .5, a = lines[Math.max(k, 0)][side][shape](at), b = lines[Math.min(k + 1, 5)][side][shape](at); let p;
        if (k < 0 || k > 4) {
          // It runs out to one point at the bow, and to a low line across the quarterdeck.
          const from = k < 0 ? b : a, foot = lines[k < 0 ? 0 : 5][side][shape](.5), far = k < 0 ? 1 - s : s, z = mix(from[2], k < 0 ? -22.3 : 21.3, far), wide = (half(z, 1) - (k < 0 ? 0 : .55 * far)) / half(foot[2], 1), high = k < 0 ? Math.pow(1 - far, .86) : Math.pow(1 - Math.pow(far, 1.45), .86);
          p = [from[0] * wide, cap(z) + .10 + (from[1] - foot[1]) * high, z];
        } else {
          p = blend(a, b, s); const hang = Math.sin(Math.PI * s);
          if (shape === 'shut') { const f = blend(lines[k][side].shut(.5), lines[k + 1][side].shut(.5), s), drop = .075 * hang * Math.pow(t, 1.2); p = [p[0] * (1 - .05 * hang), p[1] - (p[1] - f[1]) * drop - .10 * hang, p[2]]; }
          else p[1] = mix(p[1], cap(p[2]) + .1, hang * (shape === 'open' ? 1 : .45) * t);
          if (shape === 'mid') p[0] *= 1 - .12 * hang * t;
        }
        // Both halves meet in one line over the deck, also while the last tips are still apart.
        if (shape === 'shut' && t === 1) p[0] = 0;
        return p;
      }, { flip: side > 0, uv: [1, 1], look: (s) => [s, 0, 0, 0] });
    }
  }));
  // Which pairs each point hangs between is told after the sheets are poured, because it changes along them.
  bays.forEach((g, which) => { const row = g.attributes.aRib, look = g.attributes.aLook, hem = g.attributes.aHem; let at = 0; for (let k = -1; k < 6; k++) { if ((k + 1) % 2 !== which) continue; for (let n = 0; n < 2 * 19 * 31; n++, at++) { const s = look.getX(at); row.setXYZ(at, Math.max(k, 0), Math.min(k + 1, 5), s); hem.setXY(at, k < 0 ? 1 - s : s, k < 0 || k > 4 ? 1 : 1 - s); } } });
  const film = (veins, side, { vertex, extra = '' }) => skins.finish(kit.clear({ color: '#000', roughness: .22, opacity: 1, side, uniforms: { ...skins.shared, ...moving, uVeins: { value: veins }, uGlass: { value: skins.glass } }, vertexHead: `${skins.VERTEX_HEAD}\n#include <ship_ribs>\nuniform float uFin; attribute vec3 aRoot; attribute vec2 aHem; varying vec2 vHem; varying float vShut;`, vertex: `vLook = vec4(1.); vSt = uv; vHem = aHem; ${vertex}`,
    head: `${skins.HEAD}\nuniform sampler2D uVeins, uGlass; uniform float uShown, uClear, uAlive; varying vec2 vHem; varying float vShut;`, surface: `#include <ship_film>\n${extra}` }), 0, .45);
  const over = { vertex: `${rising.vertex} vShut = f_; transformed.x *= 1. - smoothstep(.62, .90, f_) * smoothstep(.70, 1., uv.y); float slack = (1. - uTight) * sin(aRib.z * 3.1416) * f_; transformed -= objectNormal * slack * (.55 + .22 * sin(uTime * 7. + transformed.z * 1.7 + transformed.y * 2.1)) * smoothstep(0., .25, uv.y);` };
  const films = webs.flatMap((web, i) => [THREE.BackSide, THREE.FrontSide].map((side, order) => { const it = new THREE.Mesh(bays[i], film(web, side, over)); it.frustumCulled = false; it.renderOrder = 2 + order * 2; ship.add(kit.onClear(it)); return it; }));

  // Fins: leaves of the same membrane, one behind each rib but the first. They unroll along the hull, and beat.
  const leaf = (u, v) => [u * 6, v * 1.7], leaves = new Shape().carry('aHem', 0, 0).carry('aRoot', 0, 0, 0), veins = drawn({ kit, renderer, flat: leaf, size: 512, cell: .20, veins: grow({ flat: leaf, trunks: [[[0, .5], [.4, .5], [.98, .5]]], roll: kit.random(7), hair: .004, most: .060, food: [[.55, .16], [.26, .09]] }) }), spar = new Shape().carry('aRoot', 0, 0, 0);
  for (let i = 1; i < 6; i++) for (const side of [-1, 1]) {
    const z = PAIRS[i] + .25, start = skin(z - .3, up(z, .75), side, .20), big = [0, .86, 1, 1.02, .96, .84][i], end = add(start, [side * 2.5 * big, -1.75 * big, 5.4 * big]), line = path([start, add(blend(start, end, .36), [side * .40, -.05, -.2]), add(blend(start, end, .72), [side * .28, -.10, 0]), end]);
    leaves.carry('aRoot', ...start); spar.carry('aRoot', ...start);
    const wide = (u) => 1.0 * big * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u * .985 + .008), .74)), .85), face = unit([side * .62, .78, .1]);
    const point = (u, v) => { const p = line(u), c = v * 2 - 1, w = wide(u), go = unit(sub(line(Math.min(u + .02, 1)), line(Math.max(u - .02, 0)))), out = unit(cross(go, face)); return add(add(p, out, c * w), face, .24 * (1 - c * c) * w); };
    leaves.sheet(26, 10, point, { uv: [1, 1] });
    for (const v of [0, 1]) spar.sweep((u) => point(u, v), (u) => mix(.055, .012, u) * (v ? 1 : .6), { steps: 26, around: 7, look: [1, .5, .5, .4] });
  }
  const g = leaves.geometry, hem = g.attributes.aHem, uv = g.attributes.uv; for (let i = 0; i < hem.count; i++) hem.setXY(i, Math.min(uv.getY(i), 1 - uv.getY(i)) * .8, .5); for (const n of ['aMid', 'aShut', 'aMidOut', 'aShutOut', 'aRib']) g.setAttribute(n, g.attributes.normal);
  const beat = `vec3 off_ = transformed - aRoot; float far_ = clamp(off_.z / 5.4, 0., 1.), go_ = clamp(uFin * 1.35 - .35 * far_, 0., 1.); off_ *= vec3(mix(.12, 1., go_ * go_), mix(.3, 1., go_), mix(.25, 1., go_)); off_.x *= smoothstep(0., .5, uFin); transformed = aRoot + off_;
    float wave_ = sin(uSwim + aRoot.z * .24 - far_ * 1.9 + step(0., aRoot.x) * .35); transformed.y += wave_ * far_ * far_ * .95 * go_ + cos(uSwim + aRoot.z * .24 - far_ * 3.) * far_ * .12; transformed.x += sign(aRoot.x) * (1. - abs(wave_)) * far_ * .2;`;
  const fins = [THREE.BackSide, THREE.FrontSide].map((side) => { const it = new THREE.Mesh(g, film(veins, side, { vertex: `${beat} vShut = uFin;`, extra: 'diffuseColor.a = max(diffuseColor.a, .52 * uShown) * smoothstep(0., .2, vShut); ' })); it.frustumCulled = false; it.renderOrder = 3; ship.add(kit.onClear(it)); return it; });
  const spars = kit.casts(new THREE.Mesh(spar.geometry, skins.bone({ uniforms: moving, vertexHead: 'attribute vec3 aRoot; uniform float uFin, uSwim;', vertex: beat }))); spars.frustumCulled = false; ship.add(spars);

  // The small lights warm the air over the deck. It stands behind whoever is on the near side.
  const uWarm = { value: 0 }, haze = new Shape().sheet(60, 6, (u, v) => { const z = mix(-20, 17.5, u); return [0, deck(z) + .15 + v * 2.5, z]; }), warm = kit.onClear(new THREE.Mesh(haze.geometry, kit.clear({ glow: true, color: '#000', side: THREE.DoubleSide, uniforms: { uWarm }, head: '#include <noise>\nuniform float uWarm; varying vec2 vPlaceAt;', vertexHead: 'varying vec2 vPlaceAt;', vertex: 'vPlaceAt = uv;',
    surface: 'diffuseColor.rgb = vec3(0.); float low = exp(-vPlaceAt.y * 2.4) * smoothstep(1., .7, vPlaceAt.y) * smoothstep(0., .08, vPlaceAt.x) * smoothstep(1., .92, vPlaceAt.x); totalEmissiveRadiance = vec3(1., .36, .085) * low * uWarm * (.55 + .7 * noise(vPlace.zy * vec2(.55, 1.3) + vec2(uTime * .06, 0.)));' }))); warm.frustumCulled = false; warm.renderOrder = 1; ship.add(warm);
  // Black, and it stays black. In the end whatever lies outside her skin goes dark first, and when the last light is out nothing of what is near is left.
  const uDark = { value: 0 }, dark = kit.onClear(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), kit.shader({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uDark, uShut: skins.shared.uShut },
    vertexShader: 'varying vec2 vAt; flat varying mat4 vBack; void main() { vAt = position.xy; vBack = inverse(projectionMatrix * viewMatrix); gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `#include <shared>
      uniform float uDark, uShut; varying vec2 vAt; flat varying mat4 vBack; void main() { vec4 w = vBack * vec4(vAt, texture2D(uSceneDepth, vAt * .5 + .5).x * 2. - 1., 1.); vec3 p = (uShipBack * vec4(w.xyz / w.w, 1.)).xyz;
        float out_ = max(max(smoothstep(5.3, 5.7, abs(p.x)), smoothstep(-20., -21.5, p.z)), smoothstep(10.6, 11.2, p.y)); gl_FragColor = vec4(0., 0., 0., max(uDark, out_ * smoothstep(.55, 1., uShut))); }` })));
  dark.frustumCulled = false; dark.renderOrder = 99; ship.add(dark);

  return { update(s) {
    uDark.value = pose.ending * ease(.09, .005, s.slits); dark.visible = pose.ending > 0; uWarm.value = .30 * pose.tight * s.lamps * s.slits * s.slits * ease(.3, .9, s.eye_mode); warm.visible = uWarm.value > .002;
    const seat = (1 - ease(.05, .8, s.eye_mode)) * (1 - ease(0, 1, pose.ending));
    // From the wheel they stay down, and window.js has the pair that the eye looks out between.
    for (let i = 0; i < 6; i++) uRib.value[i] = pose.ribs[i] * (1 - seat);
    uSeat.value = seat; uTight.value = pose.tight; uSwim.value = s.swim; uFin.value = pose.fins; uClear.value = 0; uAlive.value = Math.min(Math.max(s.depth / 20, 0), 1); uShown.value = 1;
    // In the end the eye is inside, and all that is outside lies behind her skin.
    films.forEach((it, i) => { it.renderOrder = (pose.ending > 0 ? 42 : 2) + i % 2 * 2; });
    for (const it of films) it.visible = pose.fold > .22 && seat < 1; for (const it of [...fins, spars]) it.visible = pose.fins > .01;
  } };
}
