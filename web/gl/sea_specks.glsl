// Flakes and threads adrift in the blood. See web/view/specks.js. aAt: a place in the box around the eye, and a chance.
#include <air>
varying vec2 vQ; varying vec4 vLook; varying vec3 vWorld;
#ifdef VERTEX
attribute vec4 aAt;
uniform float uBox;
void main() {
  float turn = aAt.w * 90.; vec3 drift = vec3(sin(uTime * .13 + turn), .35 * sin(uTime * .21 + turn * 1.7) - uTime * .06, cos(uTime * .11 + turn * .7)) * .7 + vec3(uDrift.x, 0., uDrift.y) * -1.;
  vWorld = uEye + mod(aAt.xyz * uBox + drift - uEye, uBox) - uBox * .5;
  vec4 p = viewMatrix * vec4(vWorld, 1.); float far = length(p.xyz), size = mix(.010, .024, pow(aAt.w, 3.)), least = far * uScreen.w * .55, near = smoothstep(1.4, .3, -p.z);
  // What is smaller than a pixel is drawn as large as one and fainter. What is very near is out of focus: larger, softer, fainter.
  float shown = max(size, least) * (1. + near * 1.5), a = turn + uTime * .4 * (aAt.x - .5); vQ = position.xy;
  vec2 o = vQ * vec2(1., mix(.35, 1., fract(turn))) * shown; o = mat2(cos(a), sin(a), -sin(a), cos(a)) * o; p.xy += o;
  float fade = smoothstep(uBox * .5, uBox * .28, far) * smoothstep(.25, .8, -p.z) * min(size * size / (least * least) * 2.2, 1.) / (1. + near * 5.);
  vLook = vec4(fade, near, shaftAt(vWorld, 0.), fract(turn * 3.1)); gl_Position = fade > .01 && vWorld.y < -.2 ? projectionMatrix * p : vec4(0., 0., 2., 1.);
}
#else
void main() {
  float r = dot(vQ, vQ); if (r > 1.) discard;
  vec3 c = (uSeaLight * .5 + uLightColor * .8) * lightDown(-vWorld.y) * mix(vec3(1.3, .13, .15), vec3(1.4, .42, .42), vLook.w * vLook.w) * (.25 + 3.4 * vLook.z);
  gl_FragColor = vec4(airGlow(c, vWorld), 1.) * vLook.x * (1. - r) * (1. - r) * mix(1.4, .35, vLook.y);
}
#endif
