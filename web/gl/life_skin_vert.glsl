// The skate's bones and its glass, moved the same way.
#include <shared>
#include <life_swim>
attribute vec4 aHow;
varying vec3 vWorld, vNormal2, vPlace; varying vec4 vHow; varying vec3 vHeart;
void main() {
  vec3 n = normalize(normal), p = swim(position, aHow, n);
  vPlace = position; vHeart = (modelMatrix * vec4(uPearl, 1.)).xyz; vHow = aHow; vNormal2 = normalize(mat3(modelMatrix) * n);
  vec4 world = modelMatrix * vec4(p, 1.); vWorld = world.xyz; gl_Position = projectionMatrix * viewMatrix * world;
}
