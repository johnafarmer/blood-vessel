// Mist by day: large soft pieces, each a cut out of the same slow cloud. What stands in one shows through where it is thin, and none has an edge where it meets a thing.
#include <air>
varying vec2 vPiece; varying vec4 vMist; varying vec3 vWorld; // seed, how thick, spare, how fast it moves
uniform sampler2D uCoastCloud;
void main() {
  float d = length(vPiece); if (d > 1.) discard;
  vec2 p = vPiece * .22 + vec2(vMist.x * .37, vMist.x * .73);
  float a = texture2D(uCoastCloud, p + vec2(uTime * .003, -uTime * .006 * vMist.w)).r, b = texture2D(uCoastCloud, p * 2.3 + a * .10 - vec2(uTime * .004, uTime * .015 * vMist.w)).r;
  float body = smoothstep(.34, .82, a * .62 + b * .38 + (1. - d) * .22) * smoothstep(1., .25, d);
  float ahead = metersAhead(texture2D(uSceneDepth, gl_FragCoord.xy * uScreen.zw).x) - metersAhead(gl_FragCoord.z);
  float alpha = body * vMist.y * smoothstep(0., 55., ahead) * smoothstep(40., 160., distance(uEye, vWorld));
  if (alpha < .003) discard;
  vec3 way = normalize(vWorld - uEye), haze = textureLod(uSkyMap, skyPlace(normalize(vec3(way.x, .05, way.z))), 4.).rgb;
  gl_FragColor = vec4(haze * (1. + .12 * (b - .5)) + uLightColor * pow(max(dot(way, uLightDir), 0.), 4.) * .12, alpha);
}
