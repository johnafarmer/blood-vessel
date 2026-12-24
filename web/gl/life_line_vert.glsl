// The line of a harpoon, from the gun to its tail. It hangs, coils while it runs out, and rings like a string when it is snapped tight.
#include <shared>
uniform vec3 uGun, uEnd;
// Sag in meters, slack coils in meters, ring in meters, seconds since it was struck.
uniform vec4 uHang;
varying vec3 vWorld; varying vec2 vAt; varying float vThin;
vec3 line(float t) {
  vec3 way = uEnd - uGun; float long_ = max(length(way), .01); way /= long_;
  vec3 side = normalize(cross(way, vec3(0., 1., 0.)) + vec3(1e-4)), up = cross(side, way);
  float ends = sin(t * 3.14159265), m = t * long_;
  vec3 p = mix(uGun, uEnd, t) - vec3(0., uHang.x * 4. * t * (1. - t), 0.);
  // Loose coils near the gun, drawn straight further out.
  float loose = uHang.y * smoothstep(0., .06, t) * exp(-t * 2.2) * ends * 1.6;
  p += (side * sin(m * .55 - uTime * 21.) + up * cos(m * .47 - uTime * 19.)) * loose;
  float ring = uHang.z; p += up * ring * (sin(t * 9.42) * cos(uHang.w * 61.) + .6 * sin(t * 21.99) * cos(uHang.w * 97.) + .8 * sin(t * 3.1416) * cos(uHang.w * 33.));
  p += side * ring * .6 * sin(t * 15.7) * cos(uHang.w * 71.);
  return p;
}
void main() {
  float t = position.x; vec3 at = line(t), go = line(min(t + .004, 1.)) - line(max(t - .004, 0.));
  float far = -(viewMatrix * vec4(at, 1.)).z, hair = far / (projectionMatrix[1][1] * uScreen.y * .5), wide = max(.017, hair * .75);
  vec3 side = normalize(cross(go, at - uEye) + vec3(1e-6)); vWorld = at + side * position.y * wide; vAt = vec2(t * length(uEnd - uGun) * .35, position.y);
  vThin = clamp(.024 / (hair * .75) * 1.4, .30, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}
