#include <life>
#include <life_thin>
uniform vec4 uSpot, uBurst;
varying vec3 vWorld, vNormal2; varying vec4 vRing;
void main() {
  // Measured in meters, so it tears alike all over. The sheet holds together below, opens into a net, and ends in fingers and beads.
  vec2 d = vec2(cos(vRing.x), sin(vRing.x)); float h = vRing.y, age = vRing.w, tall = uBurst.y * uBurst.y / 19.6, wide = uBurst.x + tall * .4 * h; vec3 p = vec3(d * wide, h * tall * .80 + uSpot.w);
  p += (vec3(noise(p * .9), noise(p.yzx * .9 + 5.), noise(p.zxy * .9 + 11.)) - .5) * 2.6;
  float net = 1. - abs(fbm(p * 1.15) * 2.1 - 1.), fine = noise(vec3(d * wide * 5., p.z * 2.)), whole = net * .72 + fine * .28, torn = .10 + .55 * h * h + .75 * age * age * (.5 + .5 * h);
  float keep = smoothstep(torn, torn + .06, whole); if (keep < .02) discard;
  float thick = smoothstep(.0, .45, whole - torn) * (1. - .55 * h); vec3 n = normalize(vNormal2 + (vec3(noise(p * 3.1), noise(p.yzx * 3.1), noise(p.zxy * 3.1)) - .5) * 1.5);
  gl_FragColor = thin(vWorld, n, thick, PERIWINKLE * uBurst.w * exp(-h * 3.) * exp(-age * 2.2) * .80 * (.4 + 1.2 * net) + (uSkyLow * .8 + uLightColor * .35) * vec3(1., .42, .50) * smoothstep(torn + .16, torn + .03, whole) * (.3 + h), keep * smoothstep(1.15, .8, age) * smoothstep(.0, .10, h + .02));
}
