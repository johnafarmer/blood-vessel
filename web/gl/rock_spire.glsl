// Rock under the sea: black, broken in columns and ledges, and ruby where its edges look into the light from above. It stands in layers: the further off, the
// more of the garnet lies on it, and it can still be told from what is behind it when the blood alone would long have swallowed it. FAR leaves out what nobody sees from there.
#include <air>
varying vec2 vSkin; varying vec3 vWorld, vPlace; varying vec4 vTurn;
uniform sampler2D uSkinNormal, uSkinLook, uStoneGrain;
/** Meters in which most of a rock is lost in the haze. */
const float LAYER = 430.;
/** The grain laid on from two sides and from above, in meters, so it is never drawn out. */
vec4 grain(vec3 p, vec3 w) { return texture2D(uStoneGrain, p.zy) * w.x + texture2D(uStoneGrain, p.xz) * w.y + texture2D(uStoneGrain, p.xy) * w.z; }
void main() {
  vec4 a = texture2D(uSkinNormal, vSkin), look = texture2D(uSkinLook, vSkin); vec3 m = normalize(a.xyz), n = m, way = vWorld - uEye; float far = length(way), stone = .5, crust = 0.; way /= far;
#ifndef FAR
  vec3 w = pow(abs(m), vec3(4.)); w /= w.x + w.y + w.z; float near = smoothstep(95., 25., far);
  vec4 g = grain(vPlace / 31., w), f = grain(vPlace / 7.3, w); stone = g.z * .55 + f.z * .45; crust = f.w * smoothstep(.35, .6, g.z);
  n = normalize(m + (vec3(g.x - .5, 0., g.x - .5) * vec3(m.z, 0., -m.x) + vec3(0., g.y - .5, 0.)) * 1.5 + (vec3(f.x - .5, 0., f.x - .5) * vec3(m.z, 0., -m.x) + vec3(0., f.y - .5, 0.)) * 1.5 * near);
#endif
  n += 2. * cross(vTurn.xyz, cross(vTurn.xyz, n) + vTurn.w * n);
  vec3 to = lightUnder(); to = normalize(vec3(normalize(uLightDir.xz + 1e-3) * .85, to.y * .9).xzy); float open = a.w * a.w, deep = max(-vWorld.y, 0.);
  vec3 c = mix(vec3(.010, .007, .009), vec3(.080, .058, .058), clamp(look.x * .5 + (stone - .42) * 1.4, 0., 1.)) * open * (1. - .8 * look.y) + vec3(.045, .032, .030) * crust * open;
  vec3 o = c * skyAround(vWorld, n) * .6;
  // Wet edges and ledges that face the shafts. A face is broken by its grain, so it is never one red sheet.
  float facing = dot(n, to), lit = smoothstep(.12, .85, facing), graze = pow(clamp(1. - abs(dot(n, way)), 0., 1.), 3.) * smoothstep(-.1, .6, facing), broken = .10 + .55 * smoothstep(.42, .70, stone);
#ifdef FAR
  float shaft = .6;
#else
  float shaft = .30 + .95 * shaftAt(vWorld, 1.5);
#endif
  // Most of a lit face is only a dim red. Its rims, chips and wet crust are what shines.
  broken += 1.9 * smoothstep(.60, .78, stone + .10 * a.w) * a.w + .8 * crust;
  o += uSeaLight * exp(-deep * vec3(.0125, .018, .017)) * vec3(4.2, .125, .180) * (lit * lit * .75 + graze * .9) * broken * (1. - look.y) * open * shaft;
  // Layers: what is seen is this rock behind so much garnet. An alpha of 0 tells sea_below.glsl that the blood already lies on it, so an edge it shares with
  // the ship is a plain mix of the two.
  vec3 haze = airBelow(vec3(0.), uEye, uEye + way * 3000.), seen = mix(o, haze, 1. - exp(-pow(far / LAYER, 1.4)));
  gl_FragColor = uEyeUnder > 0. ? vec4(seen, 0.) : vec4(air(o, vWorld), 1.);
}
