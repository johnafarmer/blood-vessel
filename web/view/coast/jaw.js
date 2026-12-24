// The wall under the coast, from far left around the back of the strait to far right: black rock in buttresses that nobody sees by day but who dives for it.
// When the coast rises, this is what comes up under it.
import { BLEND, FAR, LIP } from './wall.js';
const LAST = LIP.length - 1;

const WALL = `
#define POINTS ${LIP.length}
uniform vec2 uLip[POINTS]; uniform float uFar[POINTS]; uniform vec4 uPart;
vec2 lipAt(float t) { ALONG(uLip, POINTS, t, vec2) }
float farAt(float t) { float i = clamp(floor(t), 0., float(POINTS) - 2.); return mix(uFar[int(i)], uFar[int(i) + 1], t - i); }
void place(vec2 q, out vec3 p, out vec4 look) {
  const float EDGE = .16;
  float t = mix(uPart.x, uPart.y, q.x), e = .02;
  vec2 lip = lipAt(t), along = normalize(lipAt(min(t + e, float(POINTS - 1))) - lipAt(max(t - e, 0.))), out_ = vec2(-along.y, along.x);
  float s = farAt(t), back = 1. - min(q.y / EDGE, 1.), down = max(q.y - EDGE, 0.) / (1. - EDGE), d = 720. * pow(down, 1.22);
  float middle = smoothstep(9.5, 12., t) * smoothstep(15., 12.6, t);
  float ends = smoothstep(2.2, 0., t) + smoothstep(${LAST - 2.2}, ${LAST}., t);
  vec4 l; float cliff = strata(vec2(s, -d) * 1.1, .95, 60., l) * .85;
  // Buttresses that stand out from the top to the bottom, with deep dark between them.
  float wander = (noise(vec2(s * .013, d * .006)) - .5) * 40.; Column big = column((s + wander) / 74., 9.), small = column((s + wander * 1.5) / 25., 12.);
  float mass = (1. - pow(abs(big.across), 2.)) * mix(16., 40., hash(vec2(big.id, 2.))) + (1. - pow(abs(small.across), 2.)) * 9. - 34. + (ridged(vec3(s * .012, d * .005, 2.)) - .4) * 22.;
  float relief = cliff + mass;
  // Leans back under the lip, then comes forward again on the way down.
  float reach = -34. * smoothstep(0., 170., d) + 150. * pow(d / 720., 2.1), from = smoothstep(0., 26., d);
  vec2 flat_ = lip + out_ * (reach * from + relief * from + (cliff * .5) * (1. - from) * step(.001, d));
  float y = mix(-13., -46., middle) - 60. * ends;
  if (q.y < EDGE) {
    // The top of it: broken land that runs back from the lip.
    flat_ = lip - out_ * pow(back, 1.4) * mix(420., 150., middle);
    float crag = ridged(vec3(flat_ * .010, 5.));
    y += (crag - .62) * 24. * smoothstep(0., .12, back) - 40. * smoothstep(.75, 1., back);
    look = vec4(.5 + .4 * (crag - .5), 0., 0., 0.);
  } else {
    // The edge itself is broken, here a notch and there a tooth.
    y -= d - (18. * smoothstep(0., 14., d) * (hash(vec2(small.id, 5.)) - .4) + 7. * noise(vec2(s * .09, 1.))) * smoothstep(80., 0., d);
    look = vec4(l.x, l.y, l.z, smoothstep(.4, .9, noise(vec2(s * .035, 7.))));
  }
  p = vec3(flat_.x, y, flat_.y);
}`;

export function create({ scene, kit, coast }) {
  const { THREE } = kit, { bakery } = coast, parts = [];
  for (const [name, from, to, size, mesh] of [['left', 0, 10, [2048, 768], [480, 200]], ['back', 10, 14, [768, 512], [160, 80]], ['right', 14, LAST, [2048, 768], [440, 200]]]) {
    const it = bakery.skin({ name: `jaw ${name}`, code: WALL, size, mesh, around: false, flip: true, uniforms: { uLip: { value: LIP.map((p) => new THREE.Vector2(...p)) }, uFar: { value: FAR }, uPart: { value: new THREE.Vector2(from, to) } } });
    const near = new THREE.Mesh(it.shape, kit.shader({
      side: THREE.DoubleSide,
      vertexShader: `#include <rock_bones>\nvarying vec2 vSkin; varying vec3 vSide, vWorld, vPlace; uniform vec2 uPart;
        void main() { vSkin = uv; vPlace = position; float t = mix(uPart.x, uPart.y, uv.x);
          vSide = vec3(1. - smoothstep(${BLEND[0]}, ${BLEND[1]}, t), 0., smoothstep(${BLEND[2]}, ${BLEND[3]}, t)); vSide.y = 1. - vSide.x - vSide.z;
          vWorld = risen(position, vSide); gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.); }`,
      fragmentShader: '#include <rock_jaw>',
      uniforms: { ...coast.bones, ...coast.told, uPart: { value: new THREE.Vector2(from, to) }, uSkinNormal: { value: it.normal }, uSkinLook: { value: it.look }, uStoneGrain: { value: coast.grain }, uCoastCloud: { value: coast.cloud }, uThreads: { value: coast.threads } },
    }));
    const mid = new THREE.Mesh(it.mid, near.material); for (const m of [near, mid]) { m.frustumCulled = false; scene.add(m); } parts.push([near, mid]);
  }
  return {
    update(s) {
      const seen = s.rise > 0 || (s.eye_under > -4 && s.eye_pos[2] < -1800), close = Math.hypot(s.eye_pos[0] - 80, s.eye_pos[2] + 2600) < 500;
      for (const [near, mid] of parts) { near.visible = seen && close; mid.visible = seen && !close; }
    },
  };
}
