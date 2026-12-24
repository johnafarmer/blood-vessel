// Where the surface of the sea is. The same as `sea.height` in Blood: the tiles, the long waves over them, and the way it falls when it drains.
#ifndef OCEAN_SHAPE
#define OCEAN_SHAPE
#include <shared>
// For each long wave: how it runs along x and z as wavenumbers, its height, its phase.
uniform vec4 uRollers[5];
/** How far the draining sea hangs below the open one. */
float seaFall(vec2 p) {
  if (uDrain <= 0.) return 0.;
  vec2 d = p - uVoid.xz; float side = d.x / 150., t = clamp((p.y + 1300.) / -1000., 0., 1.);
  return sqrt(uDrain) * (120. / (1. + dot(d, d) / 90000.) + 55. * exp(-side * side) * t * t * (3. - 2. * t));
}
/** What the long waves do to a place: sideways, up, sideways. */
vec3 rollersMove(vec2 p) {
  vec3 move = vec3(0.);
  for (int i = 0; i < 5; i++) { vec4 w = uRollers[i]; float turn = dot(w.xy, p) - w.w; move += vec3(-w.xy / length(w.xy) * sin(turn) * 1.25, cos(turn)).xzy * w.z; }
  return move;
}
/** How the long waves lean there, along x and z, and how near they are to folding: 1 is flat. */
vec3 rollersLean(vec2 p) {
  vec3 lean = vec3(0., 0., 1.);
  for (int i = 0; i < 5; i++) { vec4 w = uRollers[i]; float turn = dot(w.xy, p) - w.w; lean -= vec3(w.xy * sin(turn), cos(turn) * 1.25 * length(w.xy)) * w.z; }
  return lean;
}
/** Sideways, up and sideways, of the point that lies at `p` when the sea is flat. `cell` is how many meters the mesh is apart there. */
vec3 seaMove(vec2 p, float cell) {
  vec3 move = rollersMove(p + uDrift);
  for (int i = 0; i < 3; i++) {
    float size = uTiles[i], lod = log2(max(cell / (size / 128.), 1.));
    // A point stands on a corner of the texture's cells in Blood, and in their middle here.
    if (lod < 5.5) move += textureLod(uPlaces, vec3((p + uDrift) / size + .5 / 128., float(i)), lod).xyz * (1. - smoothstep(3.5, 5.5, lod));
  }
  return move;
}
#endif
