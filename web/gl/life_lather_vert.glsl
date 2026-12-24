#include <life>
uniform highp sampler2D uBeen;
// Newest row, seconds it has stood, seconds between two rows, how many. And how much there is, and her speed.
uniform vec4 uHead, uWay;
attribute vec4 aFrom, aRest;
varying vec3 vWorld; varying vec3 vBead;
vec3 turned(vec4 q, vec3 p) { return p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
vec4 been(int back, int what) { int many = int(uHead.w); return texelFetch(uBeen, ivec2(what, (int(uHead.x) - min(back, many - 1) + many) % many), 0); }
void main() {
  float life = mix(2., 13., pow(aRest.y, 1.15)), old = fract(uTime / life + aRest.x) * life, t = old / life;
  float back = old < uHead.y ? old / max(uHead.y, .001) : 1. + (old - uHead.y) / uHead.z; int i = int(floor(back)); float f = fract(back);
  vec3 ship = mix(been(i, 0).xyz, been(i + 1, 0).xyz, f); vec4 q0 = been(i, 1), q1 = been(i + 1, 1), q = normalize(mix(q0, dot(q0, q1) < 0. ? -q1 : q1, f));
  float side = aFrom.w; vec3 at = ship + turned(q, aFrom.xyz + vec3(side * (.25 * old + .4 * sqrt(old) * aRest.z), 0., 0.));
  // The water she leaves behind turns over slowly, in rolls that grow.
  vec3 roll = vec3(noise(at * .30 + uTime * .12), noise(at.yzx * .30 + 9.), noise(at.zxy * .30 - uTime * .10)) - .5, small = vec3(noise(at * 1.3 + 3.), noise(at.yzx * 1.3), noise(at.zxy * 1.3 + 17.)) - .5;
  at += roll * min(old * .80, 6.5) + small * min(old * .9, 1.3); at.y += old * .30 * (aRest.w - .45) + (aRest.z - .5) * min(old, 2.5) * .7;
  // It goes around the hull, never through it.
  vec3 s = (uShipBack * vec4(at, 1.)).xyz; float half_ = 5.1 * pow(clamp((s.z + 22.) / 15., 0., 1.), .7) * step(s.z, 22.) * smoothstep(-3.4, -.4, s.y) * step(s.y, 6.) + .3;
  if (abs(s.x) < half_ && s.z > -22. && s.z < 22.) { s.x = side * (half_ + .10 + .5 * aRest.z * aRest.z); at = (uShip * vec4(s, 1.)).xyz; }
  vWorld = at; vec4 v = viewMatrix * vec4(at, 1.); float far = -v.z, big = pow(aRest.w, 7.), size = mix(.009, .028, big) * (1. + .5 * t); bool haze = aRest.w > .945;
  // A few are not beads but soft breath between them, which holds the cloud together.
  if (haze) size = (.35 + .8 * aRest.z) * (.6 + min(old, 6.) * .35);
  float px = size * projectionMatrix[1][1] * uScreen.y * .5 / far, keep = min(px / 1.1, 1.), beat = pow(max(.5 + .5 * sin(uTime * (2. + 5. * aRest.z) + aRest.x * 80.), 0.), 5.);
  float light = keep * keep * (1. + 7. * smoothstep(12., 70., far)) * (.35 + 1.5 * beat + .8 * big) * smoothstep(0., .08, t) * pow(1. - t, .9) * uWay.x; if (haze) light = .017 * smoothstep(.3, 1.6, old) * pow(1. - t, 1.1) * uWay.x;
  // From the wheel only what is well clear of her, and low, is seen.
  light *= mix(smoothstep(1.6, .2, s.y) * smoothstep(9., 16., far) * step(half_ + .05, abs(s.x)), 1., uEyeMode) * smoothstep(3., 11., far) * step(at.y, 0.);
  vBead = vec3(light, haze ? 2. : big, aRest.z); gl_Position = projectionMatrix * v; gl_PointSize = clamp(px, 1.1, haze ? 110. : 5.) * 2.;
  if (light < (haze ? .0005 : .004)) gl_Position = vec4(2., 2., 2., 1.);
}
