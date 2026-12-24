// What lies between a thing and the eye: haze and mist above, blood below. Every material goes through it, so nothing floats in front of the fog.
// These functions are promised to every part. Their names and what they take stay; how they look belongs to the owner of the sea and the air.
//
//   skyLight(d, rough)       what arrives from a direction: the sky, or the sea when it points down. rough 0 to 1
//   skyAround(world, n)      light from all around on a surface at a place, as bright as a white wall there would be
//   lightReach(world)        how much of uLightColor is left at a place, 1 over the sea
//   airBelow(c, eye, world)  a color seen through the blood between two places
//   air(c, world)            for solid things and the sea. Below, the blood is laid over them afterwards by sea_below.glsl
//   airClear(c, world)       for clear things that cover what is behind them. They are drawn after the blood, so they bring their own
//   airGlow(c, world)        for things that only add light
#ifndef OCEAN_AIR
#define OCEAN_AIR
#include <shared>
#include <sea_grain>

/** The glow of the blood where the light reaches it. */
const vec3 GARNET = vec3(.33, .0095, .0330);

// The sky is kept as a picture, from the horizon up, with more of it near the horizon.
vec2 skyPlace(vec3 d) { return vec2(atan(d.z, d.x) * .15915494 + .5, sqrt(clamp(d.y, 0., 1.))); }
vec3 skyWay(vec2 p) { float y = p.y * p.y, a = (p.x - .5) * 6.2831853, r = sqrt(max(1. - y * y, 0.)); return vec3(cos(a) * r, y, sin(a) * r); }

/** The way the light comes from once it is under the surface: steeper than above. */
vec3 lightUnder() { return normalize(vec3(uLightDir.xz * .72, sqrt(1. - .5184 * (1. - uLightDir.y * uLightDir.y)))).xzy; }

/** Below, the light comes in through one torn place in the surface, ahead of the eye on the side of the light, and fans out from a point over it. */
vec3 shaftSource() { float deep = max(-uEye.y, 0.); vec2 l = normalize(uLightDir.xz + vec2(1e-4)); return vec3(uEye.x + l.x * (30. + deep * .75), 34. + deep * .35, uEye.z + l.y * (30. + deep * .75)); }

/** How much light comes in at a place on the surface, 0 to 1. `from` is the point it fans out from. */
float shaftIn(vec2 p, vec3 from, float lod) {
  vec2 q = p - from.xz; float r = length(q) / (5.6 + max(-uEye.y, 0.) * .050), turn = uTime * .013;
  // What is seen here is the pattern around the middle, so the shafts are broad and thin at once and drift slowly.
  float broad = textureLod(uGrain, p * .0063 + vec2(turn, 0.), lod).r, thin = textureLod(uGrain, p * .0270 - vec2(0., turn * 2.1), lod).r, hair = textureLod(uGrain, p * .071 + vec2(turn * 2., turn), lod).a;
  return exp(-r * r) * pow(smoothstep(.44, .68, broad * .46 + thin * .36 + hair * .18), 2.1) + .05 * exp(-r * r * .16) * smoothstep(.44, .72, broad);
}

/** How much of a shaft of light stands at a place below, 0 to 1. */
float shaftAt(vec3 world, float lod) { vec3 from = shaftSource(); float k = from.y / max(from.y - min(world.y, 0.), 1.); return min(shaftIn(from.xz + (world.xz - from.xz) * k, from, lod) * 1.3, 1.); }

/** What is left of the light from above after so many meters of blood. It turns redder slowly and dimmer quickly. */
vec3 lightDown(float meters) { return exp(-max(meters, 0.) * vec3(.0125, .0190, .0180)); }

/** How much of a color comes through so many meters of blood. What is near keeps its own, and only distance is swallowed. */
vec3 bloodLeft(float far) { return exp(-far * far / (far + 80.) * vec3(.0200, .0290, .0260)); }

/** The glow of the blood itself at a height: a deep wine haze everywhere, brighter upward and around the light, dark downward, and never quite black. By night cooler. */
vec3 bloodGlow(float y, vec3 d) {
  float toward = max(dot(d, normalize(shaftSource() - uEye)), 0.), up = .5 + .5 * d.y; toward *= toward;
  return mix(GARNET, GARNET * vec3(.78, 1.5, 1.9), uNight) * uSeaLight * exp(min(y, 0.) * .0100) * (.14 + .54 * up * up + .20 * toward * toward);
}

vec3 skyLight(vec3 d, float rough) {
  vec3 up = vec3(d.x, abs(d.y), d.z);
  vec3 c = textureLod(uSkyMap, skyPlace(normalize(up)), rough * 6.).rgb;
  // The sea sends back little, and all of it red.
  vec3 sea = c * vec3(.17, .055, .065) + uSeaLight * vec3(.030, .002, .004);
  return mix(sea, c, smoothstep(-.12 - rough * .5, .06 + rough * .5, d.y));
}

vec3 skyAround(vec3 world, vec3 n) {
  // Below it stays pale enough that ivory is still ivory.
  vec3 above = skyLight(n, 1.), below = uSeaLight * lightDown(-world.y) * vec3(.60, .50, .45) * (.38 + .62 * max(n.y, -.3)) + bloodGlow(min(world.y, 0.), n);
  return mix(above, below, smoothstep(0., 3., -world.y));
}

vec3 lightReach(vec3 world) { return world.y < -.5 ? lightDown(-world.y) * vec3(1.05, .84, .74) * (.35 + 1.1 * shaftAt(world, 1.)) * mix(1., .06, smoothstep(26., 62., distance(world, uEye))) : vec3(1.); }

vec3 airBelow(vec3 c, vec3 eye, vec3 world) {
  vec3 d = world - eye; float far = length(d); d /= max(far, .001);
  // The blood that is seen is most of it near.
  float y = min(eye.y + d.y * min(38., far * .5), 0.);
  return c * bloodLeft(far) + bloodGlow(y, d) * (1. - exp(-far * .0145));
}

/** Haze over the sea: thick low down, thin high up. */
vec3 airAbove(vec3 c, vec3 world) {
  vec3 d = world - uEye; float far = length(d);
  float low = exp(-max(min(world.y, 400.) + max(uEye.y, 0.), 0.) * .5 / 210.);
  float left = exp(-pow(far * mix(1. / 3300., 1. / 1500., clamp(uStorm * .8 + uDread * .1, 0., 1.)) * low, 1.3));
  vec3 haze = mix(textureLod(uSkyMap, skyPlace(normalize(vec3(d.x, .02 * far, d.z))), 4.).rgb, uSkyLow, .4);
  c = mix(haze, c, left); if (uStorm <= 0.) return c;
  // In the storm at the end the air low over the sea is full of blood: garnet mist in banks to both sides, and nothing but the dark ahead.
  vec2 ahead = normalize(uVoid.xz - uEye.xz), way = d.xz / max(length(d.xz), .01); float aside = smoothstep(.10, .62, abs(dot(way, vec2(-ahead.y, ahead.x))) + step(dot(way, ahead), 0.));
  float bank = textureLod(uGrain, vec2(world.x + world.z, world.y * 2.2 + (world.x - world.z) * .3) * .0021 + vec2(uTime * .004, -uTime * .002), 1.).a, high = exp(-max(world.y, 0.) / mix(18., 105., smoothstep(.36, .66, bank)));
  float thick = uStorm * (1. - exp(-pow(far / 330., 1.5))) * high * (.35 + .65 * aside);
  return mix(c, (uSeaLight * .85 + uSkyLow * .35) * vec3(.56, .105, .145) * mix(.10, 1.15, aside) * (.65 + .7 * bank), clamp(thick * .80, 0., 1.));
}

/** Mist that lies on the water in banks and hides the feet of what stands far off. */
vec3 mist(vec3 c, vec3 world) {
  float far = distance(world, uEye), bank = textureLod(uGrain, world.xz * .00042 + uWind * uTime * .00001 + vec2(0., world.y * .0011), 2.).a;
  float thick = (1. - exp(-pow(far / 1900., 2.))) * exp(-max(world.y, 0.) / mix(14., 90., smoothstep(.38, .68, bank))) * mix(.95, .75, uNight);
  return mix(c, uSkyLow * mix(1.02, 1.7, uNight), clamp(thick, 0., 1.));
}

vec3 air(vec3 c, vec3 world) { return uEyeUnder > 0. ? c : airAbove(mist(c, world), world); }
vec3 airClear(vec3 c, vec3 world) { return uEyeUnder > 0. ? airBelow(c, uEye, world) : airAbove(c, world); }
vec3 airGlow(vec3 c, vec3 world) {
  float far = distance(world, uEye);
  // The light of living things carries further than any other, and keeps its color. From above it has the blood over it to come through.
  vec3 blood = exp(-vec3(.011, .0135, .0095) * (uEyeUnder > 0. ? far : max(-world.y, 0.) * 2.2));
  return c * blood * (uEyeUnder > 0. ? 1. : exp(-far / 3000.));
}
#endif
