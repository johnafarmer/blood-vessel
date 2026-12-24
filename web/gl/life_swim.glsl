// How a lantern skate moves its whole body: the wave through the fins, the jaw, the turn, the dash, the flinch and the last fall. One unit is its span.
#ifndef OCEAN_SWIM
#define OCEAN_SWIM
// Phase of the wings, jaw, open, hurt.
uniform vec4 uSwim;
// Dying, dash, turn to starboard, climb.
uniform vec4 uMood;
uniform vec3 uHinge, uPearl;
uniform float uAge;

vec3 swim(vec3 p, vec4 how) {
  if (how.y > 2.5 && how.y < 3.5) { vec3 d = p - uPearl; p += vec3(d.xy, 0.) * (uSwim.z * .30 + .06 * sin(uTime * 1.7 + how.w * 9.)); }
  float jaw = uSwim.y;
  if (how.x != 0. && jaw != 0.) {
    float a = how.x > 0. ? -how.x * jaw * .62 : -how.x * jaw * .26, c = cos(a), s = sin(a); vec2 q = p.yz - uHinge.yz;
    p.yz = uHinge.yz + vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  }
  float side = sign(p.x), o = clamp(abs(p.x) * 2., 0., 1.2), oo = o * o, dying = uMood.x, dash = uMood.y;
  // The fins fold back along the body to dash, and fall closed at the end.
  float shut = max(dash * .85, dying * .75);
  p.x *= 1. - .52 * shut * smoothstep(.08, 1., o); p.z += shut * o * .20;
  // The wave runs from the front edge backward, and out to the tips, which come last.
  float wave = uSwim.x - p.z * 2.0 - o * 1.35, strong = (.020 + .115 * o) * o * (1. - .55 * dash) * (1. - dying);
  p.y += strong * sin(wave);
  p.x -= side * oo * .030 * (.5 - .5 * cos(wave * 2.));
  // At rest the fins are arched, tips down, more in a climb.
  p.y += (.060 * o - .085 * oo) + uMood.w * .10 * oo;
  // The body follows the bend of its way, nose and tail to the inside, and one fin reaches while the other cups.
  float turn = uMood.z; p.x += turn * (p.z * p.z * 1.1 + max(-p.z - .17, 0.) * .25); p.y += turn * side * oo * -.06;
  p.x += .012 * sin(uSwim.x * .5 - p.z * 6.) * smoothstep(-.1, .3, p.z);
  // A hit goes through it like through a drum.
  float hurt = uSwim.w; p.y += hurt * (oo * .16 + .012 * sin(uTime * 55. + p.z * 30.) * (.3 + o)); p.z += hurt * oo * .05;
  p.y += dying * dying * (oo * .26 - .05 * max(-p.z, 0.));
  return p;
}
/** The same, and which way the surface looks after it. */
vec3 swim(vec3 p, vec4 how, inout vec3 n) {
  vec3 a = normalize(abs(n.y) < .9 ? cross(n, vec3(0., 1., 0.)) : cross(n, vec3(1., 0., 0.))), b = cross(n, a), at = swim(p, how);
  const float E = .003; n = normalize(cross(swim(p + a * E, how) - at, swim(p + b * E, how) - at)); return at;
}
#endif
