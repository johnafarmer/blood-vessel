// The picture: opens the graphics card, fills the shared uniforms from the view block, and draws a frame in its order.
//
//   sky into a small map  >  the ship's shadow  >  solid things into a smooth half float picture with depth  >  the sea, which reads both
//   >  the air below, over everything so far, when the eye is under  >  clear things and particles, each through its own air  >  bloom and the film curve
//
// Solid things, the sea and clear things are one scene on three layers, and share one multisampled target. three settles it into a plain picture and a depth
// picture after each pass, so the next one can read what is there while it draws on.
import * as THREE from 'three';
import { SIDE, SIZE, TILES } from '../sim.js';
import { CLEAR, SEA, SHADE, SOLID, kit as makeKit, together } from './kit.js';
import { pace } from './pace.js';
import { PARTS } from './parts.js';

/** Meters around the ship that her shadow reaches. */
const SHADOW = 42, FAR = 14000;

export async function open(canvas, sim, programs, { steady = false, report, turn, did }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  renderer.autoClear = false;
  renderer.info.autoReset = false;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(1);

  const { state } = sim, kit = makeKit(programs, renderer), { shared } = kit, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .12, FAR);
  scene.matrixWorldAutoUpdate = false;

  const tiles = (data, sideways) => Object.assign(new THREE.DataArrayTexture(data, SIDE, SIDE, TILES), {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: sideways, needsUpdate: true,
  });
  const places = tiles(sim.places, 1), slopes = tiles(sim.slopes, Math.min(8, renderer.capabilities.getMaxAnisotropy()));
  shared.uPlaces.value = places; shared.uSlopes.value = slopes; shared.uTiles.value.set(...SIZE);

  const skymap = new THREE.WebGLRenderTarget(512, 128, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping });
  shared.uSkyMap.value = skymap.texture;

  const picture = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) });
  shared.uScene.value = picture.texture; shared.uSceneDepth.value = picture.depthTexture;

  const sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.layers.enableAll(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; sun.shadow.radius = 1.6;
  Object.assign(sun.shadow.camera, { left: -SHADOW, right: SHADOW, top: SHADOW, bottom: -SHADOW, near: 1, far: 220 });
  sun.shadow.camera.layers.set(SHADE);
  scene.add(sun, sun.target);

  /** Moves and turns with the ship. Its bow is -Z, starboard +X, and its origin the waterline amidships. */
  const ship = new THREE.Group(); scene.add(ship);

  const ctx = { scene, camera, renderer, kit, uniforms: shared, sea: { places, slopes, side: SIDE, size: SIZE }, skymap, picture, sun, ship, state, height: sim.height, report, turn, did, together };
  did?.('card');
  const parts = await together(ctx, PARTS);

  const unclip = { value: new THREE.Matrix4() }, below = kit.screen('#include <sea_below>', { uniforms: { uUnclip: unclip } });
  const plain = kit.screen('uniform sampler2D uFrom; varying vec2 vAt; void main() { vec3 c = texture2D(uFrom, vAt).rgb; gl_FragColor = vec4(pow(c / (c + .6), vec3(1. / 2.2)), 1.); }', { uniforms: { uFrom: { value: picture.texture } } });

  let width = 1, height = 1, dpr = 1, scale = 1, lost = false, moved = false;
  const judge = pace();
  function fit() {
    const across = Math.max(1, Math.round(width * dpr * scale)), down = Math.max(1, Math.round(height * dpr * scale));
    renderer.setSize(across, down, false);
    picture.setSize(across, down);
    shared.uScreen.value.set(across, down, 1 / across, 1 / down);
    camera.aspect = width / height;
    sim.aspect(camera.aspect);
  }
  canvas.addEventListener('webglcontextlost', () => { lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; places.needsUpdate = slopes.needsUpdate = true; });

  function tell() {
    const s = state, u = shared, copy = (name, row) => u[name].value.fromArray(row);
    for (const [name, value] of [['uTime', s.time], ['uHour', s.hour], ['uNight', s.night], ['uOvercast', s.overcast], ['uStorm', s.storm], ['uSwell', s.swell], ['uDread', s.dread], ['uLightLoss', s.light_loss],
      ['uEyeUnder', s.eye_under], ['uEyeMode', s.eye_mode], ['uDrain', s.drain], ['uFold', s.fold], ['uLamps', s.lamps]]) u[name].value = value;
    copy('uSunDir', s.sun_dir); copy('uMoonDir', s.moon_dir); copy('uVoid', s.void_pos); copy('uEye', s.eye_pos); copy('uWind', s.wind); copy('uDrift', s.drift);
    camera.position.fromArray(s.eye_pos); camera.quaternion.fromArray(s.eye_quat);
    camera.fov = THREE.MathUtils.radToDeg(s.eye_fov); camera.near = .12 + .6 * s.eye_mode;
    const [right, low] = s.eye_shift; if (right || low) camera.setViewOffset(width, height, -right * width, -low * height, width, height); else if (camera.view?.enabled) camera.clearViewOffset();
    camera.updateProjectionMatrix();
    u.uNearFar.value.set(camera.near, FAR);
    ship.position.fromArray(s.ship_pos); ship.quaternion.fromArray(s.ship_quat);
  }

  function pass(layer) {
    camera.layers.set(layer);
    renderer.setRenderTarget(picture);
    renderer.render(scene, camera);
  }

  function draw(seconds) {
    if (lost) return;
    if (!steady) { const next = judge(seconds, scale); if (next !== scale) { scale = next; fit(); } }
    renderer.info.reset();
    places.needsUpdate = slopes.needsUpdate = true;
    tell();
    if (moved) moved = false; else parts.update(state, seconds);
    // The light stands off the ship, so her shadow falls from wherever she is.
    sun.target.position.copy(ship.position); sun.position.copy(ship.position).addScaledVector(shared.uLightDir.value, 110);
    sun.color.copy(shared.uLightColor.value); sun.intensity = Math.PI;
    scene.updateMatrixWorld(); camera.updateMatrixWorld();
    shared.uShip.value.copy(ship.matrixWorld); shared.uShipBack.value.copy(ship.matrixWorld).invert();
    shared.uShadowMatrix.value = sun.shadow.matrix; shared.uShadowMap.value = sun.shadow.map?.depthTexture ?? null;
    parts.before(state);

    renderer.setRenderTarget(picture); renderer.clear();
    renderer.shadowMap.needsUpdate = true;
    pass(SOLID);
    shared.uShadowMap.value = sun.shadow.map?.depthTexture ?? null;
    pass(SEA);
    if (state.eye_under > 0) {
      unclip.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      kit.pass(below, picture);
    }
    pass(CLEAR);
    const finish = parts.part('finish');
    if (finish) finish.draw(picture.texture); else kit.pass(plain, null);
  }

  /** Makes the programs of the picture that comes first, all at once and beside the page. Drawn without this they are made one after another, and the page stands still.
   * The parts are told about the picture here, and not once more when it is drawn. */
  function ready() {
    const was = renderer.getRenderTarget(), seen = new THREE.Group();
    tell(); parts.update(state, 0); moved = true;
    scene.traverseVisible((it) => { if (it.material) seen.children.push(it); });
    camera.layers.enableAll(); renderer.setRenderTarget(picture);
    const made = renderer.compileAsync(seen, camera, scene);
    renderer.setRenderTarget(was);
    return made;
  }

  /** Makes every program ahead of time and beside the game, also of what is not seen yet, so nothing halts the picture when it first appears. */
  function warm() {
    const was = renderer.getRenderTarget();
    camera.layers.enableAll(); renderer.setRenderTarget(picture);
    renderer.compileAsync(scene, camera).catch((error) => report('warming', error));
    renderer.setRenderTarget(was);
  }

  return {
    draw, ready, warm, ctx, renderer,
    resize(w, h, ratio) { width = Math.max(1, w); height = Math.max(1, h); dpr = Math.min(ratio || 1, 3); fit(); },
    /** Another scene stands in the view block: whatever a part kept of the last one is let go. */
    fresh() { parts.fresh(state); },
    /** Reads one point back, so a clock can tell when the card is done. */
    settle() { const gl = renderer.getContext(), px = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); },
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, scale }),
  };
}
