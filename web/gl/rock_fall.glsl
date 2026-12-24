// Blood that falls: many fine threads joined into a sheet, drawn out as they get faster, parting into ropes and then into beads.
#include <rock_cold>
varying vec3 vWorld, vOut; varying vec4 vFall; // across 0 to 1, meters fallen, meters wide, how much runs
varying vec2 vSeed; // seed, how far it falls before it is all torn
void main() {
  float across = vFall.x, fallen = max(vFall.y, 0.), run = clamp(vFall.w, 0., 2.), torn = fallen / vSeed.y;
  // The pattern falls with the blood, so it stretches as the blood gets faster.
  float late = sqrt(2. * fallen / 9.8 + .6), x = across * vFall.z, t = (late - uTime * 1.15) * .135;
  vec4 a = texture2D(uThreads, vec2(x * .024 + vSeed.x, t + vSeed.x * 3.)), b = texture2D(uThreads, vec2(x * .083 + vSeed.x * 2., t * 1.55 + a.b * .06));
  float ragged = across + (a.b - .5) * mix(.75, .42, uRise) + (b.r - .5) * .12, side = smoothstep(.0, .20, ragged) * smoothstep(1., .80, ragged);
  float body = a.b * .50 + a.r * .28 + b.r * .22, need = mix(.86, .02, run * .5) + (1. - side) * .60 + torn * torn * .62 - smoothstep(30., 0., fallen) * .16;
  float thick = smoothstep(need - .04, need + .30, body), bead = max(a.a, b.a) * smoothstep(.35, .8, torn) * smoothstep(1.25, .8, torn) * side;
  float alpha = max(smoothstep(.0, .22, thick), bead) * smoothstep(0., .05, run) * smoothstep(0., 5., fallen);
  if (alpha < .02) discard;
  vec3 v = normalize(uEye - vWorld), side_ = normalize(cross(vec3(0., 1., 0.), vOut) + 1e-4), n = normalize(vOut + side_ * ((a.g - .5) * 1.7 + (b.g - .5) * 1.5) + vec3(0., (a.b - .5) * .5, 0.));
  if (dot(n, v) < 0.) n = -n;
  vec3 light = uSkyLow * .8 + uSkyHigh * .6 + uSeaLight * .25;
  // Dark where it is thick, clear ruby in a single thread.
  vec3 c = light * mix(vec3(.66, .021, .035), vec3(.055, .0018, .0040), smoothstep(.05, .75, thick)) * (.12 + 1.5 * b.r * b.r + .25 * a.r);
  c += uLightColor * (1. - uRise) * vec3(.16, .007, .011) * b.r * b.r * 2. + uLightColor * vec3(.30, .012, .018) * pow(max(dot(-v, uLightDir), 0.), 3.) * (1. - thick * .7);
  c += skyLight(reflect(-v, n), .25) * (.03 + .4 * pow(clamp(1. - dot(n, v), 0., 1.), 4.)) * vec3(1., .6, .6) + uLightColor * pow(max(dot(n, normalize(uLightDir + v)), 0.), 40.) * .10;
  // Cold light along the edges of it, and in the threads that stand out.
  vec3 cold = coldOn(n, v, 34.); float reach = coldAt(vWorld);
  c += reach * COLD * (vec3(.15, .005, .009) * (1. - thick) + (cold.y * .55 + .10 * smoothstep(.70, .95, b.r)) * vec3(1., .58, .58) * smoothstep(.45, .95, b.r) + cold.z * vec3(.16, .050, .055) + bead * vec3(.30, .10, .11));
  gl_FragColor = vec4(seen(c, vWorld), alpha * mix(.97, .80, clamp(torn, 0., 1.)));
}
