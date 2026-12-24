// The rig as the one at the wheel sees it: a mast to port with its shrouds, and the glowing undersides of two sails in the upper corners. Only the view from the wheel has it.
import { RISE, RISING, cap, half } from './form.js';
import { LAST } from './cloth.js';
import { ropes } from './ropes.js';
import { worn } from './sails.js';
import { skinned, taller, window_ } from './window.js';
import { Shape, add, blend, clamp, ease, mix } from './shape.js';

const MAST = [-5.55, 4.6, 10.35], N = 13, LEAN = .545;

export function near({ ship, kit, skins, pose, state, cloth, canvas, boned }) {
  const { THREE } = kit, gone = { value: 0 }, spent = { value: 0 }, uTorn = { value: 0 }, own = 'if (gone()) discard;', bones = Array.from({ length: N }, (_, i) => ({ long: 1.36 - i * .03, thick: .285 - i * .010 }));
  const metal = new Shape(), { bone, cord } = boned(bones, { metal, around: 40 }), uBones = { value: Array.from({ length: 17 }, () => new THREE.Vector4()) }, more = { uniforms: { uBones, uGone: gone }, own, vertexHead: '#include <ship_bones>\nattribute float aBone;', vertex: 'boned(aBone, transformed, objectNormal);' };
  // It bends in a plane that lies across her.
  const mast = new THREE.Group(); mast.position.set(...MAST); mast.rotation.y = -Math.PI / 2 - .10; ship.add(mast);
  for (const [shape, skin] of [[bone, skins.bone({ ...more, roughness: .3 })], [cord, skins.cord(more)], [metal, skins.bronze(more)]]) { const it = kit.casts(new THREE.Mesh(shape.geometry, skin)); it.frustumCulled = false; mast.add(it); }

  // Four corners each: the foot from outside to the middle, and the spar over it.
  const places = [
    { a: [-6.6, 8.35, 9.2], b: [.10, 11.35, 7.6], c: [-7.6, 17.2, 11.6], d: [-1.0, 19.6, 9.4], seed: 21, wide: 7.6, high: 9.6 },
    { a: [6.35, 8.10, 9.2], b: [1.35, 11.2, 7.8], c: [8.2, 16.6, 11.4], d: [2.2, 19.4, 9.6], seed: 34, wide: 6.6, high: 9.6 },
  ];
  // Less sail draws them up under their spars, and they flap. When she folds they only fall slack, and wait for the ribs.
  const set = () => mix(.42, 1, ease(0, .75, state.sail));
  // As the coast breaks loose a gust takes them. They snap up and out, flog, and are hauled in, pull by pull, to the mast and the shrouds. From then on only torn edges are left in the corners
  // and the sky between them is open. `taken` is how far that is, `wild` how hard they flog.
  let taken = 0, wild = 0;
  const gust = (s) => {
    const t = s.beat < RISE ? -1 : s.beat > RISE ? 99 : s.beat_part * RISING;
    taken = .62 * ease(0, .75, t) + .14 * ease(1.3, 1.9, t) + .13 * ease(2.2, 2.8, t) + .11 * ease(3.1, 3.8, t); wild = ease(0, .25, t) * (1 - .82 * ease(2.6, 4.4, t));
  };
  /** Where the four corners are once they are hauled in, outside of everything between an eighth and seven eighths of the picture. */
  const IN = { a: [6.5, 9.0, 9.4], b: [4.62, 10.05, 9.0], c: [8.4, 17.0, 11.6], d: [5.4, 17.6, 10.4] }, OPEN = .69;
  const all = places.map((q, i) => {
    const side = i ? 1 : -1, own_ = { catch: 0, tall: 1, time: 0 };
    const hauled = (p, k) => { if (taken <= 0) return p; const [x, y, z] = taller(IN[k], own_.tall), t = own_.time * (k === 'b' ? 1 : .8) + i * 2, far = wild * (k === 'b' ? 1 : .5) * (k === 'c' || k === 'd' ? .1 : 1); return add(blend(p, [side * x, y, z], taken), [side * far * (.35 + .35 * Math.sin(t * 19)), far * (.35 * Math.sin(t * 23.7) + .22 * Math.sin(t * 11.3)), far * .5 * Math.sin(t * 16.1)]); };
    const flat = (u, v) => [u * q.wide, v * q.high - Math.sin(u * Math.PI) * .35 * (1 - v)], corner = (k) => { const up = 1 - set(), to = k === 'a' ? q.c : q.d, p = blend(q[k], add(to, [0, -.4, 0]), up); p[0] *= 1 + up * .25; return hauled(p, k); };
    q.at = (k) => hauled(q[k], k);
    const it = cloth({ flat, ease: 1.05, soft: .10, heavy: 1.2, hold(p, held) {
      // While she folds, the ribs take it off its spar and draw it over themselves: its edges run to where the window has them, and at last all of it lies there.
      const c = own_.catch, put = (u, v, at) => { const k = it.spot(u, v); held[k] = 1; p.set(at, k * 3); }, there = (u, v) => taller(skinned(side, i ? 1 - u : u, v), own_.tall), to = (u, v, at) => (c > 0 ? blend(at, there(u, v), c) : at);
      for (let u = 0; u <= LAST; u++) { const t = u / LAST, at = blend(hauled(q.c, 'c'), hauled(q.d, 'd'), t); at[1] += Math.sin(t * Math.PI) * .2; put(u, LAST, to(i ? 1 - t : t, 1, at)); }
      put(0, 0, to(i ? 1 : 0, 0, corner('a'))); put(LAST, 0, to(i ? 0 : 1, 0, corner('b')));
      // The lines around it hold every fold on its side.
      if (taken > 0 && c < 1) for (let k = 0; k < held.length; k++) { const z = p[k * 3 + 2], off = OPEN * (15 - z) - side * p[k * 3]; if (off > 0) p[k * 3] += side * off * taken * (1 - c); }
      if (c <= 0) return; const edges = c * .62, all_ = c > .5 ? Math.pow((c - .5) * 2, 3) * .45 : 0;
      for (let v = 0; v < LAST; v++) for (let u = 0; u <= LAST; u++) { const rim = Math.min(u, LAST - u, v), k = Math.max(edges * Math.pow(.58, rim), all_); if (k <= .002) continue; const a = it.spot(u, v) * 3, t = i ? 1 - u / LAST : u / LAST, w = there(t, v / LAST); for (let n = 0; n < 3; n++) p[a + n] += (w[n] - p[a + n]) * k; }
    } });
    it.gust = .22; it.start((u, v) => blend(blend(q.a, q.b, u), blend(q.c, q.d, u), v));
    const web = canvas.web({ flat, seed: q.seed, size: 2048, hair: .0028, most: .088, cell: .22, torn: worn('at.y * 9.', .05), trunks: i ? [[[.99, .60], [.70, .36], [.40, .22], [.04, .16]], [[1, .28], [.80, .16], [.58, .08], [.34, .03]], [[.86, 1], [.62, .62], [.30, .44], [.02, .40]], [[.40, 1], [.30, .80], [.02, .66]]] : [[[.01, .60], [.30, .36], [.60, .22], [.96, .16]], [[0, .28], [.20, .16], [.42, .08], [.66, .03]], [[.14, 1], [.38, .62], [.70, .44], [.98, .40]], [[.60, 1], [.70, .80], [.98, .66]]], food: [[.95, .20], [.42, .12], [.19, .07]] });
    return { it, q, web, own_, mesh: canvas.hang(it.row, web, { gone: spent, torn: uTorn, wide: [q.wide, q.high] }) };
  });
  const pane = window_({ ship, kit, skins, pose, webs: all.map((q) => q.web), wide: places.map((q) => [q.wide, q.high]) });
  const cords = ropes({ ship, kit, material: skins.cord, most: 90, steps: 26, around: 9, tile: '.34', wraps: '1.', uniforms: { uGone: gone }, own }), spars = ropes({ ship, kit, material: skins.bone, most: 16, steps: 14, around: 14, tile: '2.', bony: true, uniforms: { uGone: gone }, own });

  let begun = false;
  return { fresh() { begun = false; }, update(s, dt) {
    gust(s); uTorn.value = taken * (1 - ease(.2, .6, pose.fold)); const f = pose.fold, seen = s.eye_mode < .42 && f < .90, hangs = s.eye_mode < .42 && f < .62; pane.update(s); gone.value = ease(.12, .40, s.eye_mode); spent.value = Math.max(gone.value, ease(.76, .88, f));
    mast.visible = hangs; for (const { mesh } of all) mesh.visible = mesh.userData.cast.visible = seen; cords.mesh.visible = spars.mesh.visible = seen && f < .5; if (!seen) return;
    // Bone by bone it bends away over the side.
    let y = 0, z = 0; for (let i = 0; i <= N; i++) { const h = i / (N - 1), go = ease(.10 + .18 * (1 - h), .42 + .18 * (1 - h), f), a = mix(mix(LEAN, .09, taken) + wild * .05 * Math.sin(s.time * 9 + h * 2) + .02 * Math.sin(s.time * .8) * h + .03 * Math.sin(h * 3), -1.75, go), l = bones[Math.min(i, N - 1)].long; uBones.value[i].set(y, z, a, 1); y += Math.cos(a) * l; z -= Math.sin(a) * l; }
    const blow = Math.max(Math.hypot(...s.wind), 4) * .62, rel = Math.atan2(s.wind[0], -s.wind[1]) - s.heading;
    all.forEach(({ it, own_ }) => {
      own_.catch = ease(.20, .66, f); const slack = ease(0, .16, f) * (1 - own_.catch); own_.tall = pane.tall(); it.wind = [Math.sin(rel) * blow * .4, blow * .65 * (1 - slack * .7) * (1 + wild * 1.2), -Math.cos(rel) * blow * .4 - blow * .55]; it.gust = .24 + (1 - set()) * 1.3 + s.storm * .4; it.draw = mix(mix(.4, 1, set()) * (1 + slack * .10), .92, own_.catch); it.draw *= mix(1, .74, taken * (1 - own_.catch)); own_.time = s.time; it.rough = 1 + wild * 1.5; it.gust += slack * 1.1 + wild * 2.2; it.gust *= 1 - own_.catch * .8; for (let k = 0; k < 3; k++) it.wind[k] *= 1 - own_.catch * .85;
      if (!begun) for (let i = 0; i < 70; i++) it.step(.0333, s.time - (70 - i) * .0333); it.step(dt, s.time); it.show();
    });
    begun = true;
    const thick = 1 - ease(.16, .28, f), reel = ease(0, .20, f), on = (h) => { const x = Math.min(h * N, N - .001), i = Math.floor(x), b = uBones.value[i], l = bones[i].long * (x - i), v = new THREE.Vector3(0, b.x + Math.cos(b.z) * l, b.y - Math.sin(b.z) * l).applyEuler(mast.rotation).add(mast.position); return [v.x, v.y, v.z]; };
    cords.begin(); spars.begin();
    const run = (a, b, r, hang = 0) => cords.add(reel ? blend(a, b, reel) : a, b, r * thick, hang + Math.sin(reel * 3.14) * .8 + s.shudder * Math.sin(s.time * 37 + a[2] * 9) * .05), rail = (z, side) => [side * (half(z, 1) - .14), cap(z) + .10, z], tie = (a, b, t, r) => { const p = blend(reel ? blend(a, b, reel) : a, b, t), e = blend(p, b, .035); cords.add(p, e, r * thick, 0, r * .8 * thick); };
    if (thick > 0) {
      // Shrouds to port, from the rail up past the mast.
      [[9.9, .60, .030], [9.35, .66, .034], [8.65, .72, .030], [7.6, .80, .036], [7.2, .84, .030]].forEach(([z, h, r], i) => { const a = add(on(h), [(.1 + i * .12) * (1 - .9 * taken), 0, -.15 * i]), b = rail(z, -1); run(a, b, r, .02); if (i % 2) { tie(a, b, .72, .055); tie(a, b, .755, .046); } });
      // To starboard they come down from the clew of the other sail.
      const foot = (it, u) => blend(it.at(u, 0), it.at(u, .1875), taken), c = foot(all[1].it, 0), m = foot(all[1].it, .52); run(foot(all[1].it, .86), rail(8.4, 1), .034); run(m, rail(8.3, 1), .032); run(blend(c, m, .4), rail(8.2, 1), .028); run(c, rail(8.6, 1), .034); tie(m, rail(8.3, 1), .86, .062); tie(m, rail(8.3, 1), .90, .05);
      const l = foot(all[0].it, 0); run(l, rail(9.7, -1), .024);
      // The lines that haul them in go around each bundle, and up.
      if (taken > .05) all.forEach(({ it, q }, i) => { const inner = i ? 0 : 1; for (const v of [.25, .4375, .625]) { const p = it.at(inner, v), e = it.at(.5, v), o = it.at(1 - inner, v); cords.add(p, e, .017 * taken, .05); cords.add(e, o, .017 * taken, .05); cords.add(o, [q.c[0] * 1.05, q.c[1], q.c[2]], .015 * taken, .1); } });
    }
    for (const { it, q } of all) { for (let u = 0; u < LAST; u += 2) cords.add(it.at(u / LAST, 0), it.at((u + 2) / LAST, 0), .0135 * (1 - taken)); if (thick <= 0) continue; for (let k = 0; k < 5; k++) { const p = (t) => { const at = blend(q.at('c'), q.at('d'), t); at[1] += Math.sin(t * Math.PI) * .2 + .08; return at; }; spars.add(p(k / 5), p((k + 1) / 5), .13 * thick, 0, .12 * thick); } }
    cords.end(); spars.end();
  } };
}
