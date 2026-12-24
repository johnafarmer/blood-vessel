// Tendons of polished old ivory with fibres along them, and the flesh between: a tense wet skin, nearly black, with ruby where light comes through.
// Under the sea in the morning only the tendons are there, and they are stone.
#include <rock_cold>
varying vec2 vSkin; varying vec3 vWorld, vPlace, vSide;
uniform sampler2D uSkinNormal, uSkinLook; uniform mat4 uLeft, uRight, uBack; uniform float uLong;
void main() {
  vec4 a = texture2D(uSkinNormal, vSkin), look = texture2D(uSkinLook, vSkin);
  float bone = look.y, whole = look.z;
  if (uRise < .02 && (vPlace.y > -9. || bone < .5)) discard;
  // Above the sea the stone lets go of it from the tip on, along its fibres. What was under the sea all along comes up as it is.
  float bared = uRise * 1.75 - .10 - vSkin.y - (texture2D(uThreads, vec2(vSkin.x * 5., vSkin.y * 2.4)).b - .5) * .30 - (1. - bone) * .10;
  if (bared < 0. && vPlace.y > -14.) discard;
  // The flesh opens downward from the hook as the ivory comes out of the stone.
  whole -= (1. - bone) * (1. - smoothstep(.16, .56, uRise * 1.1 - .25 * vSkin.y)) * 2.2;
  if (whole < 0.) discard;
  vec3 v = normalize(uEye - vWorld), n = normalize(mat3(uLeft) * vSide.x * a.xyz + mat3(uBack) * vSide.y * a.xyz + mat3(uRight) * vSide.z * a.xyz);
  if (dot(n, v) < 0. && !gl_FrontFacing) n = -n;
  vec2 q = vec2(vSkin.x * 7., vSkin.y * uLong * .0036); vec4 t = texture2D(uThreads, q);
  vec3 across = normalize(cross(vec3(0., 1., 0.), n) + 1e-4), smooth_ = n; n = normalize(n + across * (t.g - .5) * mix(.22, .55, bone));
  float open = a.w, awake = clamp(max(uRise * 1.4, uChange * smoothstep(-30., -70., vPlace.y)), 0., 1.), low = smoothstep(190., 10., vWorld.y) * uRise;
  // Ivory, old and brown in its hollows, stained red where it nears the sea.
  float stain = drift(vPlace * vec3(.022, .010, .022)), line = clamp(look.x * .75 + t.r * .35, 0., 1.);
  vec3 ivory = mix(vec3(.25, .040, .038), vec3(.96, .72, .565), smoothstep(.20, .92, line * .72 + open * .34 + stain * .20 - low * .24));
  ivory = mix(ivory, vec3(.30, .030, .034), clamp(low * .55 + smoothstep(.60, .85, stain) * .5 - line * .25, 0., .85));
  vec3 flesh = mix(vec3(.020, .0010, .0024), vec3(.080, .0032, .0062), look.x * .6);
  vec3 c = mix(mix(vec3(.050, .044, .050) * (.5 + line), ivory, awake), flesh, 1. - bone) * mix(.22, 1., open);
  vec3 light = uSkyLow * .9 + uSkyHigh * .7 + uSeaLight * .25, cold = coldOn(n, v, mix(38., 64., bone)); float reach = coldAt(vWorld) * mix(.35, 1., open);
  float f = .04 + .55 * pow(clamp(1. - dot(smooth_, v), 0., 1.), 5.);
  vec3 o = c * (skyAround(vWorld, n) + uLightColor * lightReach(vWorld) * max(dot(n, uLightDir), 0.)) + (vWorld.y < 0. ? bloodGlow(vWorld.y, n) : skyLight(reflect(-v, smooth_), .22)) * f * mix(vec3(.8, .42, .43), vec3(1.), bone) * open;
  // Light through the thin places.
  float thin = look.w * look.w * (1. - bone);
  o += (light * .20 + reach * COLD * .085) * vec3(.62, .017, .030) * thin * (.3 + 1.2 * t.b);
  o += reach * COLD * (c * cold.x * mix(.9, 1.0, bone) + cold.y * mix(.10 + .16 * t.r, .55 + .5 * t.r, bone) * mix(vec3(1., .62, .62), vec3(1.), bone) + cold.z * mix(vec3(.26, .055, .062), vec3(.95, .84, .76), bone));
  o += gapOn(vWorld, n, v, c, bone);
  // Below, before it has risen, it is the one pale thing there is.
  if (vWorld.y < 0. && uRise < .5) {
    vec3 left = max(airBelow(vec3(1.), uEye, vWorld) - airBelow(vec3(0.), uEye, vWorld), vec3(.02));
    o += awake * ivory * vec3(1., .84, .66) * (.030 + .30 * (uSkyHigh + uSkyLow)) * open * (.25 + .75 * max(n.y * .6 + n.z * .4 + .2, 0.)) * min(airGlow(vec3(1.), vWorld) / left, vec3(12.));
  }
  gl_FragColor = vec4(seen(o, vWorld), 1.);
}
