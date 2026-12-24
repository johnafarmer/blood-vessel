// Three shapes of everything that closes over the deck: open, halfway, shut. uRib says how far each pair of ribs is, uSeat how the wheel sees them.
#include <shared>
attribute vec3 aMid, aShut, aMidOut, aShutOut; attribute vec3 aRib;
uniform float uRib[6]; uniform float uSeat, uTight, uSwim;
/** aRib: the pair before, the pair behind, and how far between them. */
float shutting() { return mix(uRib[int(aRib.x + .5)], uRib[int(aRib.y + .5)], aRib.z); }
void closing(float f, inout vec3 p, inout vec3 n) {
  float a = (1. - f) * (1. - f), b = 2. * f * (1. - f), c = f * f;
  p = p * a + aMid * b + aShut * c; vec3 o = n * a + aMidOut * b + aShutOut * c; n = dot(o, o) > 1e-8 ? normalize(o) : vec3(0., 1., 0.);
}
