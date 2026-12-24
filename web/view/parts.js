// The parts of the picture, in the order they are told about a frame. The sky comes first, because it sets the light for the rest.
// A folder's `index.js` lists its own parts the same way, so an owner adds one without coming here.
export const PARTS = {
  sky: () => import('./sky.js'),
  sea: () => import('./sea.js'),
  wake: () => import('./wake.js'),
  spray: () => import('./spray.js'),
  ship: () => import('./ship/index.js'),
  coast: () => import('./coast/index.js'),
  life: () => import('./life/index.js'),
  finish: () => import('./finish.js'),
};
