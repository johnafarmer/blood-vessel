// Blood in the air: beads, ropes between them, torn sheets of many small drops, and mist. Each flies its own curve from where it was flung, worked out here from
// that one moment.
//   aFrom  where it was flung, and when      aGo   how fast, and how large it is
//   aNext, aBack  the same for the bead a rope hangs on       aKind  0 bead, 1 rope, 2 sheet, 3 mist, how long it lives, and a chance
#include <shared>
#ifdef VERTEX
attribute vec4 aFrom, aGo, aNext;
attribute vec3 aKind, aBack;
uniform float uNow;
varying vec2 vQ; varying vec4 vLook; varying vec3 vWorld; varying vec2 vKind;
/** The air takes a little of the speed, more from what is small. */
vec3 flies(vec3 from, vec3 go, float t, float drag, float falls) { float k = (1. - exp(-drag * t)) / drag; return from + go * k + vec3(uWind.x, 0., uWind.y) * (t - k) * .5 - vec3(0., 9.81 * falls / drag * (t - k), 0.); }
void main() {
  float t = uNow - aFrom.w, life = aKind.y, part = t / life; vQ = position.xy; vKind = vec2(aKind.x, aKind.z); vLook = vec4(part, 1., t, 0.); vWorld = aFrom.xyz;
  if (t < 0. || part > 1.) { gl_Position = vec4(0., 0., 2., 1.); return; }
  bool rope = aKind.x > .5 && aKind.x < 1.5, mist = aKind.x > 2.5; float drag = mist ? 2.2 : aKind.x > 1.5 ? .9 : .32, falls = mist ? .10 : 1.;
  vec3 a = flies(aFrom.xyz, aGo.xyz, t, drag, falls), b = rope ? flies(aNext.xyz, aBack, uNow - aNext.w, drag, falls) : flies(aFrom.xyz, aGo.xyz, t - .006, drag, falls);
  vec4 p = viewMatrix * vec4(a, 1.), q = viewMatrix * vec4(b, 1.); float size = aGo.w;
  if (aKind.x > 1.5) {
    size *= mist ? .5 + 1.9 * sqrt(part) : .55 + 1.5 * part; vec2 way = normalize(q.xy - p.xy + vec2(1e-4)); if (mist) way = vec2(cos(aKind.z * 40.), sin(aKind.z * 40.));
    p.xy += mat2(way, vec2(-way.y, way.x)) * (vQ * size * vec2(mist ? 1. : 1.35, 1.)); vWorld = a; vLook.y = smoothstep(.6, 2.2, -p.z);
  } else {
    // A thread between two places, rounded at its ends. What is thinner than a pixel is drawn one wide and lets more through.
    vec2 along = q.xy - p.xy; float far = length(along); along = far > 1e-5 ? along / far : vec2(1., 0.); vec2 side = vec2(-along.y, along.x);
    size *= rope ? 1. - .8 * part : 1. - .3 * part; float least = -p.z * uScreen.w * .62 * .84; vLook.y = min(size / least, 1.); size = max(size, least); float end = vQ.x * .5 + .5;
    p = mix(p, q, end); p.xy += along * vQ.x * size + side * vQ.y * size; vWorld = mix(a, b, end); vLook.w = far / size;
  }
  gl_Position = projectionMatrix * p;
}
#else
#include <air>
#include <noise>
uniform sampler2D uDrops;
varying vec2 vQ; varying vec4 vLook; varying vec3 vWorld; varying vec2 vKind;
void main() {
  vec3 v = normalize(uEye - vWorld); float back = pow(max(dot(-v, uLightDir), 0.), 4.), cover; vec3 n;
  if (vKind.x > 2.5) {
    // Mist: soft ruby air, pinker where it is thick, gone before it has an edge.
    float r = length(vQ), torn = texture2D(uGrain, vQ * .11 + vKind.y * 13.).a; cover = smoothstep(1., .1, r) * smoothstep(.30, .72, torn) * smoothstep(0., .12, vLook.x) * pow(1. - vLook.x, 1.4) * vLook.y * .22;
    // Where it meets something solid it thins out, or the edge would show.
    cover *= smoothstep(0., 1.6, metersAhead(texture2D(uSceneDepth, gl_FragCoord.xy * uScreen.zw).x) - metersAhead(gl_FragCoord.z)); if (cover < .004) discard;
    vec3 m = (uSeaLight * .8 + uSkyLow * .30) * vec3(.62, .150, .195) + uLightColor * vec3(.62, .20, .22) * (.12 + .7 * back) + vec3(.06, .07, .17) * uNight * (1. - uLightLoss) * .5;
    gl_FragColor = vec4(airClear(m, vWorld), cover); return;
  }
  if (vKind.x > 1.5) {
    vec2 q = vQ * .5 + .5; vec4 drops = texture2D(uDrops, q * .5 + vec2(floor(vKind.y * 2.), floor(fract(vKind.y * 7.) * 2.)) * .5);
    // It tears open from its thin places, and is gone.
    float hold = drops.a * smoothstep(1., .55, length(vQ)), cut = mix(.12, .95, pow(vLook.x, 1.15)); cover = smoothstep(cut, cut + .16, hold) * smoothstep(1., .6, vLook.x) * .60 * vLook.y; n = vec3(drops.xy * 2. - 1., .7);
  } else {
    float x = max(abs(vQ.x) * (1. + vLook.w * .5) - vLook.w * .5, 0.); vec2 e = vec2(x * sign(vQ.x), vQ.y); float r = dot(e, e); if (r > 1.) discard;
    cover = smoothstep(1., .55, r) * (vKind.x > .5 ? smoothstep(1., .5, vLook.x) : 1.) * mix(.25, 1., vLook.y) * vLook.y; n = vec3(e.x, e.y, sqrt(max(1. - r, 0.)));
  }
  if (cover < .02) discard;
  n = normalize(n); vec3 nw = normalize((vec4(n, 0.) * viewMatrix).xyz); float rim = 1. - max(n.z, 0.), chance = vKind.x > .5 ? .35 : hash(vec2(vKind.y * 57.3, 1.7));
  // Clear ruby: dark where it is thick, lit through where it is thin, and one small light on it.
  vec3 c = (uSeaLight * .8 + uSkyLow * .30) * vec3(.230, .0066, .0170) * (.30 + .8 * rim) + uLightColor * vec3(.72, .024, .046) * (.10 + back * 1.1) * (.25 + .75 * rim);
  c *= mix(.5, 1.25, chance); c += skyLight(reflect(-v, nw), .3) * (.035 + .30 * rim * rim) * vec3(1., .66, .72) + uLightColor * pow(max(dot(nw, normalize(uLightDir + v)), 0.), 50.) * .45 * vec3(1., .55, .5);
  c += vec3(.34, .36, 1.) * uNight * (1. - uLightLoss) * step(.955, hash(vec2(vKind.y * 91.7, 3.1))) * (vKind.x < .5 ? 2.4 : 0.);
  gl_FragColor = vec4(airClear(c, vWorld), cover);
}
#endif
