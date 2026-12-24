#include <life>
#include <life_thin>
varying vec3 vWorld, vNormal2; varying vec4 vRing;
uniform vec4 uAir; uniform vec2 uShine;
void main() {
  // The pattern is that of the moment it left the edge, so it falls with the sheet. Less comes with every second.
  float left = vRing.z, born = uTime - vRing.y, t = vRing.x; if (left < 0.) discard;
  float strings = noise(vec3(t * 30., born * 2.2, vRing.w)), fine = noise(vec3(t * 95., born * 5., vRing.w)), holes = noise(vec3(t * 9., born * 3.4, vRing.w * 3.)), whole = strings * .52 + fine * .22 + holes * .26;
  float torn = .24 + .17 * left + .42 * vRing.y, keep = smoothstep(torn, torn + .07, whole) * smoothstep(1.25, .8, vRing.y) * uAir.x * smoothstep(1., .93, t); if (keep < .02) discard;
  gl_FragColor = thin(vWorld, vNormal2, smoothstep(0., .4, whole - torn) * .8, PERIWINKLE * uShine.x * exp(-vRing.y * 5.) * .5 + (uSkyLow * 1.2 + uLightColor * .5) * vec3(1., .45, .5) * smoothstep(torn + .15, torn + .03, whole) * .7, keep);
}
