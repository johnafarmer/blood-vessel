// The five small boats: one shape drawn five times, a veined sail each with the light behind it, and an amber lantern that carries far and lies broken on the sea.
import { veins } from './veins.js';
import { CLEW, DROP, HOOK, YARD, sail as cloth, shape } from './boat_shape.js';

const MANY = 5, V3 = (p) => `vec3(${p.map((x) => x.toFixed(3)).join(', ')})`;

export function create({ scene, kit, camera }) {
  const { THREE } = kit, mood = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4).setUsage(THREE.DynamicDrawUsage), body = shape(kit), leaf = cloth(kit);
  body.setAttribute('aBoat', mood); leaf.setAttribute('aBoat', mood);

  const lamp = `
    // The lantern warms what is near it, and what is alive a little more.
    vec3 toLamp = vec3(0., 2.42, 3.52) - vPlace; float farLamp = dot(toLamp, toLamp); vec3 warm = vec3(1., .46, .13) * vBoat.x * flicker(vBoat.w);`;
  const flicker = 'varying vec4 vBoat; float flicker(float which) { return .88 + .12 * sin(uTime * 11. + which * 9.) * sin(uTime * 7.3 + which * 5.); }';
  const hull = new THREE.InstancedMesh(body, kit.solid({
    vertexColors: true, roughness: .5, side: THREE.DoubleSide, vertexHead: 'attribute vec4 aHow; varying vec4 vHow; varying vec3 vUp;\n#include <life_boat>',
    vertex: `vHow = aHow; vBoat = vec4(aBoat.x, aBoat.y, aBoat.w, float(gl_InstanceID)); float t = ownTime(float(gl_InstanceID)), how = aHow.y; vUp = objectNormal;
      if (how == 1.) transformed = hang(transformed, t);
      if (how >= 2.) { float up = max(transformed.y - .3, 0.), fore = step(0., transformed.z); transformed.x += up * (.045 * sin(t * 1.5 + fore * 2.)); transformed.z += up * .035 * sin(t * 1.1 + fore); }
      if (how == 2.) { vec2 d = transformed.xy - vec2(-.12, aHow.z + .1); float a = aBoat.w > 0. ? (.55 * sin(t * 7.) + .1) * aBoat.w - 0. : 2.2; a = mix(2.5, a, clamp(aBoat.w, 0., 1.)); transformed.xy = vec2(-.12, aHow.z + .1) + mat2(cos(a), -sin(a), sin(a), cos(a)) * d; }`,
    head: `#include <noise>\nvarying vec4 vHow; varying vec3 vUp; ${flicker}`,
    surface: `${lamp}
      float what = floor(vHow.x + .5), grain = fbm(vPlace * vec3(9., 9., 2.2)), fine = noise(vPlace * vec3(46., 46., 11.));
      if (what == 0.) { diffuseColor.rgb *= .62 + .55 * grain + .16 * (fine - .5); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.62, .36, .30), smoothstep(.55, .8, grain) * .6); roughnessFactor = .38 + .25 * fine; }
      if (what == 1.) { float seam = smoothstep(.10, .0, abs(fract(vPlace.z * 1.1 + grain * .3) - .5)) * .5; diffuseColor.rgb *= .55 + .9 * grain - .3 * seam; roughnessFactor = mix(.34, .62, grain); }
      if (what == 2.) { diffuseColor.rgb *= .6 + .7 * grain; roughnessFactor = .9; }
      // Wet and dark at the waterline.
      float wet = smoothstep(.55, .05, vPlace.y) * step(vHow.w, 1.5); diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .20, .20), wet * .8); roughnessFactor = mix(roughnessFactor, .18, wet);
      totalEmissiveRadiance += diffuseColor.rgb * warm * (.35 + .65 * max(dot(normalize(vUp), normalize(toLamp)), 0.)) * 5. / (1.1 + farLamp);
      if (what == 4.) { diffuseColor.rgb = vec3(0.); totalEmissiveRadiance = vec3(1., .52, .17) * vBoat.x * flicker(vBoat.w) * mix(4.5, 9., uNight); }`,
  }), MANY);

  // The cloth between the yard and its free corner, blown out to one side, with a shiver at the edge.
  const sailAt = `
    vec3 sailAt(float u, float v, float full, float side, float t) {
      vec3 yard = mix(${V3(YARD[0])}, ${V3(YARD[1])}, u) + vec3(.10, .30, -.10) * vec3(1., sin(u * 3.1416), sin(u * 3.1416)); float open = mix(.16, 1., smoothstep(.15, 1., full));
      vec3 foot = mix(${V3(YARD[0])}, ${V3(CLEW)}, clamp(u * 1.7, 0., 1.)), edge = mix(foot, ${V3(YARD[1])}, pow(clamp((u - .30) / .70, 0., 1.), 1.35)); edge.z += .35 * sin(u * 3.1416) * full;
      vec3 p = mix(yard, edge, v * open); float belly = sin(v * 3.1416 * .92) * sin(clamp(u * 1.05, 0., 1.) * 3.1416);
      p.x += side * belly * 1.05 * full + (1. - open) * .16 * sin(u * 34. + v * 5.) * v; p.x += sin(t * 7. - v * 6. + u * 9.) * .05 * v * (1.2 - full * .7); p.y -= (1. - open) * v * .25;
      return p;
    }`;
  const sail = new THREE.InstancedMesh(leaf, kit.solid({
    color: '#efe2e4', roughness: .62, side: THREE.DoubleSide, vertexHead: `varying vec2 vLeaf;\n#include <life_boat>${sailAt}`,
    vertex: `vBoat = vec4(aBoat.x, aBoat.y, aBoat.w, float(gl_InstanceID)); float t = ownTime(float(gl_InstanceID)), full = aBoat.y, u = position.x, v = position.y; vLeaf = vec2(u, v);
      // It hangs from the yard. Taken in, it is gathered up to it in folds.
      #define SAIL(U, V) sailAt(U, V, full, aBoat.z, t)
      transformed = SAIL(u, v); vPlace = transformed; objectNormal = normalize(cross(SAIL(u + .02, v) - transformed, SAIL(u, v + .02) - transformed));`,
    head: `#include <noise>\nvarying vec2 vLeaf; ${flicker} uniform sampler2D uVeins;`,
    uniforms: { uVeins: { value: veins(kit) } },
    surface: `${lamp}
      vec2 p = vPlace.zy + vec2(3.35, -1.15); float net = texture2D(uVeins, p / vec2(6.6, 5.8) + .02).r;
      float cells = fbm(p * 1.5 + 2.), thin = .55 + .7 * cells; diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1., .80, .78), vec3(1.), cells), vec3(.26, .012, .025), net * .85);
      vec3 n = normalize((vec4(normal, 0.) * viewMatrix).xyz), see = normalize(vWorld - cameraPosition);
      // The sun or the moon behind it comes through, and the lantern from inside.
      float through = pow(max(dot(see, uLightDir), 0.), 2.) * 1.3 + .45 * max(-dot(n, uLightDir) * sign(dot(n, -see)), 0.) + .10;
      totalEmissiveRadiance += diffuseColor.rgb * thin * (uLightColor * through * .85 + (uSkyHigh + uSkyLow) * .20);
      // Far off a sail that is lit through is the warmest thing on the sea.
      float away = smoothstep(90., 420., distance(vWorld, cameraPosition)); totalEmissiveRadiance += vec3(1., .72, .44) * thin * away * ((uSkyLow.r + uSkyLow.g) * .55 + .16 * uStorm + .05) * (1. - .6 * uNight);
      totalEmissiveRadiance += diffuseColor.rgb * warm * thin * 5. / (1.2 + farLamp);`,
  }), MANY);
  for (const it of [hull, sail]) { it.frustumCulled = false; it.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(it); }

  // The light itself, a card at each lantern, and its broken road on the water toward the eye.
  const over = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, at = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const cards = (g) => { const c = new THREE.InstancedBufferGeometry(); c.setAttribute('position', g.attributes.position); c.setIndex(g.index); c.setAttribute('aLamp', at); c.instanceCount = MANY; return c; };
  const glow = new THREE.Mesh(cards(new THREE.PlaneGeometry(2, 2)), kit.shader({ ...over, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `#include <sea_shape>\nattribute vec4 aLamp; varying vec2 vAt; varying vec3 vWorld; varying float vOn, vFar;
      void main() {
        vAt = position.xy; vWorld = aLamp.xyz; float far = distance(aLamp.xyz, uEye), pixel = far / (projectionMatrix[1][1] * uScreen.y * .5), dark_ = max(uNight, uDread * .8), wide = max(mix(.75, 1.6, dark_), pixel * mix(9., 13., dark_)); vFar = smoothstep(450., 1100., far); vOn = aLamp.w;
        // Miles off a flame stands on the rim of the sea, as lights do: where the swell or the edge of the drain would hide it, it is seen just over that.
        vec3 lamp = aLamp.xyz; if (vFar > 0. && uEyeUnder <= 0.) {
          float flat_ = distance(lamp.xz, uEye.xz), rim = (lamp.y - uEye.y) / flat_; for (int i = 2; i < 24; i++) { float t = float(i) / 24.; vec2 q = mix(uEye.xz, lamp.xz, t); rim = max(rim, (seaMove(q, 6.).y - seaFall(q) + 2.5 - uEye.y) / (flat_ * t) + .0042); }
          lamp.y = mix(lamp.y, uEye.y + rim * flat_, vFar);
        }
        vec4 p = viewMatrix * vec4(lamp, 1.); p.xy += vAt * wide * (1. + .9 * vFar); p.z += .5; p.xyz *= 1. - .04 * vFar; gl_Position = projectionMatrix * p; if (aLamp.w < .004) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: `#include <air>\nvarying vec2 vAt; varying vec3 vWorld; varying float vOn, vFar;
      void main() {
        float r = length(vAt); if (r > 1.) discard; float near = (pow(1. - r, 2.4) * .34 + exp(-r * r * 70.) * 1.6) * mix(1.7, 2.6, max(uNight, uDread * .7));
        // Far off it keeps its amber, also before a pale sky: the flame covers what is behind it.
        float core = exp(-r * r * 42.), halo = pow(1. - r, 2.6); vec3 far = vec3(1., .37, .065) * (core * 2.4 + halo * .40); float cover = (core * .95 + halo * .22) * vFar * min(vOn, 1.);
        gl_FragColor = vec4(airGlow(mix(vec3(1., .50, .16) * near, far, vFar) * vOn, vWorld), cover);
      }`,
  }));
  const road = new THREE.Mesh(cards(new THREE.PlaneGeometry(1, 1, 5, 40)), kit.shader({ ...over, side: THREE.DoubleSide,
    vertexShader: `#include <sea_shape>\nattribute vec4 aLamp; varying vec2 vAt; varying vec3 vWorld, vLamp; varying float vOn; void main() { vAt = position.xy + .5; vLamp = aLamp.xyz; vec2 to = uEye.xz - aLamp.xz; float far = length(to); to /= max(far, .01); vec2 side = vec2(-to.y, to.x);
      float long_ = min(far * .7, 9. + far * .14), wide = mix(1.3, 2.6, vAt.y) + far * .008; vec2 p = aLamp.xz + to * (vAt.y * long_ - .5) + side * (vAt.x - .5) * 2. * wide; vec3 m = seaMove(p, max(far * .004, .3));
      vWorld = vec3(p.x + m.x, m.y - seaFall(p) + .05 + far * .0012, p.y + m.z); vOn = aLamp.w * smoothstep(-1.5, .5, aLamp.y - vWorld.y); gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.); if (aLamp.w < .004) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: `#include <air>\n#include <sea_shape>\nvarying vec2 vAt; varying vec3 vWorld, vLamp; varying float vOn; void main() {
      vec2 lean = vec2(0.); for (int i = 0; i < 3; i++) lean += texture(uSlopes, vec3((vWorld.xz + uDrift) / uTiles[i] + .5 / 128., float(i))).xy;
      // Every ripple that happens to mirror the flame to the eye lights up.
      vec3 n = normalize(vec3(-lean.x, 1., -lean.y)), l = vLamp - vWorld, v = normalize(uEye - vWorld), h = normalize(v + normalize(l)); float far = length(uEye - vWorld);
      float glint = pow(max(dot(n, h), 0.), mix(420., 90., smoothstep(20., 260., far))), rim = .03 + .97 * pow(1. - max(dot(v, h), 0.), 5.), ends = smoothstep(0., .12, vAt.x) * smoothstep(1., .88, vAt.x) * smoothstep(0., .03, vAt.y) * smoothstep(1., .6, vAt.y);
      gl_FragColor = vec4(airGlow(vec3(1., .42, .13) * glint * (.05 + rim) * ends * vOn * mix(3., 26., max(uNight, uDread * .7)) / (1. + dot(l, l) * .010), vWorld), 1.); }`,
  }));
  for (const it of [glow, road]) { it.frustumCulled = false; scene.add(kit.onClear(it)); } road.renderOrder = 1; glow.renderOrder = 25;

  /** Where the flame is while it swings: 'hang' of life_boat.glsl again. */
  const hang = (v, t) => { const a = .16 * Math.sin(t * 1.9) + .05 * Math.sin(t * 4.3), b = .20 * Math.sin(t * 1.5 + 1); v.set(DROP * Math.sin(a), -DROP * Math.cos(a), 0); const y = v.y; v.y = y * Math.cos(b); v.z = -y * Math.sin(b); return v.add(hook); };
  const hook = new THREE.Vector3(...HOOK), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(), m = new THREE.Matrix4(), v = new THREE.Vector3(), all = Array.from({ length: MANY }, () => ({ side: 1, wave: 0 }));
  return {
    update(s, seconds) {
      const dt = Math.min(s.dt || 0, .1); let any = false;
      s.boats.forEach((b, i) => {
        const f = all[i], on = b.lantern > .004 || b.state < 5; any ||= on; q.fromArray(b.quat); p.fromArray(b.pos); m.compose(p, q, on ? one : none); hull.setMatrixAt(i, m); sail.setMatrixAt(i, m);
        // The sail stands to the side the wind blows to, and goes over slowly.
        v.set(1, 0, 0).applyQuaternion(q); const lee = v.x * s.wind[0] + v.z * s.wind[1]; f.side += (THREE.MathUtils.clamp(lee * .6, -1, 1) - f.side) * (1 - Math.exp(-dt * 1.2));
        const state = Math.round(b.state), near = camera.position.distanceTo(p); f.wave += ((state === 2 || state === 3 || (state < 2 && near < 45) ? 1 : 0) - f.wave) * (1 - Math.exp(-dt * 2));
        mood.setXYZW(i, b.lantern, Math.max(b.sail, .12), f.side, f.wave); hang(v, s.time + i * 3.7).applyQuaternion(q).add(p); at.setXYZW(i, v.x, v.y, v.z, on ? b.lantern : 0);
      });
      hull.instanceMatrix.needsUpdate = sail.instanceMatrix.needsUpdate = mood.needsUpdate = at.needsUpdate = true;
      for (const it of [hull, sail, glow, road]) it.visible = any && (s.eye_under < 6);
    },
  };
}
