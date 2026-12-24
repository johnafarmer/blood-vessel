// The coast, part by part. `hooks` is the stone seen all day, `floor` what stands under the sea, `jaw` the wall that joins the two sides, and `sinew` the ivory and flesh that hold it.
import { bakery } from './bake.js';
import { BOW, motion } from './motion.js';

export async function create(ctx) {
  const { kit, renderer, state } = ctx, { THREE } = kit, bake = bakery(ctx);
  /** What the parts of the coast share: how they are sculpted, the grain of the stone, how the sides move, and where the eye is. */
  const coast = { bakery: bake, motion: motion(kit), eye: new THREE.Vector3(), grain: bake.tile('#include <rock_grain>', 512, 3), cloud: bake.tile('#include <rock_cloud>', 256), threads: bake.tile('#include <rock_threads>', 1024, 3), told: { uChange: { value: 0 }, uRise: { value: 0 }, uClose: { value: 0 }, uLean: { value: 0 }, uGap: { value: 0 } } };
  coast.bones = { uLeft: { value: coast.motion.left }, uRight: { value: coast.motion.right }, uBack: { value: coast.motion.back }, uBowLeft: { value: new THREE.Vector3(...BOW.left) }, uBowRight: { value: new THREE.Vector3(...BOW.right) }, uLean: coast.told.uLean };
  /** The stone for a skin of the bakery. */
  coast.stone = (skin, { bow = [0, 1, 0], bare = [0, 0, 0], thorn = false } = {}) => kit.solid({
    color: '#ffffff', roughness: .85,
    vertexHead: thorn ? '#include <rock_bones>\nvarying vec2 vSkin; varying vec4 vTurn; varying vec3 vSide; attribute vec4 turn; attribute vec3 foot, side; uniform float uRise;' : '#include <rock_bones>\nvarying vec2 vSkin; varying float vBow; uniform vec3 uBow;',
    // A hook bows: the higher up, the further over.
    vertex: thorn ? 'vSkin = uv; vTurn = turn; vSide = side; objectNormal = vec3(0., 1., 0.); transformed *= smoothstep(.02, .6, uRise); transformed = risen(foot + transformed, side);' : `vSkin = uv; objectNormal = vec3(0., 1., 0.); float over = uBow.z * uLean;
      if (uBow.y == 0.) { float a = max((uv.y - uBow.x) / (1. - uBow.x), 0.); transformed.x += over * pow(a, 1.45); vBow = atan(over * 1.45 * pow(a, .45) / 420.) * smoothstep(.95, .62, uv.y); }
      else { float up = max((transformed.y - uBow.x) / (uBow.y - uBow.x), 0.); transformed.x += over * up * up; transformed.y -= abs(over) * .22 * up * up; vBow = atan(2. * over * up / (uBow.y - uBow.x)); } transformed.y -= shoulder(transformed);`,
    head: `${thorn ? '#define THORN\n' : ''}#include <rock_hook>`, surface: 'hook(diffuseColor.rgb, roughnessFactor, normal, totalEmissiveRadiance);',
    uniforms: { ...coast.told, ...coast.bones, uBow: { value: new THREE.Vector3(...bow) }, uBare: { value: new THREE.Vector3(...bare) }, uSkinNormal: { value: skin.normal }, uSkinLook: { value: skin.look }, uStoneGrain: { value: coast.grain }, uCoastCloud: { value: coast.cloud }, uThreads: { value: coast.threads } },
  });
  // The falls begin on the ledges of the hooks, so those stand first.
  const all = { ...ctx, coast }, first = await ctx.together(all, { hooks: () => import('./hooks.js') }, 'coast/');
  const parts = await ctx.together(all, {
    floor: () => import('./floor.js'),
    jaw: () => import('./jaw.js'),
    sinew: () => import('./sinew.js'),
    veins: () => import('./veins.js'),
    thorns: () => import('./thorns.js'),
    hollow: () => import('./hollow.js'),
    falls: () => import('./falls.js'),
    pieces: () => import('./pieces.js'),
    mist: () => import('./mist.js'),
  }, 'coast/');
  return { update(s, dt) { coast.eye.fromArray(s.eye_pos); coast.motion.update(s); coast.told.uChange.value = s.change; coast.told.uRise.value = s.rise; coast.told.uClose.value = s.close; coast.told.uLean.value = s.lean; first.update(s, dt); parts.update(s, dt); } };
}
