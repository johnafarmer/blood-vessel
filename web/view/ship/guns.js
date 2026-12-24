// The two harpoon guns: a turned mount with a yoke, a barrel in rings, and the barbed harpoon that shows while one is loaded.
import { cap } from './form.js';
import { GUN } from './lights.js';
import { Shape, TURN, ease, place, stand, sub, long, mix } from './shape.js';

const HIGH = 5.2, BIG = 1.55;
/** Turned around the way the barrel points, -z. Heights run forward from the pin the gun swings on. */
const FORWARD = place([0, .16, 0], [-Math.PI / 2, 0, 0]);

export function create({ ship, kit, skins }) {
  const { THREE } = kit, foot = new Shape(), yoke = new Shape(), body = new Shape(), spike = new Shape(), base = (cap(GUN.z) + .09 - HIGH) / BIG;
  const bar = (shape, a, b, r, look = [.85, .45, .5, 0]) => { const l = long(sub(b, a)); return shape.lathe([[0, 0], [r * 1.5, 0], [r * 1.5, .03], [r, .07], [r * .8, l / 2], [r, l - .07], [r * 1.5, l - .03], [r * 1.5, l], [0, l]], { around: 8, turn: stand(a, sub(b, a)), look }); };
  foot.lathe([[.62, 0], [.62, .06], [.50, .10], [.42, .12], [.40, .20], [.30, .24], [.22, .30], [.20, .42], [.26, .46], [.26, .52], [0, .52]], { around: 28, turn: place([0, base, 0]), look: (u) => [.6 + .4 * u, .45, .5, 0] });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TURN + .3; bar(foot, [Math.sin(a) * .56, base + .04, Math.cos(a) * .56], [Math.sin(a) * .20, base + .46, Math.cos(a) * .20], .028); }
  // The yoke turns with the gun, but does not tip.
  for (const s of [-1, 1]) {
    yoke.sweep([[s * .08, -.30, .02], [s * .27, -.22, .10], [s * .33, -.02, .06], [s * .30, .17, 0]], (t) => [.055 + .03 * Math.sin(t * 3), .038], { steps: 14, around: 8, up: [0, 0, 1], look: [.85, .5, .5, 0] });
    for (const z of [-.34, .36]) bar(yoke, [s * .20, -.32, z], [s * .29, .10, z * .15], .024);
    yoke.lathe([[0, 0], [.10, 0], [.115, .03], [.08, .07], [.05, .10], [0, .11]], { around: 14, turn: place([s * .28, .16, 0], [0, 0, -s * Math.PI / 2]), look: [.95, .8, .5, 0] });
  }
  yoke.ring(.36, .035, { turn: place([0, -.31, 0], [Math.PI / 2, 0, 0]), steps: 30, look: [.8, .5, .5, 0] });
  // Breech, barrel, rings.
  const worn = (u, a) => [1, .25 + .35 * Math.max(Math.cos(a - Math.PI), 0), .5, 0];
  body.lathe([[0, -1.06], [.055, -1.06], [.06, -1.10], [.10, -1.10], [.105, -1.02], [.155, -1.0], [.17, -.94], [.17, -.86], [.215, -.84], [.225, -.76], [.215, -.68], [.18, -.66], [.185, -.34], [.215, -.32], [.22, -.24], [.185, -.22], [.18, .22], [.20, .24], [.20, .32], [.155, .36], [.145, .72], [.165, .74], [.165, .80], [.125, .83], [.104, 1.42], [.128, 1.44], [.128, 1.51], [.092, 1.54], [.080, 2.10], [.106, 2.12], [.110, 2.20], [.052, 2.22], [.05, 1.95]], { around: 26, turn: FORWARD, tile: [.6, .5], look: worn });
  body.block([.13, .10, .46], { turn: place([0, .39, .02]), look: [1, .6, .5, 0] }); body.lathe([[.0, -.2], [.035, -.2], [.045, -.1], [.035, .2], [.05, .24], [0, .25]], { around: 10, turn: place([0, .46, .02], [-Math.PI / 2, 0, 0]), look: [1, .8, .5, 0] });
  for (const s of [-1, 1]) {
    // Handles bend back and meet behind the breech, and two springs lie along the barrel.
    body.sweep([[s * .17, .12, .62], [s * .30, .05, .85], [s * .31, -.06, 1.20], [s * .20, -.10, 1.42], [s * .02, -.08, 1.48]], () => .024, { steps: 22, around: 7, look: [1, .8, .5, 0] });
    body.sweep((t) => { const a = t * 11 * TURN; return [s * .205 + Math.cos(a) * .035, .16 + Math.sin(a) * .035, mix(.25, -.72, t)]; }, () => .011, { steps: 110, around: 5, look: [.9, .7, .5, 0] });
    body.sweep([[s * .16, .10, -.30], [s * .13, .0, -.75], [s * .07, .06, -1.28]], () => .026, { steps: 10, around: 6, look: [.9, .5, .5, 0] });
  }
  for (const y of [-.50, .05, .50]) for (let i = 0; i < 8; i++) { const a = i / 8 * TURN; body.lathe([[0, 0], [.018, 0], [.016, .014], [0, .02]], { around: 6, turn: place([Math.sin(a) * .18, .16 + Math.cos(a) * .18, -y], [0, 0, -a]), look: [1, .8, .5, 0] }); }
  spike.lathe([[.0, 1.2], [.046, 1.2], [.042, 3.02], [.056, 3.04], [.056, 3.10], [.032, 3.13], [.115, 3.24], [.066, 3.48], [0, 3.95]], { around: 10, turn: FORWARD, tile: [.6, .3], look: [1, .7, .5, 0], bulge: (a, t) => (t > .6 && t < .95 ? 1 - .35 * Math.abs(Math.sin(a)) : 1) });
  for (const s of [-1, 1]) spike.sweep([[s * .03, .16, -3.46], [s * .13, .16, -3.24], [s * .22, .16, -2.94]], (t) => .034 * (1 - t) + .004, { steps: 6, around: 6, look: [1, .8, .5, 0] });

  const metal = skins.bronze(), bright = skins.bronze({ surface: 'float tip_ = smoothstep(2.9, 3.2, -vPlace.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .74, .60), tip_ * .9); roughnessFactor = mix(roughnessFactor, .20, tip_); totalEmissiveRadiance += tip_ * diffuseColor.rgb * skyAround(vWorld, vec3(0., 1., 0.)) * .25;' }), shapes = [foot, yoke, body, spike].map((s) => s.geometry);
  const guns = [-1, 1].map((side) => {
    const [stand_, turning, tipping, bolt] = shapes.map((g, k) => kit.casts(new THREE.Mesh(g, k === 3 ? bright : metal))); stand_.position.set(side * GUN.x, HIGH, GUN.z); stand_.scale.setScalar(BIG);
    stand_.add(turning); turning.add(tipping); tipping.add(bolt); ship.add(stand_); return { turning, tipping, bolt };
  });
  return { update(s) { const rest = ease(.3, .9, s.eye_mode) * ease(.05, .35, s.fold), low = mix(-.6, -.16, ease(.3, .9, s.eye_mode)); guns.forEach(({ turning, tipping, bolt }, i) => { const g = s.guns[i], kick = g.recoil * g.recoil; 
    // Seen from outside nobody aims: on the sea they stay over the rail, and while she is shut they lie along the deck, inside her skin.
    turning.rotation.y = -g.yaw * (1 - rest); tipping.rotation.x = mix(Math.max(g.pitch, low), .03, rest) + kick * .10; tipping.position.z = kick * .42; bolt.visible = g.loaded > .55; bolt.position.z = (1 - Math.min((g.loaded - .55) / .4, 1)) * .8; }); } };
}
