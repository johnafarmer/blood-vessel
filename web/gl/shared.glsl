// What every shader may know. web/view/kit.js holds these under the same names and fills them each frame.
#ifndef OCEAN_SHARED
#define OCEAN_SHARED
uniform float uTime, uHour, uNight, uOvercast, uStorm, uSwell, uDread, uLightLoss, uEyeUnder, uEyeMode;
uniform vec2 uWind;
// Where the eye is. The same as three's cameraPosition, and right also in a pass over the whole picture.
uniform vec3 uEye;
// Directions point to the light. uLight is the stronger of sun and moon: a white wall that faces it is as bright as uLightColor.
uniform vec3 uSunDir, uMoonDir, uLightDir, uLightColor;
// The sky overhead and at the horizon, and the light that goes down into the sea.
uniform vec3 uSkyHigh, uSkyLow, uSeaLight;
uniform sampler2D uSkyMap;
// The sea: three tiles and how wide each is, and what is added to a place before it is looked up in them.
uniform sampler2DArray uPlaces, uSlopes;
uniform vec3 uTiles, uVoid;
uniform vec2 uDrift;
uniform float uDrain;
// The picture so far, and how far away it is. Only for the sea, the air below and clear things.
uniform sampler2D uScene, uSceneDepth;
// Width, height, and one over each, in real pixels. Nearest and farthest.
uniform vec4 uScreen;
uniform vec2 uNearFar;
uniform sampler2DShadow uShadowMap;
uniform mat4 uShadowMatrix;
uniform mat4 uShip, uShipBack;
uniform float uFold, uLamps;

/** Meters straight ahead of the eye, from what a depth picture holds. */
float metersAhead(float depth) { return uNearFar.x * uNearFar.y / (uNearFar.y - depth * (uNearFar.y - uNearFar.x)); }

/** 1 in the light, 0 in the ship's shadow. */
float shipShadow(vec3 world) {
  vec4 p = uShadowMatrix * vec4(world, 1.);
  if (any(lessThan(p.xyz, vec3(0.))) || any(greaterThan(p.xyz, vec3(1.)))) return 1.;
  return texture(uShadowMap, vec3(p.xy, p.z - .0012));
}
#endif
