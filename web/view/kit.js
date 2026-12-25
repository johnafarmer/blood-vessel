// What every drawing part shares: the uniforms, the materials that go through the same air, and helpers for shapes. `ctx.kit` is this, set up for one picture.
//
//   kit.solid({ color, roughness, ... })   three's standard material, lit by the sun or moon, the ship's shadow and the sky around, seen through the air
//   kit.clear({ color, opacity, ... })     the same for something the eye looks through. `glow: true` only adds light
//   kit.shader({ vertexShader, ... })      your own program with the shared uniforms. It includes <air> and calls air() or airClear() itself
//
// solid and clear take these besides three's own settings, all of them GLSL:
//   head      declarations for the fragment, vertexHead for the vertex shader. `#include <noise>` and every other file of web/gl can go in here
//   vertex    may change `vec3 transformed` and `vec3 objectNormal`, in the thing's own space
//   surface   may change `diffuseColor`, `roughnessFactor`, `metalnessFactor`, `normal` (seen from the eye) and `totalEmissiveRadiance`
//             and may read `vPlace` (where on the thing, before `vertex` moved it) and `vWorld`
//   uniforms  your own, as three wants them
// Put a thing where it is drawn with kit.onClear(it) or kit.onSea(it). What is not told is solid. kit.casts(it) gives it a shadow, however it is drawn.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** Layers, in the order they are drawn. SHADE is for the shadow alone. */
export const SOLID = 0, SEA = 1, CLEAR = 2, SHADE = 3;

/** Puts a piece of GLSL behind (or instead of) one of three's, and stops when three no longer has it. */
function patch(source, piece, code, how = 'after') {
  if (!source.includes(piece)) throw new Error(`three's shader has no ${piece} any more.`);
  return source.replace(piece, () => (how === 'after' ? `${piece}\n${code}` : code));
}

/**
 * The outline of her hull, for the sea that has to stay out of it. `half[k][i]` is half her width `heights[k]` meters over the waterline and `front + i * step` meters aft of amidships (the bow is
 * at -22.6, the stern at 22.4), 0 where there is no hull. The skin is there; ribs and other bone stand up to .5 outside of it. web/view/ship/form.js makes these numbers with `outline`.
 */
export const HULL = { front: -23, step: 2, heights: [-2, -1, 0, 1, 2, 3, 4], half: [
  [0,0,0,0,0,0,0.47,1.13,1.7,2.16,2.51,2.74,2.83,2.79,2.58,2.14,1.46,0.67,0,0,0,0,0,0],
  [0,0,0,0,0,0.9,1.84,2.61,3.23,3.69,4.02,4.2,4.21,4.17,4.06,3.66,2.95,2.06,0.93,0,0,0,0,0],
  [0,0,0,0,0.93,2,2.91,3.61,4.16,4.56,4.81,4.9,4.89,4.88,4.83,4.63,4.01,3.13,1.95,0.62,0,0,0,0],
  [0,0,0,0.64,1.79,2.72,3.49,4.09,4.55,4.89,5.08,5.11,5.11,5.11,5.09,5.06,4.98,4.51,2.95,1.4,0,0,0,0],
  [0,0,0.26,1.33,2.31,3.12,3.78,4.31,4.72,5,5.15,5.15,5.15,5.16,5.16,5.15,5.13,5.09,4.96,3.83,0.64,0,0,0],
  [0,0,0.83,1.79,2.64,3.33,3.9,4.35,4.69,4.93,5.03,5.03,5.03,5.05,5.07,5.11,5.15,5.15,5.06,4.89,4.64,0.67,0,0],
  [0,0.28,1.23,2.06,2.78,3.39,3.9,4.32,4.64,4.85,4.93,4.93,4.94,4.94,4.95,4.98,5.04,5.08,5.04,4.94,4.77,3.96,0,0],
] };

const vec = (n) => new THREE[`Vector${n}`]();
function uniforms() {
  const u = {};
  for (const n of ['uTime', 'uHour', 'uNight', 'uOvercast', 'uStorm', 'uSwell', 'uDread', 'uLightLoss', 'uEyeUnder', 'uEyeMode', 'uDrain', 'uFold', 'uLamps']) u[n] = { value: 0 };
  for (const n of ['uSunDir', 'uMoonDir', 'uLightDir', 'uTiles', 'uVoid', 'uEye']) u[n] = { value: vec(3) };
  for (const n of ['uLightColor', 'uSkyHigh', 'uSkyLow', 'uSeaLight']) u[n] = { value: new THREE.Color() };
  for (const n of ['uWind', 'uDrift', 'uNearFar']) u[n] = { value: vec(2) };
  for (const n of ['uGrain', 'uWeave', 'uWake', 'uWakeWay', 'uSkyMap', 'uPlaces', 'uSlopes', 'uScene', 'uSceneDepth', 'uShadowMap']) u[n] = { value: null };
  for (const n of ['uShadowMatrix', 'uShip', 'uShipBack']) u[n] = { value: new THREE.Matrix4() };
  u.uScreen = { value: vec(4) }; u.uWakeAt = { value: vec(4) }; u.uRollers = { value: new Float32Array(20) };
  return u;
}

const INSTANCE = '#ifdef USE_INSTANCING\n worldAt_ = instanceMatrix * worldAt_;\n#endif\n#ifdef USE_BATCHING\n worldAt_ = batchingMatrix * worldAt_;\n#endif';

/** Seeded chance, 0 to 1. The page never rolls its own dice. */
export function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const smooth = (t) => t * t * (3 - 2 * t);
const spot = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Noise for making shapes, -1 to 1. */
export function noise(x, y, z = 0) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = smooth(x - i), v = smooth(y - j), w = smooth(z - k), mix = (a, b, t) => a + (b - a) * t;
  const side = (n) => mix(mix(spot(i, j, k + n), spot(i + 1, j, k + n), u), mix(spot(i, j + 1, k + n), spot(i + 1, j + 1, k + n), u), v);
  return mix(side(0), side(1), w) * 2 - 1;
}

export function kit(programs, renderer) {
  for (const [name, text] of Object.entries(programs)) {
    if (THREE.ShaderChunk[name] !== undefined && THREE.ShaderChunk[name] !== text) throw new Error(`three has its own ${name}. Give web/gl/${name}.glsl another name.`);
    THREE.ShaderChunk[name] = text;
  }
  const shared = uniforms();

  function vertexOf(source, { vertexHead = '', vertex = '' }) {
    source = patch(source, '#include <common>', `varying vec3 vWorld; varying vec3 vPlace;\n${vertexHead}`);
    source = patch(source, '#include <beginnormal_vertex>', `vec3 transformed = vec3(position); vPlace = transformed;\n{\n${vertex}\n}`);
    source = patch(source, '#include <begin_vertex>', '', 'instead');
    return patch(source, '#include <fog_vertex>', `vec4 worldAt_ = vec4(transformed, 1.);\n${INSTANCE}\nvWorld = (modelMatrix * worldAt_).xyz;`);
  }

  function lit(settings, clear) {
    const { head = '', vertexHead = '', vertex = '', surface = '', uniforms: own = {}, glow = false, ...rest } = settings;
    const physical = ['clearcoat', 'sheen', 'iridescence', 'transmission', 'anisotropy', 'ior', 'specularIntensity'].some((n) => n in rest);
    const it = new THREE[physical ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ fog: false, ...(clear ? { transparent: true, depthWrite: false, ...(glow ? { blending: THREE.AdditiveBlending } : {}) } : {}), ...rest });
    const through = !clear ? 'air' : glow ? 'airGlow' : 'airClear';
    it.userData.vertex = { vertexHead, vertex, own };
    it.customProgramCacheKey = () => [through, head, vertexHead, vertex, surface].join('|');
    it.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared, own);
      s.vertexShader = vertexOf(s.vertexShader, { vertexHead, vertex });
      let f = patch(s.fragmentShader, '#include <common>', `#include <air>\nvarying vec3 vWorld; varying vec3 vPlace;\n${head}`);
      f = patch(f, '#include <emissivemap_fragment>', `{\n${surface}\n}`);
      const sun = 'getDirectionalLightInfo( directionalLight, directLight );';
      f = patch(f, '#include <lights_fragment_begin>', patch(THREE.ShaderChunk.lights_fragment_begin, sun, 'directLight.color *= lightReach(vWorld);'), 'instead');
      f = patch(f, '#include <lights_fragment_maps>', `
        vec3 normalOut_ = normalize((vec4(normal, 0.) * viewMatrix).xyz);
        irradiance += PI * skyAround(vWorld, normalOut_);
        radiance += vWorld.y < 0. ? bloodGlow(vWorld.y, normalOut_) : skyLight(reflect(normalize(vWorld - cameraPosition), normalOut_), material.roughness);`);
      s.fragmentShader = patch(f, '#include <fog_fragment>', `gl_FragColor.rgb = ${through}(gl_FragColor.rgb, vWorld);`);
    };
    return it;
  }

  const own = (settings) => {
    const it = settings.isMaterial ? settings : new THREE.ShaderMaterial(settings);
    // The shared ones stay the same objects, so filling them once a frame reaches every material.
    Object.assign(it.uniforms, shared);
    return it;
  };

  /** The shadow of a material follows the same `vertex`. */
  function shade(material) {
    const { vertexHead = '', vertex = '', own: mine = {} } = material.userData.vertex ?? {}, it = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
    it.customProgramCacheKey = () => `shade|${vertexHead}|${vertex}`;
    it.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared, mine);
      s.vertexShader = patch(patch(s.vertexShader, '#include <common>', `varying vec3 vPlace;\n${vertexHead}`), '#include <begin_vertex>', `vec3 objectNormal = vec3(normal); vec3 transformed = vec3(position); vPlace = transformed;\n{\n${vertex}\n}`, 'instead');
    };
    return it;
  }

  const each = (it, act) => { it.traverse((o) => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) act(o); }); return it; };
  const triangle = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const flat = new THREE.Mesh(triangle), alone = new THREE.Scene(), still = new THREE.Camera();
  flat.frustumCulled = false; alone.add(flat); alone.matrixWorldAutoUpdate = false;

  return {
    THREE, shared, random, noise, HULL, SOLID, SEA, CLEAR, SHADE,
    solid: (settings = {}) => (settings.isShaderMaterial ? own(settings) : lit(settings, false)),
    clear: (settings = {}) => (settings.isShaderMaterial ? own(settings) : lit(settings, true)),
    shader: own,
    onSea: (it) => each(it, (o) => o.layers.set(SEA)),
    onClear: (it) => each(it, (o) => o.layers.set(CLEAR)),
    casts: (it) => each(it, (o) => { o.castShadow = true; o.layers.enable(SHADE); if (o.material.userData.vertex?.vertex) o.customDepthMaterial = shade(o.material); }),
    /** A material for `pass`: `fragment` sees vAt, 0 to 1 across the picture. */
    screen: (fragmentShader, settings = {}) => own({ vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, depthTest: false, depthWrite: false, ...settings }),
    /** Draws a material over a whole target, or over the screen for null. */
    /** What is painted at the start is painted once more when the graphics card was lost and has come back. */
    once(draw) { const paint = () => { draw(); renderer.setRenderTarget(null); }; paint(); renderer.domElement.addEventListener('webglcontextrestored', paint); },
    pass(material, target) { flat.material = material; renderer.setRenderTarget(target); renderer.render(alone, still); },
    /** One shape out of many. Those that lack a color, or a place on the surface, get a plain one. */
    merge(shapes) {
      const all = shapes.map((g) => (g.index ? g.toNonIndexed() : g)), names = new Set(all.flatMap((g) => Object.keys(g.attributes)));
      for (const g of all) for (const n of names) if (!g.attributes[n]) {
        const size = all.find((o) => o.attributes[n]).attributes[n].itemSize, many = g.attributes.position.count * size;
        g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(many).fill(n === 'color' ? 1 : 0), size));
      }
      return mergeVertices(mergeGeometries(all));
    },
    /** Moves a shape: `at`, `turn` (x, y, z in radians) and `size` are rows of three. */
    put: (shape, { at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1] } = {}) => shape.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...size))),
    /** Gives every corner of a shape one color. */
    tint(shape, color) { const c = new THREE.Color(color), n = shape.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); return shape.setAttribute('color', new THREE.BufferAttribute(a, 3)); },
    /** A rope, rib or spar through places, as thick as `thick(t)` says. */
    tube(places, thick, { long = 24, around = 8 } = {}) {
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(places.map((p) => new THREE.Vector3(...p))), long, 1, around), p = g.attributes.position, n = g.attributes.normal, q = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { const r = thick(q.getX(i)) - 1; p.setXYZ(i, p.getX(i) + n.getX(i) * r, p.getY(i) + n.getY(i) * r, p.getZ(i) + n.getZ(i) * r); }
      return g;
    },
  };
}

/** Builds several parts and drives them together. `parts` is `{ name: () => import(...) }`. One that is missing or throws is reported and left out, and the others go on.
 * `ctx.turn` is waited for before each, and `ctx.did` hears its name after, so a page can show how far it has come. */
export async function together(ctx, parts, where = '') {
  const alive = [];
  await Promise.all(Object.entries(parts).map(async ([name, load], order) => {
    try {
      const part = await load(); await ctx.turn?.();
      const making = part.create(ctx); ctx.did?.(where + name);
      alive.push({ name: where + name, order, it: await making });
    } catch (error) { ctx.report(where + name, error); }
  }));
  alive.sort((a, b) => a.order - b.order);
  const run = (what) => (...a) => { for (let i = 0; i < alive.length; i++) if (alive[i].it[what]) try { alive[i].it[what](...a); } catch (error) { ctx.report(alive[i].name, error); alive.splice(i--, 1); } };
  return { update: run('update'), before: run('before'), fresh: run('fresh'), part: (name) => alive.find((a) => a.name === where + name)?.it };
}
