// What lives and what is let go into the sea, part by part. The sparks come first, because the others throw them.
import { create as makeSparks } from './sparks.js';

export const create = async (ctx) => {
  const sparks = makeSparks(ctx), parts = await ctx.together({ ...ctx, sparks }, {
    skates: () => import('./skates.js'),
    school: () => import('./school.js'),
    trails: () => import('./trails.js'),
    harpoons: () => import('./harpoons.js'),
    boats: () => import('./boats.js'),
    gulls: () => import('./gulls.js'),
    lather: () => import('./lather.js'),
    motes: () => import('./motes.js'),
  }, 'life/');
  return { update(s, dt) { parts.update(s, dt); sparks.update(s); }, before(s) { parts.before(s); }, fresh(s) { parts.fresh(s); } };
};
