// The light of a skate on the sea above it, lying on the swell.
#include <sea_shape>
// x and z, how high it is over the sea (below 0 under it), its span. Its way along x and z, glow, open. The place and hour of its last fall, and its span.
uniform vec4 uUnder, uTurned, uRing;
varying vec3 vWorld; varying vec2 vOff;
void main() {
  float wide = uUnder.w * 1.5 + 2.4 * max(-uUnder.z, 0.) + 6.; vec2 p = uUnder.xy + position.xy * 2. * wide; vec3 m = seaMove(p, .8); float far = distance(uEye.xz, p);
  vOff = p - uUnder.xy; vWorld = vec3(p.x + m.x, m.y - seaFall(p) + .06 + far * .0016, p.y + m.z); gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}
