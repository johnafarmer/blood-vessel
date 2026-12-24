// The dark between and behind: a room of blackness that takes the light out of everything seen through it, and a few cold specks far inside.
export function create({ scene, kit, coast }) {
  const { THREE } = kit, deep = { value: 0 };
  /** `middle` and `wide` are a ball that is densest in its middle, `much` how black it gets. */
  const room = (middle, wide, much) => { const it = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), kit.shader({
    side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, uniforms: { uDeep: deep, uMuch: { value: much }, uCoastCloud: { value: coast.cloud }, uMiddle: { value: new THREE.Vector3(...middle) }, uWide: { value: new THREE.Vector3(...wide) } },
    vertexShader: 'uniform vec3 uMiddle, uWide; varying vec3 vWorld; void main() { vWorld = uMiddle + position * uWide; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.); }',
    fragmentShader: `#include <shared>
      uniform sampler2D uCoastCloud;
      uniform vec3 uMiddle, uWide; uniform float uDeep, uMuch; varying vec3 vWorld;
      void main() {
        vec3 way = normalize(vWorld - uEye), ahead = -vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z);
        float stop = metersAhead(texture2D(uSceneDepth, gl_FragCoord.xy * uScreen.zw).x) / max(dot(way, ahead), .05);
        // Along the ray through a ball that is densest in the middle.
        vec3 o = (uEye - uMiddle) / uWide, d = way / uWide; float a = dot(d, d), b = dot(o, d), c = dot(o, o), h = b * b - a * (c - 1.);
        if (h <= 0.) discard;
        h = sqrt(h); float from = max((-b - h) / a, 0.), to = min((-b + h) / a, stop); if (to <= from) discard;
        #define SUM(t) ((t) * (1. - c) - b * (t) * (t) - a * (t) * (t) * (t) / 3.)
        float much = (SUM(to) - SUM(from)) / 130.;
        // No edge to it: it reaches out unevenly, like cloud.
        much = uMuch * pow(max(much, 0.), 1.7) * (.35 + 1.3 * texture2D(uCoastCloud, way.xy * vec2(.8, 1.1) + uTime * .002).r);
        gl_FragColor = vec4(vec3(.0011, .0005, .0010), (1. - exp(-much)) * uDeep);
      }`,
  })); it.frustumCulled = false; it.renderOrder = -10; scene.add(kit.onClear(it)); return it; };
  // Low in the hollow, under the far rim, where the sea goes. And far behind the rim, so the storm over it is only a little lighter than it is.
  const rooms = [room([95, -10, -3190], [430, 330, 330], 1.5), room([60, 260, -4300], [1500, 1150, 700], .42)];

  // The other way, seen from inside at the end: the last light low over the sea outside, and the dark that comes down over it with the tips.
  const last = { uShut: { value: 0 }, uTip: { value: 600 }, uOut: { value: 0 }, uCoastCloud: { value: coast.cloud } }, gap = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), kit.shader({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: last,
    vertexShader: 'varying vec3 vWorld; void main() { vWorld = vec3(position.x * 6400., position.y * 3200. + 1100., -1180. - 1100. * position.x * position.x); gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.); }',
    fragmentShader: `#include <shared>
      uniform sampler2D uCoastCloud;
      uniform float uShut, uTip, uOut; varying vec3 vWorld;
      void main() {
        // Under the arch of the two it stays light until they are down. Over it the dark comes early.
        float cloud = texture2D(uCoastCloud, vWorld.xy * .0011 + uTime * .003).r * .7 + texture2D(uCoastCloud, vWorld.xy * vec2(.0034, .0052) - uTime * .004).r * .3;
        float arch = (uTip + 60.) * 1.75 * (1. - .10 * smoothstep(300., 1500., abs(vWorld.x))), shut = smoothstep(.10, .60, uShut);
        float dark = max(smoothstep(arch - 160., arch + 260., vWorld.y + (cloud - .47) * 420.), smoothstep(500., 1500., abs(vWorld.x) + (cloud - .47) * 700.)) * shut;
        float low = exp(-max(vWorld.y, 0.) / 300.) * exp(-vWorld.x * vWorld.x / 700000.), line_ = exp(-max(vWorld.y + 20., 0.) / 80.) * exp(-vWorld.x * vWorld.x / 300000.);
        vec3 light = (vec3(.52, .54, .60) * low * (.45 + 1.1 * cloud) + vec3(.60, .54, .50) * line_) * uOut * smoothstep(1., .84, uShut);
        gl_FragColor = vec4(light * (1. - dark) + vec3(.0008, .0004, .0007) * dark, max(dark, max(low, line_) * .92 * uOut));
      }`,
  }));
  gap.frustumCulled = false; gap.renderOrder = -11; scene.add(kit.onClear(gap));
  // And what of it falls in through the gap, on her deck.
  const beam = new THREE.DirectionalLight(0xe6e2e0, 0); beam.layers.enableAll(); scene.add(beam, beam.target);

  const dice = kit.random(404), at = [], size = [];
  for (let i = 0; i < 4; i++) { at.push(70 + (dice() - .5) * 420, 90 + dice() * 520, -3180 - dice() * 60); size.push(1.6 + dice() * 2.2, dice() * 60); }
  const specks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('size', new THREE.Float32BufferAttribute(size, 2)), kit.shader({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uDeep: deep },
    vertexShader: `#include <shared>\nattribute vec2 size; varying float vGlow; uniform float uDeep; void main() { vec3 p = position + 7. * vec3(sin(uTime * .05 + size.y), sin(uTime * .037 + size.y * 2.), 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      gl_PointSize = max(size.x * uScreen.y / 420., 2.); vGlow = uDeep * (.35 + .65 * pow(.5 + .5 * sin(uTime * .23 + size.y), 3.)); }`,
    fragmentShader: 'varying float vGlow; void main() { vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q); gl_FragColor = vec4(vec3(.62, .70, 1.) * vGlow * exp(-d * 5.) * (1. - d) * step(d, 1.) * 1.4, 1.); }',
  }));
  specks.frustumCulled = false; scene.add(kit.onClear(specks));
  return { update(s) {
    deep.value = THREE.MathUtils.smoothstep(s.rise, .12, .75); for (const r of rooms) r.visible = deep.value > .001; specks.visible = deep.value > .001 && s.close < .9;
    const out = s.beat > 8 ? THREE.MathUtils.smoothstep(s.beat_part, 0, .2) * (1 - THREE.MathUtils.smoothstep(s.close, .74, .97)) : 0; coast.told.uGap.value = out;
    beam.intensity = 1.9 * out; beam.target.position.fromArray(s.ship_pos); beam.position.fromArray(s.ship_pos).add({ x: 0, y: 46, z: 190 });
    last.uShut.value = s.close; last.uTip.value = coast.motion.tip; last.uOut.value = s.beat > 8 ? THREE.MathUtils.smoothstep(s.beat_part, 0, .2) : 0; gap.visible = s.beat > 8 && s.eye_pos[2] < -2200;
  } };
}
