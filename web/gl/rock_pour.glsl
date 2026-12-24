// Blood that comes off the coast as it rises: a heavy dark sheet at the lip, glossy, in broad folds that slide down it. Lower it grows thin and tears into a veil, and the last third
// is threads and beads.
#include <rock_cold>
varying vec3 vWorld, vOut; varying vec4 vFall; // across 0 to 1, meters fallen, meters wide, how much runs
varying vec2 vSeed; // seed, how far it falls before it is all torn
/** How thick it is: broad folds, and lesser ones in them. */
float folds(vec2 p) { return texture2D(uCoastCloud, p * vec2(.018, .10)).r * .62 + texture2D(uCoastCloud, p * vec2(.052, .17) + .4).r * .38; }
void main() {
  float x = vFall.x * vFall.z, fallen = max(vFall.y, 0.), run = min(vFall.w, 1.6), torn = fallen / vSeed.y * (.55 + 1.05 * texture2D(uCoastCloud, vec2(x * .021 + vSeed.x * 5., vSeed.x)).r + .35 * texture2D(uCoastCloud, vec2(x * .10, vSeed.x * 3.)).r - .16), late = sqrt(2. * fallen / 9.8 + .8), t = late - uTime * .85;
  vec2 p = vec2(x + vSeed.x * 40., t); float e = 1.4, h = folds(p), lean = folds(p + vec2(e, 0.)) - folds(p - vec2(e, 0.)), fall_ = folds(p + vec2(0., .08)) - folds(p - vec2(0., .08));
  vec4 a = texture2D(uThreads, vec2(x * .026 + vSeed.x, t * .10)), b = texture2D(uThreads, vec2(x * .071 + vSeed.x * 2., t * .17));
  float veil = smoothstep(.34, .72, torn), threads = smoothstep(.62, 1., torn);
  float side = min(vFall.x, 1. - vFall.x) * vFall.z - (h - .36) * mix(8., 26., veil) * min(vFall.z / 30., 1.) - (1. - run) * vFall.z * .4;
  // First holes, where it was thinnest, then only what is held in a thread.
  float body = mix(h * 1.6, a.b * .62 + b.r * .42, veil * .85), need = mix(-.4, .60, veil) + threads * .34;
  float thick = clamp((body - need) * mix(1.5, 2.6, veil), 0., 1.) * smoothstep(0., mix(5., 2., veil), side), bead = max(a.a, b.a) * threads * smoothstep(1.3, 1., torn) * smoothstep(0., 4., side);
  float alpha = max(smoothstep(.0, .20, thick), bead) * smoothstep(0., .1, run);
  if (alpha < .02) discard;
  vec3 v = normalize(uEye - vWorld), across = normalize(cross(vec3(0., 1., 0.), vOut) + 1e-4);
  // It bends over the lip and shines there.
  vec3 n = normalize(vOut * .8 + across * (-lean * mix(5., 4., veil) + (a.g - .5) * mix(.10, 1.1, veil)) + vec3(0., fall_ * .8 + 1.3 * smoothstep(34., 0., fallen), 0.)); if (dot(n, v) < 0.) n = -n;
  vec3 light = uSkyLow * .8 + uSkyHigh * .6 + uSeaLight * .25; float reach = coldAt(vWorld), thin = 1. - smoothstep(.05, .85, thick);
  vec3 c = light * mix(vec3(.075, .0022, .0045), vec3(.46, .013, .023), thin * thin * mix(.22, .9, veil) + bead * .5) + reach * COLD * vec3(.16, .0045, .008) * thin * thin * mix(.2, 1., veil);
  vec3 cold = coldOn(n, v, mix(95., 44., veil)); float f = .030 + .32 * pow(clamp(1. - dot(n, v), 0., 1.), 4.);
  c += skyLight(reflect(-v, n), .16) * f * vec3(1., .62, .63) * mix(1., .5, veil);
  c += reach * COLD * (cold.y * mix(.62, .30 * b.r, veil) * vec3(1., .60, .61) + cold.x * vec3(.030, .0011, .0022) + cold.z * vec3(.26, .06, .068) + bead * vec3(.22, .07, .08));
  c += gapOn(vWorld, n, v, vec3(.05, .002, .004), .6) * vec3(1., .5, .5);
  float back = smoothstep(-2900., -3200., vWorld.z) * smoothstep(.25, .75, uRise);
  gl_FragColor = vec4(mix(seen(c, vWorld), c * .5, back), alpha * mix(1., .78, veil));
}
