// The last look at the picture: bloom from what is bright, a film curve, a light vignette and fine grain, and the sheet of blood that runs over the view
// when the eye goes through the surface.
const STEPS = 6;
/** Seconds the sheet needs to run off, on the way up and on the way down. */
const RUNS = 2.3, CLEARS = 1.1;

export function create({ kit, renderer, state }) {
  const { THREE } = kit, half = () => new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const rooms = Array.from({ length: STEPS }, half), from = { value: null }, bloom = { value: rooms[0].texture }, step = { value: new THREE.Vector3() }, sheet = { value: new THREE.Vector4(-1, 9, 0, 0) };
  const down = kit.screen('#include <sea_bloom>', { uniforms: { uFrom: from, uStep: step }, defines: { DOWN: 1 } });
  const up = kit.screen('#include <sea_bloom>', { uniforms: { uFrom: from, uStep: step }, blending: THREE.AdditiveBlending, transparent: true });
  const last = kit.screen('#include <sea_finish>', { uniforms: { uFrom: from, uBloom: bloom, uSheet: sheet } });
  const size = new THREE.Vector2();
  let under = state.eye_under, since = 9;
  return {
    update(s, dt) {
      const now = s.eye_under, jumped = Math.abs(now - under) > 3;
      // Through the surface, one way or the other. Somebody put elsewhere has not gone through anything.
      if ((now > 0) !== (under > 0) && !jumped) since = 0; else since = jumped ? 9 : since + dt;
      under = now;
      // How high the blood stands before the eye, how much of the sheet has run off since, and which way it went.
      sheet.value.set(now, now > 0 ? since / CLEARS : since / RUNS, now > 0 ? 1 : 0, 0);
    },
    draw(picture) {
      renderer.getDrawingBufferSize(size);
      let w = size.x, h = size.y;
      for (const room of rooms) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); if (room.width !== w || room.height !== h) room.setSize(w, h); }
      let source = picture; w = size.x; h = size.y;
      rooms.forEach((room, i) => { from.value = source; step.value.set(1 / w, 1 / h, i ? 0 : 1); kit.pass(down, room); source = room.texture; w = room.width; h = room.height; });
      for (let i = STEPS - 1; i > 0; i--) { from.value = rooms[i].texture; step.value.set(1 / rooms[i].width, 1 / rooms[i].height, 0); kit.pass(up, rooms[i - 1]); }
      from.value = picture; kit.pass(last, null);
    },
  };
}
