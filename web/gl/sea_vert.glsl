// A fan of rings around the eye, finer the nearer they are. position.x counts the spokes and position.y goes from the nearest ring to the farthest,
// and position.z says how much wider than usual the rings lie there.
#include <sea_shape>
#include <sea_wake>
varying vec3 vWorld; varying vec2 vFlat;
// Nearest and farthest ring, how many rings, and how many spokes.
uniform vec4 uFan;
// The first spoke, and the angle from one to the next. The spokes stand still in the world while the eye turns, so no wave shivers.
uniform vec2 uSpokes;
// Half her width, along her from the bow aft and up from below the waterline. x and y: where the first number stands, z and w: one over how far it goes.
uniform sampler2D uHull; uniform vec4 uHullAt;
void main() {
  float a = uSpokes.x + position.x * uSpokes.y, ratio = uFan.y / uFan.x, r = uFan.x * pow(ratio, position.y);
  if (position.y == 0.) r = 0.;
  float cell = max(r, uFan.x) * max(log(ratio) / uFan.z * position.z, uSpokes.y);
  vec2 p = uEye.xz + r * vec2(cos(a), sin(a));
  vec3 move = seaMove(p, cell);
  vFlat = p; vWorld = vec3(p.x + move.x, move.y - seaFall(p), p.y + move.z);
  vWorld.y += wakeAt(vWorld.xz, log2(max(cell / uWakeAt.w, 1.))).x;
  // Where she lies the sea is pressed down under her decks, from just inside her skin. Nothing is cut out of it, so nothing can be seen through.
  vec3 her = (uShipBack * vec4(vWorld, 1.)).xyz;
  if (max(abs(her.z), abs(her.x) * 4.) < 26. && her.y < 7.) {
    float half_ = textureLod(uHull, (vec2(her.z, her.y) - uHullAt.xy) * uHullAt.zw, 0.).r, in_ = half_ - abs(her.x) - min(cell, 1.2) * .45;
    if (in_ > 0.) vWorld -= vec3(uShip[1]) * smoothstep(0., .7, in_) * max(her.y + 1.4, 0.);
  }
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}
