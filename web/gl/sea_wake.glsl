// What the ship leaves on the surface, kept as two pictures seen from above by web/view/wake.js.
//   uWake     x height in meters, y froth, z how freshly torn open, w how much of the surface there is hers
//   uWakeWay  where in the wake a place is: x how far out, 1 is the arm, y meters along her path, z 1 to starboard and 0 to port, w meters behind the stem
#ifndef OCEAN_WAKE
#define OCEAN_WAKE
uniform sampler2D uWake, uWakeWay;
// The middle of the picture in the world, one over how many meters it is across, and how many meters a point of it is.
uniform vec4 uWakeAt;
vec4 wakeAt(vec2 p, float lod) {
  vec2 q = (p - uWakeAt.xy) * uWakeAt.z; vec2 e = smoothstep(.5, .46, abs(q));
  return e.x * e.y > 0. ? textureLod(uWake, q + .5, lod) * e.x * e.y : vec4(0.);
}
#endif
