// Plays the whole act without drawing, many times faster than life, through the same doors a player has: keys, mouse and time.
//   node tools/play.mjs                              every style, seeds 7 8 9
//   node tools/play.mjs --style average,good --seeds 7,8 --log
// `--log` tells what happened when. It ends with 1 when something went wrong.
// The styles are in tools/players.mjs.
import { readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { parseArgs } from 'node:util';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { open } from '../web/sim.js';
import { STYLES, player } from './players.mjs';

export const BEATS = ['morning', 'first', 'school', 'dusk', 'night', 'quiet', 'passage', 'rise', 'rescue', 'closing'];
const FRAME = 1 / 30, clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** One act, from the first second to the black. Answers when each beat began, what was saved, and what went wrong. */
export async function act(style, seed, { most = STYLES[style].most ?? 1500, bytes = readFileSync(new URL('../web/ocean.wasm', import.meta.url)), log = false } = {}) {
  const sim = await open(bytes, { seed }), { state: s } = sim, hand = player(sim, style, seed), begun = [0], wrong = new Set(), notes = [];
  const note = (text) => notes.push(`${clock(s.time)} ${BEATS[s.beat]} ${text}`);
  let beat = 0, hour = s.hour, day = 0, pearls = 0, hits = 0, bigAt = null, duskHits = 0, seenRise = 0, under = 0, farthest = 0, lostFor = 0, lostMost = 0, blows = 0, evening = 0, moon = 0, leapt = 0, shallow = 0, shook = 0, ended = 0, before = [...s.boats].map((b) => b.state);
  const saved = () => s.boats.filter((b) => b.state === 4).length;
  while (s.time < most) {
    hand.move(FRAME); sim.frame(FRAME);
    if (s.beat !== beat) {
      if (s.beat !== beat + 1) wrong.add(`beat ${beat} was followed by ${s.beat}`);
      if (s.beat === 4 && bigAt && Math.hypot(s.prey[3].pos[0] - bigAt[0], s.prey[3].pos[2] - bigAt[2]) > 3) wrong.add('the big one of the night is not the one of the dusk');
      beat = s.beat; begun[beat] = s.time; note(`begins at ${s.hour.toFixed(1)}, ship ${Math.round(s.ship_pos[0])},${Math.round(s.ship_pos[2])}, ${Math.round(s.depth)} deep`);
    }
    // Things that may never happen.
    if (s.hour < hour - 12) day++; else if (s.hour < hour) wrong.add('the hour ran backward'); hour = s.hour;
    for (const n of [...s.ship_pos, ...s.eye_pos, ...s.eye_quat, s.speed, s.needle]) if (!Number.isFinite(n)) wrong.add('a number is not one');
    shallow = s.sealed && s.depth < 8 && beat < 9 ? shallow + FRAME : 0; if (shallow > 5) wrong.add('shut and still above nine meters');
    if (s.depth > 131) wrong.add('deeper than she goes');
    if (s.pearls > pearls) { pearls = s.pearls; note(`pearl ${pearls}`); }
    if (s.cue_hit > hits) { hits = s.cue_hit; if (beat === 3) duskHits++; note(`hit ${hits}`); }
    if (s.shudder > .95 && shook < .5) { blows++; note('a blow'); } shook = s.shudder;
    s.boats.forEach((b, i) => { if (b.state !== before[i]) { if (b.state > 1) note(`boat ${i + 1} ${['', '', 'is taken', 'on the line', 'is free', 'is lost'][b.state]}`); before[i] = b.state; } });
    if (beat === 3 && s.prey[3].kind === 3) bigAt = [...s.prey[3].pos];
    for (let i = 0; i < s.stones.length; i += 4) {
      const [x, z, wide, top] = s.stones.subarray(i, i + 4), y = s.ship_pos[1]; if (!wide || y > top - 6) continue;
      const down = Math.min((top - y) / (top + 230), 1), reach = wide * (.48 * down ** .25 + .52 * down * down);
      if (Math.hypot(s.ship_pos[0] - x, s.ship_pos[2] - z) < reach - 6) { if (!wrong.has('she is inside a pinnacle')) note(`inside the pinnacle at ${x},${z}: ${(reach - Math.hypot(s.ship_pos[0] - x, s.ship_pos[2] - z)).toFixed(1)} m in, ${(top - y).toFixed(0)} under its top, speed ${s.speed.toFixed(1)}`); wrong.add('she is inside a pinnacle'); }
    }
    if (s.depth < 4) for (const b of s.boats) {
      const x = b.pos[0] - s.ship_pos[0], z = b.pos[2] - s.ship_pos[2], sin = Math.sin(s.heading), cos = Math.cos(s.heading);
      if (b.state < 5 && Math.abs(x * cos + z * sin) < 5.5 && Math.abs(x * sin - z * cos) < 24) wrong.add('a boat goes through her hull');
    }
    if (beat < 6) farthest = Math.max(farthest, Math.hypot(s.ship_pos[0], s.ship_pos[2] + 1050));
    if (beat === 1 || beat === 2 || beat === 4) {
      // Somebody who looks for the trail has to find it: how long it stays further than 130 m from the ship.
      let near = 1e9; for (let i = 0; i < 1024; i += 16) near = Math.min(near, Math.hypot(s.trail[i] - s.ship_pos[0], s.trail[i + 1] - s.ship_pos[1], s.trail[i + 2] - s.ship_pos[2]));
      lostFor = s.trail_len && near < 130 ? 0 : lostFor + FRAME; lostMost = Math.max(lostMost, lostFor);
    }
    if (beat === 7 && s.beat_part > .6 && Math.hypot(s.ship_pos[0] - 80, s.ship_pos[2] + 2600) < 600) wrong.add('the coast rises with her under it');
    if (beat === 7) seenRise += s.depth < 1 ? FRAME : 0;
    if (beat === 4 && s.prey[3].pos[1] > 2 && !leapt) { leapt = s.time; note('the big one breaks through the surface'); }
    if (beat === 4 && leapt && s.depth < 1) moon += FRAME;
    if (beat === 8 && s.depth > 1) under += FRAME;
    if ((beat === 3 || beat === 4) && s.depth < 1 && s.hour > 17 || beat === 4 && s.depth < 1) evening += FRAME;
    if (beat === 9 && s.beat_part >= 1 && !ended) { ended = s.time; if (Math.abs(s.heading) < 2.6) wrong.add('the wheel does not look back out'); if (s.fold < 1 || s.slits > 0 || s.eye_mode > 0) wrong.add('the end is not shut and dark'); if (s.ship_pos[2] > -2600) wrong.add(`the end is out at ${Math.round(s.ship_pos[2])}`); most = s.time + 5; }
  }
  if (lostMost > 45) wrong.add(`no trail near her for ${Math.round(lostMost)} s`);
  if (begun[8] && seenRise < 5) wrong.add(`the rise was seen for ${seenRise.toFixed(0)} s from the surface`);
  if (style === 'average' && evening < 60) wrong.add(`only ${evening.toFixed(0)} s of the evening from the deck`);
  if (begun[5] && !leapt) wrong.add('the night ended before the big one broke through the surface');
  if (duskHits > 4) wrong.add('the big one can be worn out before the night');
  if (!ended && !STYLES[style].endless) wrong.add(`it hangs in ${BEATS[beat]}`);
  return { style, seed, begun, ended, beat, saved: saved(), pearls, hits, shots: s.cue_harpoon, duskHits, blows, farthest, lostMost, under, evening, moon, wrong: [...wrong], notes: log ? notes : [] };
}

function tell(r) {
  const parts = r.begun.map((t, i) => `${BEATS[i]} ${Math.round((r.begun[i + 1] ?? (r.ended || t)) - t)}`).join('  ');
  console.log(`${r.style.padEnd(9)}seed ${r.seed}  ${r.ended ? clock(r.ended).padStart(5) : `in ${BEATS[r.beat]}`}  boats ${r.saved}  pearls ${r.pearls}  hits ${r.hits}/${r.shots}${r.duskHits ? ` (${r.duskHits} at dusk)` : ''}  blows ${r.blows}  evening on deck ${Math.round(r.evening)} s, ${Math.round(r.moon)} of it after the leap\n         ${parts}`);
  for (const n of r.notes) console.log(`         ${n}`);
  for (const w of r.wrong) console.log(`   WRONG ${w}`);
}

if (!isMainThread && workerData?.play) parentPort.on('message', async ({ style, seed, log }) => parentPort.postMessage(await act(style, seed, { log })));
else if (import.meta.main) {
  const { values: v } = parseArgs({ options: { style: { type: 'string', default: Object.keys(STYLES).join() }, seeds: { type: 'string', default: '7,8,9' }, log: { type: 'boolean' }, jobs: { type: 'string', default: String(Math.min(8, availableParallelism())) } } });
  const todo = v.style.split(',').flatMap((style) => v.seeds.split(',').map((seed) => ({ style, seed: +seed, log: v.log }))), all = [];
  for (const { style } of todo) if (!STYLES[style]) throw new Error(`--style knows ${Object.keys(STYLES).join(', ')}.`);
  const order = todo.map((t) => `${t.style}${t.seed}`);
  await Promise.all(Array.from({ length: Math.min(+v.jobs, todo.length) }, async () => {
    const hand = new Worker(new URL(import.meta.url), { workerData: { play: true } });
    try { while (todo.length) { const it = todo.shift(); all.push(await new Promise((done, lost) => { hand.once('message', done); hand.once('error', lost); hand.postMessage(it); })); } } finally { await hand.terminate(); }
  }));
  all.sort((a, b) => order.indexOf(`${a.style}${a.seed}`) - order.indexOf(`${b.style}${b.seed}`)).forEach(tell);
  if (all.some((r) => r.wrong.length)) process.exitCode = 1;
}
