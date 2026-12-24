// The two tendrils: round threads along the places the page has let trail behind the skate.
#include <shared>
const int NODES = 22;
uniform vec3 uRope[44];
uniform float uThick;
varying vec3 vWorld, vNormal2; varying float vAlong, vThin;
vec3 knot(int side, int i) { return uRope[side * NODES + clamp(i, 0, NODES - 1)]; }
void main() {
  // position: along 0 to 1, the angle around, and which one.
  int side = int(position.z + .5); float x = position.x * float(NODES - 1); int i = int(min(floor(x), float(NODES - 2))); float f = x - float(i);
  vec3 a = knot(side, i - 1), b = knot(side, i), c = knot(side, i + 1), d = knot(side, i + 2);
  vec3 at = b + .5 * f * (c - a + f * (2. * a - 5. * b + 4. * c - d + f * (3. * (b - c) + d - a)));
  vec3 go = normalize(.5 * (c - a) + f * (2. * a - 5. * b + 4. * c - d) + 1.5 * f * f * (3. * (b - c) + d - a) + vec3(1e-5));
  vec3 u = normalize(cross(go, abs(go.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), w = cross(u, go);
  float far = -(viewMatrix * vec4(at, 1.)).z, thick = uThick * mix(1., .10, pow(position.x, .55));
  // Never thinner than a hair on the screen.
  float hair = far / (projectionMatrix[1][1] * uScreen.y) * 1.1; vThin = clamp(thick / hair * 1.3, .12, 1.); vAlong = position.x;
  vNormal2 = u * cos(position.y) + w * sin(position.y); vWorld = at + vNormal2 * max(thick, hair);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
}
