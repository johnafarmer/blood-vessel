#include <life>
varying vec3 vWorld, vNormal2; varying vec4 vPart; varying vec3 vRest; varying float vThin;
void main() {
  float glow = .6 + .5 * vRest.y;
  if (vPart.x > .5) { float t = clamp(vPart.z, 0., 1.), bead = pow(.5 + .5 * sin(t * 40. + vPart.y * 5. - uTime * 2.4), 14.); vec3 c = mix(vec3(.55, .66, 1.), PERIWINKLE, t) * (.85 * pow(1. - t, 1.5) + .10 * (1. - t) + bead * .5 * (1. - t)) * vThin * glow; gl_FragColor = vec4(airGlow(c, vWorld), 0.); return; }
  vec3 v = normalize(uEye - vWorld); float nv = min(abs(dot(normalize(vNormal2), v)), 1.), o = abs(vRest.x) * 2., heart = exp(-(vRest.x * vRest.x * 90. + pow(vRest.z - .02, 2.) * 26.)), rim = pow(1. - nv, 2.);
  vec3 c = PERIWINKLE * (.10 + .55 * rim) + vec3(.62, .78, 1.) * heart * 1.9 + LAVENDER * .16 * o; c = mix(c, vec3(.95, .70, .66) * .55, smoothstep(-.30, -.55, vRest.z));
  gl_FragColor = living(c * glow, .10 + .22 * rim, vWorld);
}
