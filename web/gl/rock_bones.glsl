// How a place of the morning's coast moves when it rises: `side` says how much it belongs to the left, to the back and to the right.
#ifndef OCEAN_ROCK_BONES
#define OCEAN_ROCK_BONES
uniform mat4 uLeft, uRight, uBack;
uniform vec3 uBowLeft, uBowRight;
uniform float uLean;
/** For the tips of the hooks, which bow as well. */
vec3 bowed(vec3 p, vec3 bow) { if (bow.y == 0.) return p + vec3(bow.z * uLean, 0., 0.); float up = max((p.y - bow.x) / (bow.y - bow.x), 0.), over = bow.z * uLean; return p + vec3(over, -abs(over) * .22, 0.) * up * up; }
/** Far out on both sides the land comes down in broken steps and goes on under the sea. As the sides lean in, their ends would swing up into the air without it. */
float shoulder(vec3 p) {
  float u = p.x < 0. ? (-p.x - 690.) / 870. : (p.x - 640.) / 930.; if (u <= 0.) return 0.;
#ifdef SOFT
  // What is stretched over it goes down in one line.
  return (min(u, 1.2) * 640. + 46. * smoothstep(.02, .3, u)) * uLean;
#endif
  // No two steps alike, and what lies further back comes down a little later.
  float back = p.z * .0016 + 4., k = u * 8. + .5 * sin(u * 17. + 1.) + .3 * sin(u * 41.) + back, stair = (floor(k) + smoothstep(.55, .92, fract(k)) - back) / 8.;
  return max(mix(u, stair, .62 * smoothstep(0., .14, u)) + .012 * sin(p.x * .11) * sin(p.x * .037), 0.) * 640. * uLean;
}
vec3 risen(vec3 p, vec3 side) { p.y -= shoulder(p); return ((uLeft * side.x + uBack * side.y + uRight * side.z) * vec4(p, 1.)).xyz; }
#endif
