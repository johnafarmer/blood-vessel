// What everything alive has in common: its colors, how far its light carries, and the soft round shape of a speck.
#ifndef OCEAN_LIFE
#define OCEAN_LIFE
#include <air>
#include <noise>
const vec3 PERIWINKLE = vec3(.36, .42, .98), PEARL = vec3(.86, .86, 1.), LAVENDER = vec3(.60, .46, .92), WARM = vec3(1., .80, .66);

/** A number times itself. pow leaves open what comes of a number below 0. */
float sq(float x) { return x * x; }

/** Pearl changes its color a little with the angle, and never leaves pink, cream and pale blue. */
vec3 opal(float x) { return vec3(.84, .82, .95) + vec3(.16, .12, .10) * cos(6.2831853 * (x + vec3(0., .36, .66))); }

/** Something that covers `a` of what is behind it. Its own light reaches as far as that of living things, and the blood in between lies over it. Already multiplied by `a`. */
vec4 living(vec3 light, float a, vec3 world) {
  vec3 between = airClear(vec3(0.), world);
  return vec4(airGlow(light, world) + between * a, a);
}

/** 0 inside the shut ship, where no sea is, and 1 outside of her. */
float outsideShip(vec3 world) {
  if (uFold < .6) return 1.;
  vec3 s = (uShipBack * vec4(world, 1.)).xyz; float wide = 5.9 * sqrt(max(1. - pow(abs(s.z + 1.) / 25., 3.), 0.));
  return max(max(smoothstep(-.4, .4, abs(s.x) - wide), step(9.6, s.y)), step(s.y, -3.4));
}

/** Light from above on a wet thing, with a soft window in it that moves as the surface does. */
vec3 wetLight(vec3 world, vec3 n, vec3 v, float tight) {
  vec3 r = reflect(-v, n), h = normalize(uLightDir + v);
  float above = smoothstep(.15, .95, r.y), window = pow(max(dot(n, h), 0.), tight);
  // Pearl sends back less of the red than there is.
  vec3 fall = uSeaLight * lightDown(-world.y * .6); fall = mix(fall, vec3(dot(fall, vec3(.45, .4, .15))), .65);
  return fall * vec3(.95, .88, 1.05) * above + (uLightColor * lightReach(world) + fall) * window;
}
#endif
