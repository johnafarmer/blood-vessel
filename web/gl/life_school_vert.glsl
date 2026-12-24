#include <life>
attribute vec4 aPart, aPlace, aWay, aMood;
varying vec3 vWorld, vNormal2; varying vec4 vPart; varying vec3 vRest; varying float vThin;
vec3 fly(vec3 p, float beat, float turn) {
  float o = abs(p.x) * 2.; p.y += sin(beat - o * 1.4 - p.z * 4.) * o * o * .15 + .05 * o - .09 * o * o; return p;
}
void main() {
  vec3 f = normalize(aWay.xyz), r = normalize(cross(f, vec3(0., 1., 0.)) + vec3(1e-5)), u = cross(r, f); float size = aPlace.w, turn = aWay.w, lean = clamp(turn * .8, -.7, .7) + .75 * sin(uTime * .5 + aMood.y * 40.);
  mat3 m = mat3(r * cos(lean) - u * sin(lean), u * cos(lean) + r * sin(lean), -f); vPart = aPart; vRest = position; vThin = 1.; vec3 p;
  if (aPart.x < .5) {
    p = fly(position, aMood.x, turn); vec3 x = fly(position + vec3(.01, 0., 0.), aMood.x, turn) - p, z = fly(position + vec3(0., 0., .01), aMood.x, turn) - p;
    vNormal2 = m * normalize(cross(z, x)); vWorld = aPlace.xyz + m * p * size;
  } else {
    // A hair: it leaves the body where the fins end and runs far out behind, in slow waves, along the bend of the way swum.
    float t = aPart.z, h = aPart.y, seed = hash(vec2(h, aMood.y * 91.)), long_ = (h < 2. ? 6.5 : 3.0) * (.7 + .6 * seed); vec3 root = vec3((h - 2.5) * .060, 0., .12);
    #define HAIR(s) (root + vec3((h - 2.5) * .10 * s * (1. - .5 * s) + sin(aMood.x * .32 - s * 5.5 + h * 1.1) * .26 * s + turn * long_ * s * s * .55, sin(aMood.x * .27 - s * 4.7 + h * 2.3) * .20 * s, s * long_))
    vec3 a = aPlace.xyz + m * HAIR(t) * size, b = aPlace.xyz + m * HAIR((t + .02)) * size; vec4 v = viewMatrix * vec4(a, 1.);
    float hair = -v.z / (projectionMatrix[1][1] * uScreen.y * .5), wide = max(.010 * size * (1. - t), hair * .62); vThin = clamp(.012 * size * (1. - .6 * t) / (hair * .62), .16, 1.);
    vNormal2 = normalize(cross(b - a, a - uEye) + vec3(1e-6)); vWorld = a + vNormal2 * aPart.w * wide;
  }
  gl_Position = size > 0. ? projectionMatrix * viewMatrix * vec4(vWorld, 1.) : vec4(2., 2., 2., 1.); vRest.y = aMood.z;
}
