// Masts of real bones, the sails on them, the rigging, and the pennant. Where every joint is comes from `pose`.
import { LAST, cloths } from './cloth.js';
import { MASTS, cap, half, inside } from './form.js';
import { near as makeNear } from './near.js';
import { BONES } from './pose.js';
import { ropes } from './ropes.js';
import { lateen, sails, tear, wing, worn } from './sails.js';
import { Shape, add, blend, clamp, ease, mix, place } from './shape.js';

/** One mast lying in pieces: every bone from 0 up along y, with its number. `metal` adds bronze to the cords around each joint. */
export function boned(bones, { metal = null, around = 22 } = {}) {
  const bone = new Shape().carry('aBone', 0), cord = new Shape().carry('aBone', 0); metal?.carry('aBone', 0);
  bones.forEach(({ long: l, thick: r }, i) => {
    const next = bones[i + 1]?.thick ?? r * .5, w = (t) => mix(r, next, t); bone.carry('aBone', i); cord.carry('aBone', i); metal?.carry('aBone', i);
    // Waisted, with a lip at each end, and a crest down its back that ends in a small spur over the joint.
    const line = [[.86, -.035], [1.10, -.010], [1.17, .022], [1.14, .055], [1.02, .10], [.93, .18], [.875, .32], [.86, .5], [.88, .68], [.95, .82], [1.06, .905], [1.19, .955], [1.22, .985], [1.10, 1.005], [.80, 1.01]].map(([k, t]) => [w(clamp(t)) * k, t * l]);
    bone.lathe(line, { around, tile: [2.2, 1.1], look: (u, a) => [mix(.50, 1, ease(.06, .2, u) * ease(.99, .86, u)), clamp(.25 + .7 * ease(.72, .86, u) * ease(1, .9, u) + .4 * ease(.2, .1, u)), .5, .2], bulge: (a, t) => 1 + .045 * Math.cos(a * 2) + .10 * Math.pow(Math.max(Math.cos(a), 0), 9) * (1 - .5 * Math.sin(t * Math.PI)) + (i ? 0 : .06 * Math.pow(Math.max(Math.cos(a * 5), 0), 2) * (1 - t)) });
    const y = l * -.004; for (let k = 0; k < 3; k++) cord.ring(w(0) * (1.13 - Math.abs(k - 1) * .02), .034 + r * .035, { steps: 26, around: 6, tile: [.3, .14], turn: spin(y + (k - 1) * (.052 + r * .05), .05 * (k - 1)), look: [.8, 0, .5, 0] });
    if (metal) for (const [e, k, h] of [[-1, 1.18, .026], [1, 1.18, .026], [0, 1.22, .040]]) metal.ring(w(0) * k, h, { steps: 40, around: 8, tile: [.4, .2], turn: spin(y + e * .085, 0), look: (t, a) => [.95, .55 + .3 * Math.cos(a), .5, 0] });
  });
  const tip = bones.at(-1), n = bones.length - 1; bone.carry('aBone', n); bone.lathe([[tip.thick * .5, tip.long * .99], [tip.thick * .62, tip.long + .06], [tip.thick * .3, tip.long + .2], [0, tip.long + .42]], { around: 12, look: [1, .8, .5, .4] });
  return { bone, cord };
}
const spin = (y, lean) => place([0, y, 0], [Math.PI / 2 + lean, 0, 0]);

export function create(ctx) {
  const { ship, kit, skins, pose, state } = ctx, { THREE } = kit, { cloth, picture } = cloths(6), canvas = sails({ ...ctx, picture }), gone = { value: 0 };
  const own = 'if (gone()) discard;', far = [];
  BONES.forEach((bones, m) => {
    const { bone, cord } = boned(bones), uBones = { value: Array.from({ length: 17 }, () => new THREE.Vector4()) }, more = { uniforms: { uBones, uGone: gone }, own, vertexHead: '#include <ship_bones>\nattribute float aBone;', vertex: 'boned(aBone, transformed, objectNormal);' };
    for (const [shape, skin] of [[bone, skins.bone(more)], [cord, skins.cord(more)]]) { const it = kit.casts(new THREE.Mesh(shape.geometry, skin)); it.frustumCulled = false; ship.add(it); far.push(it); }
    far[far.length - 1].userData.bones = uBones.value;
  });

  // Each sail, spread out: meters from its mast, and over the sea.
  const foot = 3.1, plan = [
    { mast: 0, way: 1, low: .185, high: .835, flat: wing([.42, 7.5], [.42, 23.0], [19.4, 5.9], 1.9, 2.3), clew: [19.4, 5.9] },
    { mast: 1, way: 1, low: .30, high: .80, flat: wing([.36, 8.3], [.36, 16.6], [9.3, 8.0], .9, 1.2), clew: [9.3, 8.0] },
    { mast: 1, way: -1, low: .335, high: .735, flat: lateen([.36, 8.8], [.36, 15.4], [12.3, 8.7], [5.2, 17.7], .75), clew: [12.3, 8.7], peak: [5.2, 17.7], half: [8.3, 13.5] },
  ];
  const torn = [
    worn('min(at.y * 5., 9.)', .10) + tear(17.6, 6.75, -1, .20, 7.6, .52) + tear(18.4, 7.6, -1, .34, 3.0, .10) + tear(11.0, 9.0, -1, .7, 1.9, .16),
    worn('at.y * 4.', .12) + tear(6.6, 8.6, -.9, .5, 2.0, .20),
    worn('(1. - at.x) * 7.', .26) + worn('at.y * 5.', .12) + tear(8.7, 12.0, -1, -.05, 3.4, .30) + tear(9.7, 10.6, -1, .06, 2.3, .20) + tear(6.9, 14.9, -1, -.2, 1.5, .14),
  ];
  const pictures = [
    canvas.web({ flat: plan[0].flat, seed: 5, size: 2048, torn: torn[0], hair: .0050, most: .105, cell: .40, trunks: [[[0, .16], [.12, .30], [.34, .34], [.62, .30], [.93, .22]], [[0, .16], [.05, .36], [.13, .60], [.30, .84]], [[.01, .96], [.06, .74], [.16, .55], [.36, .52], [.60, .66]], [[0, .02], [.20, .10], [.48, .08], [.80, .04]]], food: [[1.5, .30], [.70, .20], [.33, .12]] }),
    canvas.web({ flat: plan[1].flat, seed: 9, size: 1024, torn: torn[1], hair: .0050, most: .075, cell: .34, trunks: [[[0, .10], [.20, .24], [.50, .28], [.90, .20]], [[.01, .95], [.10, .66], [.30, .52], [.62, .60]], [[0, .02], [.3, .06], [.7, .05]]], food: [[1.1, .26], [.52, .17], [.27, .10]] }),
    canvas.web({ flat: plan[2].flat, seed: 14, size: 1024, torn: torn[2], hair: .0050, most: .075, cell: .34, trunks: [[[0, .06], [.22, .16], [.55, .18], [.95, .10]], [[.02, .98], [.16, .72], [.45, .56], [.88, .46]], [[.42, 1], [.52, .84], [.74, .72], [.95, .74]]], food: [[1.1, .26], [.52, .17], [.27, .10]] }),
  ];
  // How far the sails swing to a side, the lee, and how full they stand.
  let lee = -1, swing = .1, across = 0, begun = false; const wind = [0, 0, 0];
  const out = (sail, x, y) => { const { mast, way } = sail, set = pose.set * mix(.34, 1, ease(0, .85, state.sail)), a = (way > 0 ? across : lee * swing) * (way > 0 && mast ? .55 : 1), d = x * mix(.10, 1, set), base = pose.on(mast, clamp((y - foot) / MASTS[mast].high), 0); return [Math.sin(a) * d, mix(base[1], y + Math.abs(a) * x * .03, ease(0, .4, set)), base[2] - way * Math.cos(a) * d]; };
  const all = plan.map((sail, i) => {
    const { mast, way, low, high, flat } = sail, N = LAST;
    const it = cloth({ flat, ease: 1.045, soft: .10, heavy: 1.6, hold(p, held) {
      const put = (u, v, at) => { const k = it.spot(u, v); held[k] = 1; p.set(at, k * 3); };
      for (let j = 0; j <= N; j++) put(0, j, pose.on(mast, mix(low, high, j / N) * mix(1, .9, 1 - pose.set), .36 * way));
      const clew = out(sail, ...sail.clew);
      if (sail.peak) { const a = pose.on(mast, high, -.36), b = out(sail, ...sail.peak); for (let k = 1; k <= N; k++) { const t = k / N, q = blend(a, b, t); q[1] += Math.sin(t * Math.PI) * -.18; put(k, N, q); } put(N, 0, clew); put(N, N / 2, out(sail, ...sail.half)); }
      else {
        // Its leading edge hangs on a stay that gives a little to the lee.
        for (let j = 0; j <= N; j++) put(N, j, add(clew, [0, j / N * .5, way * j / N * .1]));
        for (let k = 1; k < N; k++) { const u = k / N, q = out(sail, ...flat(u, 1)); q[0] += lee * Math.sin(u * Math.PI) * (.55 + .06 * Math.sin(state.time * 2.3 + u * 7)) * pose.set; put(k, N, blend(q, pose.on(mast, mix(low, high, 1 - u * .6), .4), ease(.75, .1, pose.set))); }
      }
    } });
    it.gust = .32; it.start((u, v) => { const [x, y] = flat(u, v), q = out(sail, x, y); return [q[0] + lee * Math.sin(u * 3.14) * Math.sin(v * 3.14) * .8, q[1], q[2]]; });
    return { it, sail, mesh: canvas.hang(it.row, pictures[i], { gone, wide: [[19, 14], [9, 8.6], [12, 9]][i] }) };
  });

  // The pennant: long, black, forked.
  const flat = (u, v) => [u * 27, (v - .5) * mix(2.5, 3.6, u)], flag = cloth({ flat, ease: 1, soft: .05, heavy: .30, rounds: 9, still: .992, drag: .55, hold(p, held) { for (let j = 0; j <= LAST; j++) { const k = flag.spot(0, j); held[k] = 1; const q = pose.on(0, .990 - (1 - j / LAST) * .104, -.05); p.set(q, k * 3); } } });
  flag.gust = 1.1; flag.rough = 2.2;
  // It begins the way the wind goes. A pennant that began against it could stand there, balanced, for a long time.
  let went = 0; const fly = (rel) => { went = rel; flag.start((u, v) => { const q = pose.on(0, .96 + v * .03), far = u * 25; return [q[0] + Math.sin(rel) * far + Math.cos(rel) * Math.sin(u * 7) * .5, q[1] + (v - .5) * 2.6, q[2] - Math.cos(rel) * far + Math.sin(rel) * Math.sin(u * 7) * .5]; }); };
  const banner = canvas.hang(flag.row, canvas.web({ flat, seed: 3, size: 1024, trunks: [[[0, .3], [.5, .3]], [[0, .7], [.5, .7]]], food: [[1.4, .4]], hair: .004, most: .02, cell: 0,
    torn: 'float s = p.y + sin(p.x * .55) * .10 * at.x, split = smoothstep(.36, 1., at.x), mid = .92 * pow(split, .8), tail = mix(1.02, .62, smoothstep(0., .40, at.x)) * (1. - split) + split * mix(.50, .0, pow(split, 1.5)); float gap = abs(abs(s) - mid) - tail; if (at.x < .40) gap = abs(s) - mix(1.12, .62 , smoothstep(0., .40, at.x)); whole = min(whole, smoothstep(.02, -.03, gap + pow(noise(p * vec2(1.3, 5.)), 3.) * .30 + noise(p * vec2(6., 14.)) * .04));' }),
  { gone, stain: false, material: ({ uniforms, ...more }) => kit.solid({ color: '#0b0709', roughness: .82, side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { ...skins.shared, ...uniforms }, vertexHead: `${skins.VERTEX_HEAD}\n${more.vertexHead}`, vertex: `vLook = vec4(1.); vSt = uv; ${more.vertex}`, head: `${skins.HEAD}\n${more.head}`,
    surface: `${own}\nvec4 web = texture2D(uVeins, vSt); float there = clamp((web.a - .5) / max(fwidth(web.a), .02) + .5, 0., 1.); if (there < .04) discard; diffuseColor.a = there; diffuseColor.rgb = mix(vec3(.010, .006, .008), vec3(.045, .020, .024), web.b * noise(vSt * vec2(40., 160.)));` }) });
  kit.casts(banner); for (const { mesh } of all) mesh.castShadow = false;

  const cords = ropes({ ship, kit, material: skins.cord, most: 420, uniforms: { uGone: gone }, own }), spars = ropes({ ship, kit, material: skins.bone, most: 40, steps: 12, around: 10, tile: '2.', bony: true, uniforms: { uGone: gone }, own });
  const near = makeNear({ ...ctx, cloth, canvas, boned });

  /** The rigging, all of it, anew: its ends move with the masts and the sails. */
  function rig() {
    const reel = ease(.0, .21, pose.fold), thick = (1 - ease(.20, .27, pose.fold)), at = (m, h) => pose.on(m, h);
    cords.begin(); spars.begin();
    if (thick > 0) {
      // Lines are wound in at the rail: the upper end comes down to it.
      const run = (a, b, r = .024, hang = 0) => cords.add(reel ? blend(a, b, reel) : a, b, r * thick, hang + Math.sin(reel * 3.14) * 1.1), rail = (z, side) => [side * (half(z, 1) - .10), cap(z) + .05, z];
      for (const side of [-1, 1]) for (const [m, h, feet, pull] of [[0, .775, [-1.7, -.5, .7, 1.9], .10], [1, .70, [9.6, 10.6, 11.6], .06]]) {
        const top = at(m, h), low = feet.map((z) => rail(z, side)); low.forEach((q, i) => { run(add(top, [side * .12, 0, .12 * i]), q, .034); cords.add(add(q, [0, .02, 0]), blend(q, top, .035), .062 * thick, 0, .045 * thick); });
        if (!pose.far) for (let y = .07; y < .93; y += .048) { const a = blend(low[0], top, y), b = blend(low.at(-1), top, y); if (y < 1 - reel * 1.3) cords.add(a, b, .0165 * thick, pull * (1 - y) * .5); }
      }
      for (const side of [-1, 1]) {
        run(at(0, .93), rail(5.2, side), .026); run(at(0, .93), rail(7.6, side), .026); run(at(0, .875), rail(6.4, side), .022); run(at(1, .95), rail(17.4, side), .022); run(at(1, .90), rail(14.6, side), .022);
        run(at(0, .60), rail(-9, side), .018, .4);
      }
      run(at(1, .97), at(0, .80), .022, .5); run(at(1, .80), at(0, .40), .020, .6); run(at(0, .97), [0, cap(-22) + .3, -22.1], .026, .1);
    }
    const [head, stay, aft] = all, set = pose.set;
    if (set > .03) {
      const edge = (it, v, from, to, r, by = 2) => { for (let u = from; u < to; u += by) cords.add(it.at(u / LAST, v), it.at(Math.min(u + by, to) / LAST, v), r); };
      edge(head.it, 1, 0, LAST, .036); edge(stay.it, 1, 0, LAST, .030); edge(head.it, 0, 0, LAST, .016); edge(stay.it, 0, 0, LAST, .015); edge(aft.it, 0, 0, LAST, .016);
      for (const { it, sail } of all) for (let v = 0; v <= LAST; v += 4) cords.add(it.at(0, v / LAST), pose.on(sail.mast, mix(sail.low, sail.high, v / LAST)), .03);
      // Sheets, from each clew to the rail.
      const clew = head.it.at(1, 0), c = aft.it.at(1, 0), b = stay.it.at(1, 0); for (const side of [-1, 1]) { cords.add(clew, [side * .5, cap(-21) + .2, -21.4], .022, .1); cords.add(c, [side * 2.4, cap(21) + .85, 21.4], .022, .15); cords.add(b, [side * (inside(-1) - .1), cap(-1) + .1, -.6], .020, .3); }
      // The spars: jointed like fingers.
      const finger = (a, b, n, r0, r1, bend) => { for (let i = 0; i < n; i++) { const t = i / n, e = (i + 1) / n, q = (k) => { const p = blend(a, b, k); p[1] += Math.sin(k * Math.PI) * bend; return p; }; spars.add(q(t), q(e), mix(r0, r1, t), 0, mix(r0, r1, e)); cords.add(q(e - .012), q(Math.min(e + .012, 1)), mix(r0, r1, e) * 1.12); } };
      const throat = pose.on(1, aft.sail.high + .005, .55), peak = add(out(aft.sail, ...aft.sail.peak), [0, .10, .3]); finger(throat, peak, 6, .17, .07, .12);
      const q = (u) => add(aft.it.at(u, .5), [lee * -.05, 0, 0]); for (let k = 0; k < 5; k++) { spars.add(q(k / 5), q((k + 1) / 5), .095 - k * .012, 0, .085 - k * .012); cords.add(blend(q(k / 5), q((k + 1) / 5), .96), blend(q(Math.min(k + 1, 5) / 5), q(k / 5), .04), .10 - k * .012); }
      if (thick > 0) { const top = at(1, .93); cords.add(top, blend(throat, peak, .55), .018); cords.add(top, blend(throat, peak, .98), .018); cords.add(peak, out(aft.sail, ...aft.sail.half), .018); cords.add(out(aft.sail, ...aft.sail.half), c, .018); }
    }
    // The spur at the head of the fore mast, where its halyards run.
    if (pose.fold < .6) { const a = pose.on(0, .885, .1), k = 1 - ease(.1, .3, pose.fold); spars.add(a, add(pose.on(0, .90, -1.35 * k), [0, .15 * k, 0]), .15, 0, .05); const b = pose.on(1, .86, 0); spars.add(b, add(pose.on(1, .87, -.7 * k), [0, .1 * k, 0]), .08, 0, .03); }
    cords.end(); spars.end();
  }

  return {
    update(s, dt) {
      const wheel = s.eye_mode < .5, blow = Math.hypot(...s.wind), rel = Math.atan2(s.wind[0], -s.wind[1]) - s.heading, run = Math.cos(rel), side = Math.abs(Math.sin(rel)) < .08 ? Math.sign(lee) || -1 : Math.sign(Math.sin(rel)), slow = begun ? 1 - Math.exp(-dt * .9) : 1;
      lee += (side - lee) * slow; swing += (mix(.13, .80, ease(-.2, .95, run)) - swing) * slow; across += ((run > .62 ? -side : side) * mix(.07, .70, ease(.1, .95, run)) - across) * slow;
      // From the wheel the masts of the picture stand elsewhere. There, once she folds, only the spine they make is seen, as it comes up in its trough.
      gone.value = wheel && pose.fold < .45 ? 1 - ease(.03, .30, s.eye_mode) : 0; const seen = gone.value < 1;
      for (const it of far) it.visible = seen;
      const sink = wheel ? 1.4 * (1 - ease(.45, .74, pose.fold)) : 0;
      if (wheel && pose.fold >= .45) { pose.lie(); }
      far.filter((it) => it.userData.bones).forEach((it, m) => it.userData.bones.forEach((b, i) => { const k = Math.min(i, BONES[m].length) * 4, o = pose.masts[m]; b.set(o[k] - sink, o[k + 1], o[k + 2], o[k + 3]); }));
      const sailing = seen && pose.set > .015 && pose.fold < .45;
      for (const { it, sail, mesh } of all) {
        mesh.visible = sailing; mesh.userData.cast.visible = sailing; if (!sailing) continue;
        const a = (sail.way > 0 ? across : lee * swing), press = Math.max(blow, 4) * .62, square = [Math.cos(a), 0, Math.sin(a) * sail.way];
        // It always finds wind: the part of it that meets the cloth never falls below a third.
        const meets = Math.sin(rel) * square[0] + -Math.cos(rel) * square[2], full = Math.sign(meets || lee) * Math.max(Math.abs(meets), .55);
        wind[0] = square[0] * full * press; wind[1] = .5; wind[2] = square[2] * full * press; it.wind = [wind[0] + Math.sin(rel) * press * .3, wind[1], wind[2] - Math.cos(rel) * press * .3];
        it.gust = .28 + (1 - pose.set) * 1.4 + (1 - s.sail) * .5 + s.storm * .5; it.draw = mix(.30, 1, pose.set * mix(.5, 1, ease(0, .85, s.sail))); it.step(begun ? dt : .016, s.time);
        if (!begun) for (let i = 0; i < 70; i++) it.step(.0333, s.time - (70 - i) * .0333); it.show();
      }
      banner.visible = seen && pose.fold < .30;
      const turned = Math.abs(Math.atan2(Math.sin(rel - went), Math.cos(rel - went))); if (!begun || turned > .8) fly(rel); went = rel;
      // In the title it flies higher, clear of the moon.
      if (banner.visible) { const w = Math.max(blow, 5) * 2.4; flag.wind = [Math.sin(rel) * w, s.title ? 7 : 1.1, -Math.cos(rel) * w]; if (!begun) for (let i = 0; i < 90; i++) flag.step(.0333, s.time - (90 - i) * .0333); flag.step(dt, s.time); flag.show(); }
      if (seen) rig(); cords.mesh.visible = spars.mesh.visible = seen && pose.fold < .6;
      near.update(s, dt); begun ||= sailing;
    },
    before() { canvas.before(); },
    fresh() { begun = false; near.fresh(); },
  };
}
