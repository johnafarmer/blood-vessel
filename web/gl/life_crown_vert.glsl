// The crown: every bit of the ring is thrown up at once, the higher ones faster, and falls as anything falls. So it rises, leans out, thins and comes apart by itself.
#include <life>
// Where and when. Its width, how fast its edge flies, how far it leans out, and how much living light is in it. And the way the whole of it drifts.
uniform vec4 uSpot, uBurst; uniform vec3 uGo;
varying vec3 vWorld, vNormal2; varying vec4 vRing;
vec3 crown(float a, float h, float t) {
  vec2 d = vec2(cos(a), sin(a)); float lobe = .50 + .62 * pow(noise(vec3(d * 3.2, uSpot.w)), 1.3) + .32 * noise(vec3(d * 9., uSpot.w + 4.)), up = uBurst.y * lobe * h;
  float r = uBurst.x * (.85 + .25 * noise(vec3(d * 2., uSpot.w + 9.))) + (up * uBurst.z + uBurst.y * .06) * t;
  return uSpot.xyz + vec3(d.x * r, up * t - 4.9 * t * t - .15, d.y * r) + uGo * t * h;
}
void main() {
  float t = max(uTime - uSpot.w, 0.), a = position.x * 6.2831853, h = pow(position.y, .8); vec3 p = crown(a, h, t);
  vNormal2 = normalize(cross(crown(a + .02, h, t) - p, crown(a, h + .02, t) - p) + 1e-5); vWorld = p; vRing = vec4(a, h, t, t * 9.8 / (2. * uBurst.y)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
