// The ship, part by part. Each one hangs what it makes on `ctx.ship`, which moves and turns with her: bow -Z, starboard +X, up +Y, origin at the waterline amidships.
//
// The parts share two things: `skins`, what she is made of, and `pose`, how far the fold is and where the joints of the masts are.
import { shadeIn } from './bake.js';
import { lights } from './lights.js';
import { ease } from './shape.js';
import { pose as makePose } from './pose.js';
import { skins as makeSkins } from './skins.js';

export async function create(ctx) {
  const skins = makeSkins(ctx), pose = makePose(), lamps = lights(skins.shared.uGlow.value), { state } = ctx;
  pose.update(state); lamps.update(state);
  // What lies still on her tells it here, and `others` what only stands in its light.
  const still = { seen: [], others: [] };
  const parts = await ctx.together({ ...ctx, skins, pose, still }, {
    hull: () => import('./hull.js'),
    gallery: () => import('./gallery.js'),
    deck: () => import('./deck.js'),
    ribs: () => import('./ribs.js'),
    guns: () => import('./guns.js'),
    helm: () => import('./helm.js'),
    rig: () => import('./rig.js'),
    crew: () => import('./crew.js'),
    lanterns: () => import('./lanterns.js'),
  }, 'ship/');
  shadeIn({ ...ctx, ...still });
  // Beyond FAR she is drawn with the same points and a third of the triangles, and what is too small to see is left out.
  const FAR = 150, both = [], tiny = []; ctx.ship.traverse((it) => { const index = it.geometry?.userData.far; if (index) { const near = it.geometry, far = new ctx.kit.THREE.BufferGeometry(); Object.assign(far.attributes, near.attributes); far.setIndex(index); both.push([it, near, far]); } if (it.userData.tiny) tiny.push(it); });
  const away = (s) => Math.hypot(s.eye_pos[0] - s.ship_pos[0], s.eye_pos[1] - s.ship_pos[1], s.eye_pos[2] - s.ship_pos[2]);
  let ending = 0;
  return {
    update(s, dt) {
      // In the end nothing is held open for the eye at the wheel: everything closes in front of it, and the daylight stays outside.
      const last = s.beat === 9; ending = last ? Math.min(ending + (dt || 0) / 1.0, 1) : 0; pose.ending = ending; skins.shared.uShut.value = last ? Math.min((1 - s.slits) * 1.5, 1) * pose.tight : 0;
      const far = away(s) > FAR - (pose.far ? 10 : 0); if (far !== !!pose.far) { pose.far = far; for (const [it, near, low] of both) it.geometry = far ? low : near; }
      pose.update(s); lamps.update(s); skins.shared.uWet.value = s.wet; skins.shared.uInside.value = 1.5 * pose.tight * s.lamps * s.slits * s.slits * ease(.2, .8, s.eye_mode); parts.update(s, dt); for (const it of tiny) if (far) it.visible = false; else if (!it.userData.own) it.visible = true;
    },
    before(s) { parts.before(s); },
    fresh(s) { parts.fresh(s); },
  };
}
