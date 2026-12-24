// The wheel, the compass that floats over its hub, the cradle with the pearls, and the one who steers when nobody looks through their eyes.
import { BAND, carved } from './carve.js';
import { Shape, TURN, add, ease, mix, path, place } from './shape.js';

/** Seen from the eye at (0, 7.5, 15): a meter ahead, so its rim crosses the picture at two thirds, and the bow stands free over it. */
const AT = [0, 6.315, 14], HANDLES = 14, RIM = .945;

export function create({ ship, kit, renderer, skins }) {
  const { THREE } = kit, wheel = new THREE.Group(); wheel.userData.tiny = true; wheel.position.set(...AT); ship.add(wheel);
  const bone = new Shape(), metal = new Shape(), dark = new Shape(), of = (shape, material, to = ship) => { const it = kit.casts(new THREE.Mesh(shape.geometry, material)); it.frustumCulled = false; to.add(it); return it; };
  // The rim: a narrow band of ivory, flat to the eye and round to the hand.
  bone.ring(RIM - .026, () => [.030, .026], { steps: 220, around: 20, tile: [.55, .28], look: (t, a) => [1, .55 + .45 * Math.max(Math.cos(a), 0), .5, .3], bulge: (a, t) => Math.pow(Math.pow(Math.abs(Math.cos(a)), 3) + Math.pow(Math.abs(Math.sin(a)), 3), -1 / 3) * (1 + .015 * Math.sin(t * 90)) });
  // Inside it a wide ring of dark bronze, carved, a little swollen, between two mouldings.
  const IN = RIM - .052 - BAND;
  for (const z of [-1, 1]) {
    metal.ring(RIM - .056, .0075, { steps: 200, around: 8, tile: [.4, .2], turn: place([0, 0, z * .026]), look: [1, .62, .5, 0] }); metal.ring(IN + .004, .0125, { steps: 180, around: 10, tile: [.4, .2], turn: place([0, 0, z * .018]), look: [1, .58, .5, 0] }); metal.ring(IN + .021, .0045, { steps: 180, around: 6, tile: [.4, .2], turn: place([0, 0, z * .027]), look: [1, .7, .5, 0] });
    dark.sheet(220, 6, (u, v) => { const a = u * TURN, r = mix(IN, IN + BAND, v); return [Math.sin(a) * r, Math.cos(a) * r, z * (.018 + .014 * Math.sin(Math.PI * v))]; }, { flip: z > 0, uv: [14, 1], look: [1, .2, .5, 0] });
  }
  metal.ring(IN - .004, .016, { steps: 180, around: 8, tile: [.4, .2], look: [.8, .35, .5, 0] });
  for (let k = 0; k < HANDLES; k++) {
    const a = k / HANDLES * TURN;
    // A turned handle in a bronze cup.
    const turn = new THREE.Matrix4().makeRotationZ(-a).multiply(place([0, RIM - .008, 0], [0, 0, 0], [.64, .74, .64]));
    bone.lathe([[.0, 0], [.040, 0], [.0405, .010], [.034, .020], [.0265, .032], [.0225, .046], [.0225, .058], [.0265, .070], [.0310, .080], [.0325, .090], [.0310, .101], [.0255, .110], [.0160, .116], [0, .1185]], { around: 24, turn, tile: [.30, .20], look: (u) => [.7 + .3 * u, .35 + .65 * u, .5, .3] });
    metal.lathe([[.036, -.020], [.044, -.008], [.046, .002], [.0455, .006], [.040, .010], [.036, .008]], { around: 26, turn, tile: [.3, .2], look: [1, .55, .5, 0] });
    // The spokes: turned, dark, thicker in the middle.
    if (k % 2 === 0) metal.lathe([[.026, .10], [.034, .13], [.030, .16], [.020, .19], [.024, .30], [.034, .40], [.038, .44], [.030, .48], [.022, .56], [.020, .64], [.030, .68], [.034, .705], [.028, .735]], { around: 14, turn: new THREE.Matrix4().makeRotationZ(-a), tile: [.4, .2], look: [.8, .30, .5, 0] });
  }
  for (const z of [-1, 1]) metal.lathe([[.15, 0], [.155, .02], [.13, .05], [.09, .06], [.075, .09], [.04, .11], [0, .115]], { around: 30, turn: place([0, 0, 0], [z * Math.PI / 2, 0, 0]), look: [.9, .5, .5, 0] });
  // Blood of many days in the bone.
  const stained = skins.bone({ roughness: .34, thin: .5, surface: `
    float spill = fbm(vPlace * vec3(9., 9., 14.) + 2.), dots = smoothstep(.62, .74, noise(vPlace.xy * 46.)) * smoothstep(.40, .62, spill);
    float hold = smoothstep(.47, .66, spill + (noise(vPlace.xy * 21.) - .5) * .22); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.70, .24, .17), max(hold * .60, dots * .95));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .012, .012), smoothstep(.70, .82, spill) * .5); roughnessFactor = mix(roughnessFactor, .20, hold * .5 + .2);` });
  of(bone, stained, wheel); of(metal, skins.bronze(), wheel); of(dark, skins.bronze({ uniforms: { uCarve: { value: carved({ kit, renderer }) } }, head: 'uniform sampler2D uCarve;', surface: `
    vec2 cut_ = vec2(atan(vPlace.x, vPlace.y) / 6.2831853 * ${HANDLES}. + .5, (length(vPlace.xy) - ${IN.toFixed(4)}) / ${BAND.toFixed(4)}); vec4 c_ = textureGrad(uCarve, cut_, dFdx(vSt), dFdy(vSt));
    normal = leaned(bare, -vViewPosition, vSt, (c_.rg - .5) * -5.2); float high_ = c_.b, deep_ = c_.a;
    diffuseColor.rgb = mix(vec3(.026, .010, .008), vec3(.22, .100, .055), smoothstep(.22, .85, deep_)) * (.8 + .4 * s.b); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .56, .29), min(high_ * 1.35, 1.) * (.6 + .4 * s.b));
    metalnessFactor = mix(.25, .85, high_); totalEmissiveRadiance += diffuseColor.rgb * (skyAround(vWorld, vec3(0., 1., 0.)) * .30 + AMBER * uGlow[10].w * .9) * (.25 + high_); roughnessFactor = mix(.62, .27, max(high_, deep_ - .45)); diffuseColor.rgb *= mix(.45, 1., smoothstep(.15, .6, deep_));` }), wheel);

  // The stand behind the wheel, and an arm from it that carries the compass over the hub.
  const post = new Shape(), y0 = 5.60;
  post.lathe([[.42, 0], [.42, .05], [.32, .09], [.22, .16], [.17, .30], [.15, .50], [.19, .60], [.16, .68], [.15, .75], [.12, .80], [0, .82]], { around: 24, turn: place([0, y0, 13.62]), look: (u) => [.6 + .4 * u, .3, .5, 0], tile: [.8, .5] });
  post.lathe([[.06, -.45], [.07, .10], [.0, .12]], { around: 14, turn: place([0, 6.35, 13.95], [Math.PI / 2, 0, 0]), look: [.7, .3, .5, 0] });
  post.sweep([[0, 6.35, 14.10], [0, 6.62, 14.19], [0, 6.92, 14.185], [0, 7.12, 14.15]], (t) => .045 + .02 * t, { steps: 14, around: 10, up: [0, 0, 1], look: [.7, .3, .5, 0] });

  const binnacle = new THREE.Group(); binnacle.userData.tiny = true; binnacle.position.set(0, 7.128, 14.14); binnacle.rotation.x = .40; binnacle.scale.setScalar(.86); ship.add(binnacle);
  const bowl = new Shape();
  // The housing goes down in steps, with a row of beads on two of them.
  bowl.lathe([[0, -.150], [.060, -.148], [.098, -.130], [.110, -.104], [.106, -.092], [.128, -.078], [.146, -.062], [.152, -.052], [.150, -.043], [.143, -.040], [.143, -.031], [.156, -.026], [.162, -.016], [.1615, -.006], [.156, .000], [.149, .001], [.1475, .010], [.1425, .0155], [.136, .0165], [.131, .0135], [.1285, .0065], [.122, .0045], [.1195, -.001], [.113, -.0025], [.1085, -.0105]], { around: 84, tile: [.25, .15], look: (u) => [.75 + .25 * u, [.35, .75][Math.round(u * 24) % 2], .5, 0] });
  for (const [n, r, y, k] of [[64, .1555, .0015, .0040], [52, .1255, .0060, .0028]]) for (let i = 0; i < n; i++) { const a = i / n * TURN; bowl.lathe([[k, 0], [k * .82, k * .65], [0, k * .95]], { around: 7, turn: place([Math.sin(a) * r, y, Math.cos(a) * r]), look: [1, .95, .5, 0] }); }
  for (let i = 0; i < 30; i++) { const a = i / 30 * TURN; bowl.sweep((t) => { const r = mix(.150, .108, t) + .006 * Math.sin(t * 3.1), y = mix(-.046, -.106, t); return [Math.sin(a + Math.sin(t * 6) * .05) * r, y, Math.cos(a + Math.sin(t * 6) * .05) * r]; }, (t) => .0052 * (1 - t * .5), { steps: 8, around: 6, look: [.95, .7, .5, 0] }); }
  of(bowl, skins.bronze(), binnacle);
  const face = new THREE.Mesh(new THREE.CircleGeometry(.1085, 72).rotateX(-Math.PI / 2), skins.finish(kit.solid({ color: '#efe2e4', roughness: .22, uniforms: skins.shared, head: `${skins.HEAD}\nvarying vec3 vFace;`, vertexHead: `${skins.VERTEX_HEAD}\nvarying vec3 vFace;`, vertex: 'vLook = vec4(1.); vSt = uv; vFace = position;', surface: '#include <ship_compass>' }), 0));
  face.position.y = -.004; face.frustumCulled = false; binnacle.add(face);
  // The needle: a long blade to the light, a shorter tail, and a boss with a star.
  const blade = new Shape();
  for (const [l, w] of [[.099, .0062], [-.084, .0056]]) for (const s of [-1, 1]) blade.sheet(10, 1, (u, v) => { const t = u, k = w * Math.sin(Math.PI * Math.min(.18 + t * .86, 1)) * (t < .12 ? .7 : 1); return [s * v * k, .0095 - v * .0035 - t * .003, -l * t]; }, { flip: s * l > 0, look: [1, .8 + s * .15, .5, 0] });
  blade.lathe([[.017, .003], [.017, .008], [.012, .011], [.011, .016], [.006, .021], [0, .022]], { around: 24, look: [1, .8, .5, 0] });
  const needle = of(blade, skins.bronze({ side: THREE.DoubleSide, surface: 'diffuseColor.rgb = mix(vec3(.52, .27, .09), vec3(.98, .66, .28), vLook.y); roughnessFactor = .24; metalnessFactor = 1.;' }), binnacle);

  // An arm of thin bronze leaves the stand to the left and holds the pearls, five at most, in one bow under the rim, clear of the compass and in front of the wheel.
  const cradle = new THREE.Group(); cradle.position.set(0, 7.128, 14.10); cradle.userData.tiny = true; ship.add(cradle);
  const arm = new Shape(), lies = Array.from({ length: 5 }, (_, i) => [-.196 - i * .049, .080 - .0026 * i * i - .003 * i, .012 - i * .004]);
  const bend = path([[-.02, -.17, .0], [-.10, -.115, .035], [-.165, -.01, .03], ...lies.map(([x, y, z]) => [x, y - .030, z])]);
  arm.sweep(bend, (t) => .0080 * (1 - t * .45), { steps: 50, around: 8, look: [1, .7, .5, 0], tile: [.2, .1] });
  for (const at of lies) { arm.ring(.0175, .0035, { turn: place(add(at, [0, -.014, 0]), [Math.PI / 2, 0, 0]), steps: 24, look: [1, .8, .5, 0] }); for (let k = 0; k < 4; k++) { const a = k / 4 * TURN + .4; arm.sweep((t) => add(at, [Math.sin(a) * (.012 + .012 * Math.sin(t * 2.5)), -.030 + t * .036, Math.cos(a) * (.012 + .012 * Math.sin(t * 2.5))]), (t) => .0028 * (1 - t * .6), { steps: 10, around: 5, look: [1, .85, .5, 0] }); } }
  of(arm, skins.bronze(), cradle);
  const pearls = lies.map((at, i) => {
    const lit = { value: 0 }, it = new THREE.Mesh(new THREE.SphereGeometry(.0190, 28, 20), kit.solid({ color: '#e9e2ee', roughness: .16, uniforms: { uLit: lit }, head: '#include <noise>\nuniform float uLit;', surface: `
      float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 1.6), swirl = fbm(vPlace * 90. + uTime * .05);
      totalEmissiveRadiance += (mix(vec3(.50, .52, .98), vec3(.95, .88, 1.), swirl) * (.35 + .5 * swirl) + vec3(.55, .60, 1.) * rim * .6) * uLit;` }));
    it.position.set(...at); it.visible = false; cradle.add(it); return { it, lit, turn: i };
  });

  let points = null, speed = 0;
  return { fresh() { points = null; speed = 0; }, update(s, dt) {
    wheel.rotation.z = -s.wheel;
    // The needle swims in its bowl: it runs past what it points to, and comes back.
    const want = -s.needle; points ??= want; const step = Math.min(dt || 0, .05); let off = want - points; off -= Math.round(off / TURN) * TURN;
    speed += (off * 16 - speed * 3.4) * step; points += speed * step; needle.rotation.y = points + s.shudder * Math.sin(s.time * 47) * .12 + Math.sin(s.time * 1.7) * .012;
    binnacle.rotation.z = -s.heel * .25; cradle.rotation.z = Math.sin(s.time * 1.9) * .004 + s.shudder * Math.sin(s.time * 41) * .02;
    for (const { it, lit, turn } of pearls) { it.visible = turn < s.pearls; const fresh = turn === s.pearls - 1 ? Math.exp(-s.pearl_new * .7) : 0; lit.value = (.55 + .10 * Math.sin(s.time * 1.3 + turn * 1.9) + fresh * 2.2) * ease(.28, .55, s.slits); it.scale.setScalar(1 + fresh * .25); it.material.color.set('#e9e2ee').multiplyScalar(ease(.28, .55, s.slits)); }
  } };
}
