// The light of the hour, the sky as a dome, and the small map of it that everything mirrors. It sets the shared colors, so it is told about a frame first.
export function create({ scene, kit, uniforms: u, skymap, state, renderer }) {
  const { THREE } = kit, mix = THREE.MathUtils.lerp, ease = THREE.MathUtils.smoothstep;

  // Noise for sky and sea, drawn once.
  const grain = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: Math.min(4, renderer.capabilities.getMaxAnisotropy()) });
  const bake = kit.screen('#include <sky_grain>'); kit.once(() => { kit.pass(bake, grain); bake.dispose(); });
  u.uGrain.value = grain.texture;

  const cloud = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  const heap = kit.screen('#include <sky_cloud>'); kit.once(() => { kit.pass(heap, cloud); heap.dispose(); });

  const own = { uCloud: { value: cloud.texture }, uSunSeen: { value: new THREE.Color() }, uCloudThin: { value: new THREE.Color() }, uCloudThick: { value: new THREE.Color() }, uBand: { value: new THREE.Vector4(.552, -.814, -.180, 0) } };
  const map = kit.screen('#include <air>\n#include <sky>\nvarying vec2 vAt; void main() { gl_FragColor = vec4(sky(skyWay(vAt), 0.), 1.); }', { uniforms: own });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), kit.shader({
    side: THREE.BackSide, depthWrite: false, uniforms: own,
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 100. + cameraPosition, 1.); gl_Position = p.xyww; }',
    fragmentShader: '#include <sky>\nvarying vec3 vWay; void main() { gl_FragColor = vec4(uEyeUnder > 0. ? vec3(0.) : sky(normalize(vWay), 1.), 1.); }',
  }));
  dome.frustumCulled = false; dome.renderOrder = 1000; scene.add(dome);

  // Each hour is a mix of these. high: overhead. low: at the horizon. thin and thick: clouds the light comes through, and those it does not. seen: the sun
  // as it stains air and clouds. light: what falls on things.
  const look = (high, low, thin, thick, seen, light) => Object.fromEntries(Object.entries({ high, low, thin, thick, seen, light }).map(([k, c]) => [k, new THREE.Color(...c)]));
  const NIGHT = look([.0042, .0030, .0160], [.0170, .0110, .0400], [.026, .022, .056], [.0055, .0040, .0150], [0, 0, 0], [0, 0, 0]);
  const DAWN = look([.050, .050, .092], [.300, .205, .235], [.250, .205, .255], [.040, .040, .066], [1.15, .52, .28], [1.0, .62, .42]);
  const MORNING = look([.090, .094, .134], [.360, .305, .345], [.500, .455, .510], [.078, .080, .108], [1.05, .56, .30], [1.32, 1.00, .70]);
  const DAY = look([.110, .130, .180], [.400, .380, .420], [.560, .540, .580], [.085, .092, .120], [1.0, .86, .70], [1.55, 1.34, 1.08]);
  const DUSK = look([.040, .034, .092], [.170, .078, .130], [.185, .080, .140], [.026, .018, .054], [2.10, .98, .26], [1.75, .86, .36]);
  const now = look([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]), MOON = new THREE.Color(.62, .67, .95), below = new THREE.Vector3();

  function update(s) {
    const up = s.sun_dir[1], late = s.hour > 12 && s.hour < 23, open = 1 - s.light_loss * .93, light = u.uLightColor.value;
    const day = ease(up, .22, .62), risen = ease(up, late ? .02 : -.02, late ? .44 : .16), dark = s.night;
    for (const k of Object.keys(now)) now[k].copy(late ? DUSK[k] : DAWN[k]).lerp(MORNING[k], risen).lerp(DAY[k], day).lerp(NIGHT[k], dark);
    // A storm takes the color out of the light and presses the clouds down.
    const gloom = Math.max(s.storm, s.light_loss);
    for (const k of ['high', 'low', 'thin', 'thick']) { const c = now[k], g = (c.r + c.g + c.b) / 3; c.lerp(light.setRGB(g * .98, g * .96, g * 1.08), gloom * .55).multiplyScalar(open * (k === 'thick' ? 1 - gloom * .35 : 1)); }
    u.uSkyHigh.value.copy(now.high).lerp(now.thick, s.overcast * .35); u.uSkyLow.value.copy(now.low);
    own.uCloudThin.value.copy(now.thin); own.uCloudThick.value.copy(now.thick);
    own.uSunSeen.value.copy(now.seen).multiplyScalar(open * (1 - .75 * s.storm) * ease(up, -.14, .04));
    // The sun until it is down, then the moon.
    const sun = ease(up, -.02, .10), moon = s.night * ease(s.moon_dir[1], -.02, .12), byDay = sun >= moon * .22;
    const way = u.uLightDir.value.fromArray(byDay ? s.sun_dir : s.moon_dir); way.y = Math.max(way.y, .05); way.normalize();
    if (byDay) light.copy(now.light).multiplyScalar(sun * (1 - .36 * s.overcast) * (1 - .8 * s.storm) * open);
    else light.copy(MOON).multiplyScalar(.30 * moon * (1 - .4 * s.overcast) * open);
    // Under the surface it comes from ahead on the left, whatever the hour: what is seen there is the brightest torn place and not the sun.
    const under = ease(s.eye_under, 1, 9); if (under > 0) { below.set(-.27, .80, -.72).normalize(); way.lerp(below, under).normalize(); }
    // What goes down into the sea: all of the sky, and the sun the more the higher it stands.
    const down = u.uSeaLight.value.copy(now.high).add(now.low).multiplyScalar(.5 / open * (1 + s.light_loss * .35)), most = mix(.22, .42, Math.max(way.y, 0));
    // By night the blood still holds a little wine of its own.
    down.r += .10 * dark * open; down.g += .05 * dark * open; down.b += .10 * dark * open;
    down.r += light.r * most; down.g += light.g * most; down.b += light.b * most; down.multiplyScalar((1 - .52 * ease(s.eye_under, 10, 45)) * (1 + 1.1 * dark * under));
  }
  update(state);
  return { update, before() { kit.pass(map, skymap); } };
}
