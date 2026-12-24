#include <life>
varying vec3 vWorld; varying vec3 vLight; varying float vSoft;
uniform float uKind, uFace;
#include <life_over>
void main() {
  vec2 q = (gl_PointCoord * 2. - 1.) * uFace; float r = dot(q, q); if (r > uFace * uFace) discard;
  float shape;
  if (uKind > .5) { shape = max(1. - r, 0.); shape *= shape; }
  else { float hard = pow(max(1. - r / (uFace * uFace), 0.), 1.4), glow = max(exp(-r * 4.5) - .011, 0.); shape = mix(hard, .95 * exp(-r * r * 60.) + .32 * glow, vSoft); }
  gl_FragColor = vec4(airGlow(vLight * shape, vWorld) * underSea(), 1.);
}
