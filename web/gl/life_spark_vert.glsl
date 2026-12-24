// Everything small that is thrown and dies soon. Each one is told once where it starts, where to and when, and the card does the rest.
#include <life>
attribute vec4 aFrom, aGo, aLook;
varying vec3 vWorld; varying vec4 vLook; varying float vAge; varying vec3 vPull;
void main() {
  // aFrom: place and hour of birth. aGo: speed and length of life. aLook: kind, size, chance, how bright.
  float old = uTime - aFrom.w, t = old / max(aGo.w, .001), kind = aLook.x; vLook = aLook; vAge = t;
  if (t < 0. || t >= 1. || aGo.w <= 0.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; return; }
  bool under = aFrom.y < 0.;
  float drag = kind < .5 ? 3.2 : kind < 1.5 ? 2.6 : kind < 2.5 ? 2.2 : kind < 3.5 ? .35 : 0.;
  vec3 at = aFrom.xyz + aGo.xyz * (drag > 0. ? (1. - exp(-drag * old)) / drag : old);
  float a = aLook.z * 6.2831853, size = aLook.y;
  if (kind < .5) { at += vec3(sin(a + old * 7.), 0., cos(a + old * 6.)) * .05 * min(old, 1.); at.y += min(old * old * 1.6, old * 1.9); size *= 1. + .5 * t; at.y = min(at.y, max(aFrom.y, -.05)); }
  else if (kind < 1.5) { vec3 eddy = vec3(noise(at * .8 + uTime * .5), noise(at.yzx * .8 + 7.), noise(at.zxy * .8 - uTime * .4)) - .5; at += eddy * min(old, 2.) * 1.3; size *= mix(1., .35, t); }
  else if (kind < 2.5) { at.xz += uWind * old * .35; at.y += old * .5; size *= 1. + 5. * sqrt(t); }
  else if (kind < 3.5) at.y -= 4.9 * old * old;
  else size *= 1. + 2.2 * t;
  vec4 p = viewMatrix * vec4(at, 1.); vWorld = at; float px = size * projectionMatrix[1][1] * uScreen.y * .5 / -p.z;
  float keep = min(px / 1.2, 1.); vLook.w *= keep * keep; gl_Position = projectionMatrix * p; gl_PointSize = clamp(px, 1.2, 900.) * 2.;
  // A drop is drawn out along its flight, as the eye sees it: the way in the picture, and how much longer than wide.
  vPull = vec3(1., 0., 1.);
  if (kind > 2.5 && kind < 3.5) { vec3 go = (viewMatrix * vec4(aGo.xyz * exp(-drag * old) - vec3(0., 9.8 * old, 0.), 0.)).xyz; float fast = length(go.xy); vPull = vec3(fast > .01 ? go.xy / fast * vec2(1., -1.) : vec2(1., 0.), 1. + min(fast * .16, 2.6) * smoothstep(1.5, 4., px)); gl_PointSize *= vPull.z; }
  if (-p.z < .3) gl_Position = vec4(2., 2., 2., 1.);
}
