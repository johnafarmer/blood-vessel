// The few who sail her: small, dark, in long coats. They shift their weight, lean against the heel, and hold on when she moves.
import { deck } from './form.js';
import { Shape, blend, clamp, ease, mix, place } from './shape.js';

/** One figure looking to -z, feet at 0. `hands` are the two places the hands are at, `lean` tips it forward, `stride` parts the feet. */
function figure(sack, { hands, lean = .12, stride = .22, hood = true }) {
  const hip = [0, .93, .02], neck = [0, 1.47, -.05 - lean * .7], look = [.9, .2, .5, 0], chest = blend(hip, neck, .72);
  for (const [k, s] of [-1, 1].entries()) {
    const foot = [s * .13, .05, s * stride], knee = [s * .12, .50, s * stride * .35 - .07];
    sack.sweep([[s * .09, .95, 0], knee, [foot[0], .12, foot[2]]], (t) => mix(.095, .055, t), { steps: 10, around: 8, look }); sack.sweep([[foot[0], .07, foot[2] + .08], [foot[0], .06, foot[2] - .06], [foot[0], .04, foot[2] - .20]], (t) => [.055 * (1 - t * .4), .05], { steps: 6, around: 8, look });
    const shoulder = [s * .20, 1.38, neck[2] + .04], hand = hands[k], elbow = blend(shoulder, hand, .5); elbow[1] -= .13; elbow[0] += s * .09;
    sack.sweep([shoulder, elbow, hand], (t) => mix(.078, .042, t), { steps: 12, around: 8, look }); sack.lathe([[0, -.05], [.04, -.03], [.045, .02], [0, .06]], { around: 8, turn: place(hand), look });
  }
  sack.sweep([hip, chest, neck], (t) => [mix(.135, .115, t) + .03 * Math.sin(t * 3), .17 + .055 * Math.sin(t * 2.4) - .08 * ease(.8, 1, t)], { steps: 12, around: 14, look, up: [0, 0, 1] });
  // The coat: from the belt it falls open to the knees, and lifts behind.
  sack.sheet(26, 10, (u, v) => { const a = mix(.45, Math.PI * 2 - .45, u), w = mix(.16, .33, v) * (1 + .10 * Math.sin(a * 5 + v * 2) * v), back = Math.max(-Math.cos(a), 0); return [Math.sin(a) * w * 1.05, mix(1.04, .40, v) + back * v * v * .10, -Math.cos(a) * w + back * v * .16]; }, { look, flip: true });
  sack.sheet(26, 10, (u, v) => { const a = mix(.45, Math.PI * 2 - .45, u), w = mix(.15, .32, v) * (1 + .10 * Math.sin(a * 5 + v * 2) * v), back = Math.max(-Math.cos(a), 0); return [Math.sin(a) * w * 1.05, mix(1.04, .40, v) + back * v * v * .10, -Math.cos(a) * w + back * v * .16]; }, { look: [.3, 0, .5, 0] });
  const head = [0, 1.62, neck[2] - .05]; sack.lathe([[0, -.15], [.07, -.12], [.075, -.04], [.105, 0], [.115, .06], [.10, .12], [.05, .165], [0, .175]], { around: 14, turn: place(head, [.15, 0, 0]), look });
  if (hood) sack.sweep([[0, 1.44, neck[2] + .10], [0, 1.56, neck[2] + .12], [0, 1.50, neck[2] + .26], [.05, 1.36, neck[2] + .42]], (t) => mix(.12, .015, t), { steps: 12, around: 9, look });
}

/** `seat` are those the eye at the wheel must not see: the one it looks out of, and whoever stands on what only the outside has. */
const PEOPLE = [
  { at: [0, 14.86], turn: 0, seat: true, hands: [[-.40, 1.30, -.62], [.44, 1.12, -.64]], lean: .10, stride: .16 },
  { at: [-2.5, 2.2], turn: -.9, hands: [[-.26, 1.18, -.52], [.20, 1.02, -.58]], lean: .30, stride: .34 },
  { at: [2.5, .2], turn: .9, hands: [[-.20, 1.30, -.50], [.24, 1.42, -.46]], lean: .16, stride: .26 },
  { at: [-2.4, -6.4], turn: .1, hands: [[-.38, .95, -.20], [.30, 1.15, -.44]], lean: .24, stride: .40 },
  { at: [2.3, -8.0], turn: -1.9, hands: [[-.30, 1.00, -.40], [.30, .98, -.42]], lean: .34, stride: .24, hood: false },
  // One hangs in the shrouds of the fore mast, and slides down when she folds.
  { at: [-3.95, -1.0], turn: 1.35, seat: true, high: 7.6, hands: [[-.24, 1.86, -.30], [.22, 1.62, -.34]], lean: .10, stride: .20 },
];

export function create({ ship, kit, skins }) {
  const { THREE } = kit, gone = { value: 0 }, people = PEOPLE.map((who, i) => {
    const sack = new Shape(); figure(sack, who); const wind = { value: 0 };
    const cloth = skins.finish(kit.solid({ color: '#17110f', roughness: .82, side: THREE.DoubleSide, uniforms: { ...skins.shared, ...(who.seat ? { uGone: gone } : {}), uBlow: wind }, vertexHead: `${skins.VERTEX_HEAD}\nuniform float uBlow;`, vertex: 'vLook = aLook; vSt = uv; float free_ = smoothstep(1.0, .4, transformed.y) * smoothstep(.02, .25, transformed.z); transformed.z += free_ * (.10 + .08 * sin(uBlow * 6. + transformed.x * 9.)); transformed.y += free_ * .05 * sin(uBlow * 7.3 + transformed.x * 5.);',
      head: skins.HEAD, surface: 'if (gone()) discard; diffuseColor.rgb = mix(vec3(.012, .009, .010), vec3(.050, .030, .028), fbm(vPlace * vec3(9., 5., 9.))) * mix(1., .5, step(1.52, vPlace.y));' }), 0);
    const it = kit.casts(new THREE.Mesh(sack.geometry, cloth)), y = deck(who.at[1]) + (who.seat ? .13 : .04); it.position.set(who.at[0], y, who.at[1]); it.rotation.order = 'YXZ'; ship.add(it); it.userData.tiny = true; it.userData.own = !!who.seat; return { it, who, wind, turn: i * 2.4, y };
  });
  return { update(s) {
    const busy = Math.sin(clamp(s.fold) * Math.PI);
    for (const { it, who, wind, turn, y } of people) {
      const sway = s.calm ? .3 : 1, shift = Math.sin(s.time * .62 + turn) * .035 + Math.sin(s.time * 1.7 + turn * 3) * .012, c = Math.cos(who.turn), n = Math.sin(who.turn);
      // They stand upright while the deck does not.
      const roll = s.heel * .72 + shift * sway, tip = s.pitch * -.6 - busy * .22 - s.shudder * .12;
      it.rotation.set(tip * c - roll * n, -who.turn + Math.sin(s.time * .23 + turn) * .10, roll * c + tip * n); const slid = who.high ? 1 - ease(.0, .20, s.fold) : 0; it.position.y = mix(y, who.high ?? y, slid) - busy * .10 - Math.abs(shift) * .3; it.position.x = who.at[0] + (who.high ? (1 - slid) * .7 : 0); wind.value = s.time + turn;
      if (who.seat) { gone.value = 1 - ease(.25, .55, s.eye_mode); it.visible = s.eye_mode > .24; }
    }
  } };
}
