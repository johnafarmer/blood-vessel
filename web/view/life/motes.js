// The drifting glow: a few small living lights in the sea around the eye. Below they hang and turn, by night some come up to the surface, and once the current has begun they all stream one way.
const MANY = 620, TAIL = 8, BOX = 84;

export function create({ scene, kit }) {
  const { THREE } = kit, dice = kit.random(31), at = new Float32Array(MANY * TAIL * 3), rest = new Float32Array(MANY * TAIL * 3);
  for (let i = 0; i < MANY; i++) { const p = [dice(), dice(), dice()], a = dice(), b = dice(); for (let k = 0; k < TAIL; k++) { at.set(p, (i * TAIL + k) * 3); rest.set([a, b, k / TAIL], (i * TAIL + k) * 3); } }
  const gone = { value: new THREE.Vector3() }, flow = { value: new THREE.Vector3() }, to = new THREE.Vector3();
  const it = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(at, 3)).setAttribute('aRest', new THREE.BufferAttribute(rest, 3)), kit.shader({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uGone: gone, uFlow: flow },
    vertexShader: `#include <life>\n#include <sea_shape>\nuniform vec3 uGone, uFlow; attribute vec3 aRest; varying vec3 vWorld, vLight; varying float vSoft;
      void main() {
        const float BOX = ${BOX.toFixed(1)}; float t = uTime * .25, a = aRest.x * 6.283, fast = length(uFlow); bool under = uEyeUnder > 0.;
        vec3 q = position * BOX + uGone * (.7 + .6 * aRest.y) + vec3(sin(t + a), .7 * sin(t * .8 + a * 3.), cos(t * 1.1 + a * 2.)) * 1.6;
        vWorld = uEye + mod(q - uEye, BOX) - BOX * .5; float edge = smoothstep(.5, .36, max(abs(vWorld.x - uEye.x), abs(vWorld.z - uEye.z)) / BOX);
        // The tail lies where it was a moment ago.
        vWorld -= uFlow * aRest.z * .17;
        if (!under) { vec2 p = vWorld.xz; vec3 m = seaMove(p, .4); vWorld = vec3(p.x + m.x, m.y - seaFall(p) + .02, p.y + m.z); }
        else edge *= smoothstep(-.2, -2., vWorld.y) * outsideShip(vWorld);
        float pick = pow(aRest.y, 7.), beat = pow(.5 + .5 * sin(uTime * (.5 + 1.4 * aRest.x) + a * 7.), 2.5), light = mix(.5, 2.4, pick) * (.18 + beat) * mix(.45, 1.1, uNight) * edge;
        if (!under) light *= smoothstep(.35, .9, uNight) * step(aRest.y, .45) * 1.6 * beat;
        light *= aRest.z == 0. ? 1. : smoothstep(.6, 4., fast) * .55 * (1. - aRest.z);
        vec4 v = viewMatrix * vec4(vWorld, 1.); float far = -v.z, px = mix(.008, .030, pick) * projectionMatrix[1][1] * uScreen.y * .5 / far, keep = min(px / 1.1, 1.); vSoft = smoothstep(1.4, 4., px);
        vLight = mix(PERIWINKLE, vec3(.86, .92, 1.), beat * .7) * light * mix(keep, 1., .25) * smoothstep(.8, 2.6, far) * mix(1., .38, vSoft); gl_Position = projectionMatrix * v; gl_PointSize = clamp(px * (1.4 + vSoft), 1.1, 22.) * 2.2;
        if (light < .003 || far < .5) gl_Position = vec4(2., 2., 2., 1.);
      }`,
    fragmentShader: `#include <life>\nvarying vec3 vWorld, vLight; varying float vSoft; void main() { vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard; float shape = mix(smoothstep(1., .3, r), (exp(-r * 14.) + .22 * exp(-r * 3.)) * (1. - r), vSoft); gl_FragColor = vec4(airGlow(vLight * shape * 1.6, vWorld), 1.); }`,
  }));
  it.frustumCulled = false; it.renderOrder = 9; scene.add(kit.onClear(it));
  return {
    update(s) {
      const dt = Math.min(s.dt || 0, .1); to.set(s.void_pos[0] - s.eye_pos[0], (-40 - s.eye_pos[1]) * .2, s.void_pos[2] - s.eye_pos[2]); const far = to.length() || 1;
      // It begins in the quiet, and grows with the pull.
      const fast = s.beat >= 5 ? 1.6 + 3.2 * Math.min(s.beat - 5 + s.beat_part, 1) + 9 * s.drain : 0; to.multiplyScalar(fast / far);
      flow.value.lerp(to, 1 - Math.exp(-dt * .6)); gone.value.addScaledVector(flow.value, dt); it.visible = s.eye_under > 0 || s.night > .35;
    },
  };
}
