// The six files. Blood says how loud the two loops are and counts what is due. A file that is missing or cannot play is silence.
/** How long each loop is, in seconds. A browser that keeps what the encoder put around it has a longer buffer, and then the loop begins after the lead. */
const LOOPS = { surface: { loud: 'loud_surface', long: 24 }, deep: { loud: 'loud_deep', long: 22 } }, LEAD = 1105 / 48000;
const HITS = { harpoon: 'cue_harpoon', hit: 'cue_hit', seal: 'cue_seal', jaw: 'cue_jaw' };

export function sounds(load, state, settings) {
  let air = null, main = null, held = false, sleep = 0;
  const loops = {}, hits = {}, heard = Object.fromEntries(Object.values(HITS).map((n) => [n, state[n]]));

  async function read(name) { try { return await air.decodeAudioData(await load(name)); } catch { return null; } }
  function voice(buffer, loud) { const it = air.createBufferSource(), gain = air.createGain(); it.buffer = buffer; gain.gain.value = loud; it.connect(gain).connect(main); return { it, gain }; }

  /** Sound, or none: it fades in a moment, and only then the sound's clock stands still, so nothing clicks and every loop goes on where it was. */
  function settle() {
    if (!air) return;
    clearTimeout(sleep);
    main.gain.setTargetAtTime(held ? 0 : settings.get('sound') ** 2, air.currentTime, held ? .03 : .08);
    if (held) sleep = setTimeout(() => air.suspend().catch(() => {}), 160); else air.resume().catch(() => {});
  }

  function begin() {
    air = new AudioContext(); main = air.createGain(); main.gain.value = 0; main.connect(air.destination); settle();
    for (const name of Object.keys(HITS)) read(name).then((buffer) => { hits[name] = buffer; });
    for (const [name, { long }] of Object.entries(LOOPS)) read(name).then((buffer) => {
      if (!buffer) return;
      const { it, gain } = voice(buffer, 0), extra = Math.max(buffer.duration - long, 0);
      it.loop = true; it.loopStart = Math.min(extra, LEAD); it.loopEnd = Math.min(it.loopStart + long, buffer.duration);
      it.start(0, it.loopStart); loops[name] = gain;
    });
  }

  // Half way along the slider sounds half as loud, and all of it is the files as they are.
  settings.on((name) => { if (name === 'sound') settle(); });

  return {
    /** The player's first key or click. A later one tries again when the browser did not let the first one through. */
    wake() { if (!air) { try { begin(); } catch { air = null; } } else if (!held && air.state !== 'running') settle(); },
    hold(yes) { if (held !== yes) { held = yes; settle(); } },
    /** Another scene stands in the view block. What was due there by now is not played. */
    fresh() { for (const part of Object.values(HITS)) heard[part] = state[part]; },
    update() {
      for (const [name, part] of Object.entries(HITS)) {
        const due = Math.min(state[part] - heard[part], 3); heard[part] = state[part];
        // Each has a voice of its own, so none cuts another off.
        for (let i = 0; i < due && air && hits[name]; i++) voice(hits[name], name === 'jaw' ? state.jaw_loud : 1).it.start(air.currentTime + i * .04);
      }
      for (const [name, { loud }] of Object.entries(LOOPS)) loops[name]?.gain.setTargetAtTime(state[loud], air.currentTime, .18);
    },
  };
}
