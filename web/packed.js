// Where the page's parts come from in the finished page: from the page itself. They stand at its end, and one that is asked for before it arrived is waited for.
import { PROGRAMS } from 'programs';

const there = (id) => { const it = document.getElementById(id); return it && (it.nextSibling || document.readyState !== 'loading') ? it : null; };
const text = (id) => new Promise((done, lost) => {
  const look = () => {
    const it = there(id);
    if (it) { watch.disconnect(); done(it.textContent); } else if (document.readyState !== 'loading') { watch.disconnect(); lost(new Error(`${id} is missing.`)); }
  };
  const watch = new MutationObserver(look);
  watch.observe(document, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', look, { once: true });
  look();
});
const bytes = async (id) => Uint8Array.from(atob(await text(id)), (c) => c.charCodeAt(0));

export const programs = async () => PROGRAMS;
export const wasm = async () => new Response(new Blob([await bytes('blood')]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
export const sound = async (name) => (await bytes(`sound-${name}`)).buffer;
