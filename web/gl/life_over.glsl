// Living light seen from above, through the surface. The sea has written its own depth by then, so what is below it is tested here: whatever stands above the sea, or is
// the ship, hides it. Needs `depthTest: false` while the eye is above.
#ifndef OCEAN_OVER
#define OCEAN_OVER
uniform mat4 uUnclip;
float underSea() {
  if (uEyeUnder > 0.) return 1.;
  vec2 at = gl_FragCoord.xy * uScreen.zw; vec4 p = uUnclip * vec4(at * 2. - 1., textureLod(uSceneDepth, at, 0.).x * 2. - 1., 1.); vec3 q = p.xyz / p.w;
  vec3 s = (uShipBack * vec4(q, 1.)).xyz; float hull = step(abs(s.x), 5.6) * step(abs(s.z), 25.) * step(-2., s.y);
  return (1. - hull) * smoothstep(9., 5., q.y) * step(distance(q, uEye), distance(vWorld, uEye));
}
#endif
