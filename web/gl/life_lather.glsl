#include <life>
varying vec3 vWorld, vBead;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard;
  // A bead of air in blood: pale rose, lit on the side of the light.
  float lit = smoothstep(1., .35, r) * (.55 + .45 * smoothstep(.5, -.7, q.y + q.x * .4));
  vec3 fall = uSeaLight * lightDown(-vWorld.y * .5), c = (vec3(dot(fall, vec3(.5, .3, .2))) * vec3(3.4, 2.25, 2.55) + vec3(.16, .115, .150)) * lit * vBead.x;
  if (vBead.y > 1.5) { float soft = (1. - r) * (1. - r); gl_FragColor = living((vec3(dot(fall, vec3(.5, .3, .2))) * vec3(3.4, 1.9, 2.1) + vec3(.12, .066, .078)) * soft * vBead.x, soft * vBead.x * .5, vWorld); return; }
  gl_FragColor = living(c, min(.18 * lit * vBead.x, .3), vWorld);
}
