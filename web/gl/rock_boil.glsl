// Mist of blood where the coast leaves the sea. It boils: every piece is a cloud of its own that turns over as it climbs, dark garnet inside and below, pale where the cold light catches it.
#include <rock_cold>
varying vec2 vPiece; varying vec4 vMist; varying vec3 vWorld; // seed, how thick, how much higher than wide, how old it is 0 to 1
/** How much cloud there is. It is torn from large to small, and the small rises through the large. */
float cloud(vec2 p, float turn) {
  float a = texture2D(uCoastCloud, p * .30 + vec2(0., -turn * .10)).r, b = texture2D(uCoastCloud, p * .74 + (a - .47) * vec2(.34, .22) - vec2(turn * .05, turn * .30)).r;
  return a * .56 + b * .44;
}
void main() {
  vec2 p = vPiece * vec2(1., vMist.z) + vMist.x * vec2(3.7, 7.3); float turn = uTime * .16 + vMist.x;
  float here = cloud(p, turn), fine = texture2D(uCoastCloud, p * 1.9 - vec2(0., turn * .7) + here * .4).r;
  // Its outline is as uneven as itself.
  float d = length(vPiece) * (1. + (.5 - here) * 1.7 + (.5 - fine) * .5), much = here * .7 + fine * .3 + .16 - .74 * d - .10 * vMist.w;
  if (dot(vPiece, vPiece) > 1. || much < 0.) discard;
 
  float ahead = metersAhead(texture2D(uSceneDepth, gl_FragCoord.xy * uScreen.zw).x) - metersAhead(gl_FragCoord.z);
  float alpha = smoothstep(.0, .46, much) * vMist.y * smoothstep(0., 22., ahead) * smoothstep(40., 190., distance(uEye, vWorld)) * smoothstep(1., .8, dot(vPiece, vPiece));
  if (alpha < .004) discard;
  // What lies toward the light is thinner here: this side of a billow is lit.
  float lit = clamp((here - cloud(p + vec2(.10, .13), turn)) * 2.5 + .36, 0., 1.) * smoothstep(-.9, .7, vPiece.y + .5 * fine), high = smoothstep(0., 210., vWorld.y);
  vec3 light = uSkyHigh + uSkyLow + .035 * uRise;
  vec3 c = light * mix(vec3(.16, .018, .026), vec3(.98, .33, .355), lit * .8 + .2 * fine) + COLD * uRise * (1. - uClose) * (1. - uGap) * lit * lit * mix(vec3(.15, .058, .066), vec3(.34, .22, .235), high) * mix(.7, 1.2, smoothstep(-400., 700., vWorld.x));
  c += uGap * vec3(.16, .05, .06) * (.3 + lit) ;
  gl_FragColor = vec4(c, alpha);
}
