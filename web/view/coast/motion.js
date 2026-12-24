// How the two sides of the coast move. Each side turns about the tip of its hook, grows a little as it comes up, and everything hung on it goes along.
// What joins them behind the strait follows its own, slower way, and the skin between is blended from all three.

/** The tips where they stand in the morning, and how the hooks themselves bow as they lean in: from what height, up to where, and how far the tip goes over.
    Where the second is 0 the first is a part of the way along the hook instead, and the tip stays as high as it was. */
export const TIPS = { left: [-122, 322, -2650], right: [388, 116, -2560], back: [0, -40, -3420] };
/** The part of the last beat at which the tips meet: `close` is .62 then, see closing() in coast.blood. */
export const MEET = .554;
export const BOW = { left: [.34, 0, 190], right: [14, 116, -96] };

export function motion({ THREE }) {
  const matrix = () => new THREE.Matrix4(), it = { left: matrix(), right: matrix(), back: matrix(), tip: 0, met: 0 };
  const to = new THREE.Vector3(), turn = new THREE.Quaternion(), euler = new THREE.Euler(), size = new THREE.Vector3(), off = matrix(), ease = THREE.MathUtils.smoothstep, mix = THREE.MathUtils.lerp;
  function set(m, tip, at, [x, y, z], big) {
    off.makeTranslation(-tip[0], -tip[1], -tip[2]);
    m.compose(to.set(...at), turn.setFromEuler(euler.set(x, y, z)), size.setScalar(big)).multiply(off);
  }
  const bowed = ([x, y, z], [, high, over], l) => [x + over * l, y - (high ? Math.abs(over) * .22 * l : 0), z];
  it.update = (s) => {
    const { change: c, rise: r, lean: l, close: k } = s;
    // It never quite stands still again.
    const breath = r * (1 - ease(k, 0, .5)), t = s.time, slow = Math.sin(t * .31) * .6 + Math.sin(t * .47 + 1) * .4, shake = ease(r, 0, .04) * (1 - ease(r, .75, 1)) * (Math.sin(t * 9.1) + Math.sin(t * 13.7)) * .35;
    // In the end they come down between her and the light, out where the wheel can see the whole of them. They meet, it goes through both, and they sink together.
    const meet = ease(k, 0, .62), sink = ease(k, .66, 1), since = s.beat > 8 ? Math.max(s.beat_part - MEET, 0) * 24 : 0, blow = since > 0 ? Math.exp(-since * 1.1) : 0, jolt = blow * Math.sin(since * 17) * 7;
    it.met = since;
    it.tip = 688 - 508 * meet - 235 * sink - 9 * blow;
    set(it.left, bowed(TIPS.left, BOW.left, l), [mix(-122 + 14 * c + 62 * l, -4, meet), 322 + 11 * c + 366 * r - 508 * meet - 235 * sink + jolt + breath * slow * 3 + shake, -2650 + 170 * l + 520 * meet], [.20 * l + .1 * meet, 0, -(.17 * l + .012 * c + .02 * meet + .10 * sink) + jolt * .0012], 1 + .12 * r);
    set(it.right, bowed(TIPS.right, BOW.right, l), [mix(388 - 14 * c - 358 * l, 6, meet), 116 + 9 * c + 556 * r - 508 * meet - 235 * sink + jolt - breath * slow * 4 + shake, -2560 + 80 * l + 520 * meet], [.20 * l + .1 * meet, 0, .24 * l + .012 * c + .02 * meet + .10 * sink + jolt * .0012], 1 + .62 * r);
    set(it.back, TIPS.back, [0, -40 + 4 * c + 372 * r - 60 * k + shake, -3420 + 60 * l], [.12 * l, 0, 0], 1);
  };
  return it;
}
