// A few gulls far off. They hang on narrow bent wings, row a few strokes when they sink, and are gone once the dread begins.
import { clay } from './clay.js';

const MANY = 7;

/** One gull, nose -Z, wings 2 across from tip to tip. `aHow.x` is how far out on the wing a place lies. */
function gull(kit) {
  const c = clay(kit), mix = (a, b, t) => a + (b - a) * t;
  c.paint('#f1ebea').rod(10, 7, (t) => [0, .02 * Math.sin(t * 3), mix(-.30, .34, t)], (t) => .012 + .062 * Math.pow(Math.sin(Math.min(t * 1.1, 1) * Math.PI * .93 + .1), .8) * (1 - .35 * t), () => [0, 0, 0, 0]);
  c.paint('#cf9a55').rod(3, 5, (t) => [0, .002 - .012 * t, -.29 - .09 * t], (t) => .014 * (1 - t) + .001, () => [0, 0, 0, 0]);
  c.paint('#f1ebea').sheet(3, 4, (i, j) => [mix(-1, 1, j / 4) * mix(.03, .10, i / 3), 0, mix(.26, .46, i / 3) - .03 * Math.abs(j - 2)], () => [0, 0, 0, 0]);
  const L = 14, A = 8;
  for (const side of [-1, 1]) c.sheet(L, A, (i, j) => {
    // The hand sweeps back from the wrist, and the wing is thick in front and thin behind.
    const t = i / L, a = j / A * Math.PI * 2, v = .5 - .5 * Math.cos(a), lead = -.10 - .10 * Math.sin(Math.min(t / .45, 1) * 1.5708) + .34 * Math.pow(Math.max(t - .42, 0) / .58, 1.5), deep = .19 * Math.pow(1 - t, .5) * (1 - .15 * t) + .008;
    return [side * mix(.02, 1, t), Math.sin(a) * .016 * (1 - t * .8) * (1.3 - v), lead + v * deep];
  }, (i, j) => [i / L, side, .5 - .5 * Math.cos(j / A * Math.PI * 2), 0], true);
  return c.done();
}

export function create({ scene, kit }) {
  const { THREE } = kit, dice = kit.random(97), shape = gull(kit), wing = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 2), 2).setUsage(THREE.DynamicDrawUsage); shape.setAttribute('aWing', wing);
  const it = new THREE.InstancedMesh(shape, kit.solid({
    vertexColors: true, roughness: .8, side: THREE.DoubleSide, vertexHead: 'attribute vec4 aHow; attribute vec2 aWing; varying vec3 vHow;',
    // aWing: how high the arm of the wing stands and how far the hand hangs, in radians.
    vertex: `vHow = aHow.xyz; float out_ = abs(transformed.x), wrist = .42, s = sign(transformed.x);
      if (aHow.x > 0.) { float arm = min(out_, wrist), hand = max(out_ - wrist, 0.); vec2 q = vec2(cos(aWing.x), sin(aWing.x)) * arm + vec2(cos(aWing.y), sin(aWing.y)) * hand; transformed.x = s * q.x; transformed.y += q.y; float lean = out_ < wrist ? aWing.x : aWing.y; objectNormal = normalize(vec3(-s * sin(lean), cos(lean), 0.) * sign(objectNormal.y + 1e-4) + objectNormal * .3); }`,
    head: 'varying vec3 vHow;', surface: `// Grey on top toward the hand, black tips, and the sky through the thin edge.
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .09, .10), smoothstep(.86, .93, vHow.x)); vec3 see = normalize(vWorld - cameraPosition);
      totalEmissiveRadiance += diffuseColor.rgb * ((uSkyHigh + uSkyLow) * .35 + uLightColor * .55 * pow(max(dot(see, uLightDir), 0.), 2.) * smoothstep(.2, .9, vHow.z));`,
  }), MANY);
  it.frustumCulled = false; it.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(it);
  const V = () => new THREE.Vector3(), heart = V(), want = V(), p = V(), was = V(), way = V(), up = V(), side = V(), m = new THREE.Matrix4(); let begun = false, away = 0;
  const all = Array.from({ length: MANY }, (_, i) => ({ r: 16 + 9 * i + dice() * 8, tall: 21 + dice() * 20, a: dice() * 6.283, w: (.13 + .07 * dice()) * (i % 3 ? 1 : -1), size: 1.7 + dice() * .5, beat: dice() * 6, row: 0, seed: dice() * 50, shift: (dice() - .5) * 40 }));
  /** Where one is at a time: a slow uneven ring, with rises and dips. */
  const spot = (g, t, out) => { const a = g.a + t * g.w, r = g.r * (1 + .25 * Math.sin(t * .11 + g.seed)) + away * 26; return out.set(heart.x + g.shift + Math.cos(a) * r, g.tall + 5 * Math.sin(t * .23 + g.seed) + 2.5 * Math.sin(t * .61 + g.seed * 2) + away * 5, heart.z + Math.sin(a) * r * .62); };
  return {
    /** Another scene. By night they are gone already. */
    fresh(s) { begun = false; away = s.dread > .04 || s.night > .55 ? 26 : 0; },
    update(s) {
      const dt = Math.min(s.dt || 0, .1), h = s.heading; want.set(s.ship_pos[0] + Math.sin(h) * 72, 0, s.ship_pos[2] - Math.cos(h) * 72);
      if (!begun || heart.distanceTo(want) > 400) { heart.copy(want); begun = true; } else heart.lerp(want, 1 - Math.exp(-dt / 7));
      away = Math.max(0, Math.min(away + (s.dread > .04 || s.night > .55 ? dt : -dt * .5), 26)); it.visible = away < 25 && s.eye_under <= 0 && s.dread < .5; if (!it.visible) return;
      all.forEach((g, i) => {
        spot(g, s.time, p); spot(g, s.time - .12, was); way.copy(p).sub(was).normalize();
        // It leans into its ring, rows while it climbs and hangs still while it sinks.
        side.crossVectors(way, up.set(0, 1, 0)).normalize(); up.crossVectors(side, way); up.addScaledVector(side, g.w > 0 ? .42 : -.42).normalize(); side.crossVectors(way, up).normalize();
        g.row += ((way.y > .012 || away > 0 ? 1 : 0) - g.row) * (1 - Math.exp(-dt * 1.6)); g.beat += dt * (7.5 + i * .3) * (.25 + .75 * g.row);
        const beat = Math.sin(g.beat), late = Math.sin(g.beat - 1.0), still = .03 * Math.sin(s.time * 1.3 + g.seed); wing.setXY(i, .34 + still + g.row * beat * .52, -.16 + still - g.row * (late * -.62 + .05));
        m.makeBasis(side.multiplyScalar(g.size), up.multiplyScalar(g.size), way.multiplyScalar(-g.size)).setPosition(p); it.setMatrixAt(i, m);
      });
      it.instanceMatrix.needsUpdate = true; wing.needsUpdate = true;
    },
  };
}
