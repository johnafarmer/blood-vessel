// How the small boats move, and the light of their lanterns. Every place is the boat's own: nine meters long, bow -Z.
#ifndef OCEAN_BOAT
#define OCEAN_BOAT
#include <shared>
// Light of the lantern, sail, which side the sail stands to, and how hard they wave.
attribute vec4 aBoat;
varying vec4 vBoat;
const vec3 HOOK = vec3(0., 2.92, 3.52), LAMP = vec3(0., 2.42, 3.52);
float ownTime(float which) { return uTime + which * 3.7; }
/** A swing around the hook, as if hung. */
vec3 hang(vec3 p, float t) { vec3 d = p - HOOK; float a = .16 * sin(t * 1.9) + .05 * sin(t * 4.3), b = .20 * sin(t * 1.5 + 1.); d.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * d.xy; d.zy = mat2(cos(b), sin(b), -sin(b), cos(b)) * d.zy; return HOOK + d; }
#endif
