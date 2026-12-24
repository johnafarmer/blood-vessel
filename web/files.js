// Where the page's parts come from while working on it: tools/serve.mjs. tools/pack.mjs puts packed.js with the same names in its place, because the finished
// page carries all of it.
const at = (path) => new URL(path, import.meta.url);

/** Every file of web/gl by its name without the ending. */
export const programs = async () => (await fetch(at('gl/all.json'))).json();
export const wasm = async () => (await fetch(at('ocean.wasm'))).arrayBuffer();
export const sound = async (name) => (await fetch(at(`sound/${name}.mp3`))).arrayBuffer();
