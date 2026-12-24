// The last cold light, from the upper right and a little behind, on whatever stands up into it, and what haze leaves of a thing that rises.
#ifndef OCEAN_ROCK_COLD
#define OCEAN_ROCK_COLD
#include <air>
uniform float uRise, uClose, uChange, uGap;
uniform sampler2D uCoastCloud, uThreads;
const vec3 COLD = vec3(.86, .90, 1.);
/** Cloud over a place, 0 to 1 and about .47 in the middle: one look into a picture, cut slantwise through space. `p` counts in cells. */
float drift(vec3 p) { return texture2D(uCoastCloud, (p.xy + p.z * vec2(.62, .37)) * .25).r - .04; }
/** How much of the cold light gets to a place: most of it high up, some of it further down, little in the hollow behind but on the rim itself. */
float coldAt(vec3 world) { return uRise * (1. - uClose * .8) * (1. - uGap) * mix(.50, 1.5, smoothstep(140., 620., world.y)) * mix(1., .34, smoothstep(-2700., -3050., world.z)); }
/** What a dull surface gets of it, and what a wet one throws back. x: spread, y: glint, z: rim. */
vec3 coldOn(vec3 n, vec3 v, float sharp) {
  vec3 key = normalize(vec3(.62, .66, .34)), back = normalize(vec3(.55, .62, -.56));
  float spread = pow(clamp(dot(n, key) * .74 + .28, 0., 1.), 1.9), glint = pow(max(dot(n, normalize(key + v)), 0.), sharp);
  float rim = pow(clamp(1. - dot(n, v), 0., 1.), 3.) * smoothstep(-.1, .7, dot(n, back));
  return vec3(spread, glint, rim);
}
/** What rises stands clearer than anything else there. */
vec3 seen(vec3 c, vec3 world) { vec3 far = air(c, world); return uEyeUnder > 0. ? far : mix(far, c, .62 * uRise); }
/** The same for a surface that goes through air() by itself: to be taken away from its light. */
vec3 veiled(vec3 world) { if (uRise < .01 || uEyeUnder > 0.) return vec3(0.); vec3 veil = air(vec3(0.), world); return veil / max(air(vec3(1.), world) - veil, vec3(.06)) * .62 * uRise; }
/** At the very end the only light comes in through the gap, from astern of the hooks: it draws their edges, and shines in what is wet. */
vec3 gapOn(vec3 world, vec3 n, vec3 v, vec3 c, float wet) {
  if (uGap <= 0.) return vec3(0.);
  vec3 to = normalize(vec3(0., 60., -700.) - world); float rim = pow(clamp(1. - abs(dot(n, v)), 0., 1.), 2.2), over = pow(max(dot(to, -v), 0.), 2.);
  return uGap * vec3(.50, .54, .62) * (c * max(dot(n, to) * .7 + .3, 0.) * 1.1 + rim * (.10 + .75 * over) * mix(.30, .85, wet) + pow(max(dot(n, normalize(to + v)), 0.), 24.) * .5 * wet);
}
#endif
