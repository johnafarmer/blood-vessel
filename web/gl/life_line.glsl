#include <life>
varying vec3 vWorld; varying vec2 vAt; varying float vThin;
// How much light of the prey runs along it.
uniform float uLit;
void main() {
  // Black tendon, wet, twisted from three strands.
  float up = sqrt(max(1. - vAt.y * vAt.y, 0.)), twist = .5 + .5 * sin(vAt.x * 26. + vAt.y * 3.);
  vec3 light = vWorld.y < 0. ? uSeaLight * lightDown(-vWorld.y) : uSkyHigh + uSkyLow * .6 + uLightColor * .3;
  vec3 c = vec3(.010, .006, .007) + light * (.03 + .26 * pow(max(vAt.y * .6 + up * .7, 0.), 9.)) * (.4 + .6 * twist) * vec3(.9, .72, .72);
  gl_FragColor = vec4(airClear(c, vWorld) * vThin, vThin) + vec4(airGlow(PERIWINKLE * uLit * (.25 + .75 * twist), vWorld) * vThin, 0.);
}
