// What the stone was all along: old ivory, and the light and wetness that show it.
#ifndef OCEAN_ROCK_IVORY
#define OCEAN_ROCK_IVORY
#include <rock_cold>
#include <rock_look>
/** Polished by the sea, with fibres along it, stained where it is closed in. `line` is how far a fibre stands out, 0 to 1. */
Skin ivory(vec3 p, float line, float open) {
  float stain = drift(p * vec3(.03, .012, .03) + 7.);
  vec3 c = mix(vec3(.235, .110, .070), vec3(.96, .72, .565), smoothstep(.22, .74, line * .80 + stain * .30)) * (.80 + .35 * line);
  return Skin(mix(c * vec3(.55, .25, .20), c, smoothstep(.15, .75, open)), .24);
}
#endif
