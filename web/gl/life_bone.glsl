// What is solid in a lantern skate: mauve pearl on the ridges, old ivory along the edges, wine in the hollows. It is half clear itself, so it is dark where it faces the eye.
#include <life>
#include <life_swim>
varying vec3 vWorld, vNormal2, vPlace; varying vec4 vHow;
// Glow, and how much of the detail is worth drawing from here.
uniform vec2 uShine;
uniform vec4 uAir;
void main() {
  vec3 v = normalize(uEye - vWorld), n = normalize(vNormal2); if (dot(n, v) < 0.) n = -n;
  float nv = clamp(dot(n, v), 0., 1.), rim = pow(1. - nv, 3.5), side = pow(1. - nv, 1.3), kind = floor(vHow.y + .5), near = uShine.y;
  float glow = uShine.x, dying = uMood.x, open = uSwim.z, hurt = uSwim.w, t = clamp(vHow.z, 0., 1.);
  // Light leaves from the tips inward and gathers in the pearl.
  float from = length((vPlace - uPearl) * vec3(1., 1., .8)), lit = 1. - smoothstep(.0, .10, from - (1. - dying * 1.25) * .62) * step(.001, dying);

  // Long lines of growth from the neck to the beak.
  vec3 q = vec3(vPlace.xy * 78., vPlace.z * 6.); q.xy += vPlace.z * 9.; float lines = fbm(q), fine = mix(.5, noise(vPlace * vec3(360., 360., 24.)), near), ridge = smoothstep(.36, .62, lines + (fine - .5) * .22);
  vec3 mauve = mix(vec3(.50, .40, .66), vec3(.62, .60, .92), smoothstep(-.2, .8, n.y)), ivory = vec3(.94, .70, .56), wine = vec3(.150, .045, .085);
  vec3 bone = mix(wine, mix(mauve, ivory, .30 * ridge), mix(.45 + .55 * ridge, 1., .5 * (1. - uAge))); float power = .30; bool head = kind == 0. && vHow.w > .9;
  // The head is of the same stuff as the fins: lavender and pearl, darker under a clean line of brow, rose along the gums.
  float brow = head && vHow.x < 0. ? exp(-pow((vPlace.y - .0225 + max(-vPlace.z - .22, 0.) * .075) * 330., 2.)) : 0.;
  if (head) { vec3 lav = mix(vec3(.52, .43, .88), vec3(.80, .78, 1.), smoothstep(-.1, .9, n.y)); bone = mix(mix(lav, opal(nv * .8 + vPlace.z * 2.4), .35) * (.62 + .38 * ridge), vec3(.98, .62, .66), .40 * smoothstep(.012, -.004, abs(vPlace.y + .004) - .002)); power = .92; }
  if (kind == 1.) { bone = mix(vec3(.62, .42, .38), vec3(.98, .94, .96), smoothstep(.0, .5, t)); power = .52; }
  if (kind == 3.) { bone = mix(ivory, vec3(.80, .78, 1.), .35 + .4 * sin(t * 9. + vHow.w * 6.)); power = .22 + .30 * open; }
  if (kind == 4.) { bone = mix(mix(ivory, mauve, .25), vec3(.80, .82, 1.), smoothstep(.15, .9, t)); power = .50 + .5 * pow(side, 2.); }

  float shade = mix(.30, 1., smoothstep(-.7, .8, n.y)) * mix(.42, 1.2, side); vec3 c = bone * shade * power * (.5 + .7 * glow);
  // The pearl warms what stands around it.
  float reach = exp(-dot(vPlace - uPearl, vPlace - uPearl) * 170.), last = 1. - smoothstep(.55, .75, dying);
  c += bone * vec3(1., .86, .76) * reach * (.08 + .22 * open + .3 * dying * last) * side;
  // Light only catches on edges and along the ridges.
  c += rim * mix(vec3(.70, .66, .98), ivory, .35) * .42 * (.5 + .6 * glow) * (.45 + .55 * smoothstep(-.6, .5, n.y));
  vec3 r = reflect(-v, n); float streak = smoothstep(.80, .95, r.y + (lines - .5) * .5) * ridge;
  c += vec3(.80, .82, 1.) * streak * .22 * glow + wetLight(vWorld, n, v, 160.) * .28 * (.25 + rim);
  c += vec3(.86, .86, 1.) * brow * .34 * (.4 + .6 * glow);
  // When it opens, the light of the pearl comes up its throat and lies on the gums and teeth.
  float throat = exp(-max(uHinge.z + .02 - vPlace.z, 0.) * 15.) * uSwim.y * (.25 + .75 * open), gum = head ? (vHow.x > 0. ? smoothstep(-.024, -.014, vPlace.y) : smoothstep(.012, .002, vPlace.y)) : kind == 1. ? 1. : 0.;
  c += mix(vec3(1., .74, .72), vec3(.78, .76, 1.), .5) * throat * gum * 1.6 * glow;
  // The gills: three short slits behind the jaw with light behind them.
  if (kind == 0. && vHow.w > .9) {
    float z = vPlace.z - vPlace.y * .55 + .165 - vPlace.y * vPlace.y * 14., x = z * 120., slit = 1. - smoothstep(.11, .11 + fwidth(x) * 1.2, abs(fract(x) - .5)); slit *= step(0., x) * step(x, 3.) * smoothstep(.028, .020, abs(vPlace.y - .004));
    c = mix(c, vec3(.58, .66, 1.) * (.55 + .45 * sin(uTime * 1.6 - floor(x) * .9)) * 1.3 * glow, slit * near);
  }
  c *= lit * (1. + 1.0 * (1. - near)); c += hurt * PERIWINKLE * rim * .30;
  if (uAir.x > 0.) c += uAir.x * (uLightColor * (pow(max(dot(n, normalize(uLightDir + v)), 0.), 50.) * 1.6 + .10 * max(dot(n, uLightDir), 0.)) + skyLight(reflect(-v, n), .2) * (.06 + .6 * rim)) * mix(vec3(1.), vec3(.9, .25, .28), uAir.z * .6);
  if (kind == 2.) {
    // A small bright eye: amber around a slit, a wet light on it.
    float ring = pow(1. - nv, 1.2), slit = smoothstep(.10, .30, abs(dot(n, normalize(cross(v, vec3(0., 1., 0.)))) ));
    c = mix(vec3(.010, .003, .004), mix(vec3(1.5, .62, .10), vec3(.60, .09, .03), smoothstep(.10, .62, ring)), slit) * (.35 + .65 * (1. - dying)) * (1. - smoothstep(.65, 1., ring) * .8);
    c += vec3(1., .90, .84) * pow(max(dot(reflect(-v, n), normalize(vec3(.2, 1., .1) + v * .5)), 0.), 60.) * 2.4 + vec3(1., .36, .06) * pow(max(1. - abs(ring * 2. - .7), 0.), 8.) * .35 * (1. - dying);
  }
  float gone = smoothstep(.42, .70, dying); if (gone > 0. && noise(vPlace * 60.) * .96 < gone * 1.1 - .06) discard;
  gl_FragColor = living(c, 1., vWorld);
}
