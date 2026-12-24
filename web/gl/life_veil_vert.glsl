// The sheets that run off the hind edge of the fins. A place `h` down the sheet left the edge a while ago, kept some of its speed, and has fallen since.
#include <life>
#include <life_swim>
attribute vec4 aHow;
// Out of the sea 0 to 1, seconds since the nose came through, how wet it still is. And its way, in meters a second.
uniform vec4 uAir; uniform vec3 uGo;
varying vec3 vWorld, vNormal2; varying vec4 vRing;
void main() {
  float t = aHow.z, old = aHow.w * 1.25; vec3 n = vec3(0., 1., 0.), edge = swim(position, vec4(0., 1., t, 1.), n);
  vec3 at = (modelMatrix * vec4(edge, 1.)).xyz, swing = vec3(noise(vec2(t * 7., uTime - old)) - .5, 0., noise(vec2(t * 7. + 9., uTime - old)) - .5);
  at += -uGo * .42 * old * (1. - .25 * old) - vec3(0., 4.9 * old * old, 0.) + swing * old * 2.2; vWorld = at;
  vNormal2 = normalize(mat3(modelMatrix) * vec3(.2 * sign(position.x), .25, 1.) + swing); vRing = vec4(t, old, uAir.y - old, sign(position.x)); gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
}
