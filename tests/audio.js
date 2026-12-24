// Record what the packed page asks of the browser's real audio engine.
export function soundProbe() {
  const Native = window.AudioContext, source = AudioBufferSourceNode.prototype.start, gain = AudioParam.prototype.setTargetAtTime;
  const target = new WeakMap(), names = new WeakMap(), nodes = new WeakMap();
  window.heard = { contexts: [], decoded: [], started: [], bad: 0 };
  window.AudioContext = class extends Native {
    constructor(...args) {
      super(...args);
      heard.contexts.push({ context: this, gains: [] });
    }
    createGain() {
      const node = super.createGain();
      heard.contexts.find(({ context }) => context === this).gains.push(node);
      return node;
    }
    createBufferSource() {
      const node = super.createBufferSource(), connect = node.connect;
      node.connect = function (destination, ...args) {
        if (destination instanceof GainNode) nodes.set(this, destination);
        return connect.call(this, destination, ...args);
      };
      return node;
    }
    async decodeAudioData(bytes) {
      const encoded = new Uint8Array(bytes).toBase64();
      const name = [...document.querySelectorAll('script[type="audio/mpeg"]')]
        .find((tag) => tag.textContent === encoded)?.id.slice(6);
      try {
        const buffer = await super.decodeAudioData(bytes);
        names.set(buffer, name);
        heard.decoded.push({ name, buffer });
        return buffer;
      } catch (error) { heard.bad++; throw error; }
    }
  };
  AudioParam.prototype.setTargetAtTime = function (value, ...args) {
    target.set(this, value);
    return gain.call(this, value, ...args);
  };
  AudioBufferSourceNode.prototype.start = function (when, offset, ...args) {
    if (names.has(this.buffer)) heard.started.push({
      name: names.get(this.buffer), buffer: this.buffer, start: this.loopStart, end: this.loopEnd, loop: this.loop,
      when, offset, gain: nodes.get(this)?.gain,
    });
    return source.call(this, when, offset, ...args);
  };
  heard.master = () => heard.contexts[0]?.gains[0]?.gain;
  heard.target = (param) => target.get(param);
}

// Render each whole decoded loop and the next few dozen samples at its native rate.
// Compare the one-sample join against nearby slopes, with a floor of 0.003 full scale.
export async function loopJoins() {
  const checked = [];
  for (const { name, buffer, start, end, offset, loop } of heard.started.filter((entry) => entry.loop)) {
    const rate = buffer.sampleRate, seam = Math.round((end - offset) * rate);
    const offline = new OfflineAudioContext(buffer.numberOfChannels, seam + 128, rate);
    const source = offline.createBufferSource();
    Object.assign(source, { buffer, loop, loopStart: start, loopEnd: end });
    source.connect(offline.destination);
    source.start(0, offset);
    const rendered = await offline.startRendering();
    for (let channel = 0; channel < rendered.numberOfChannels; channel++) {
      const y = rendered.getChannelData(channel), nearby = [];
      for (let i = seam - 96; i <= seam + 96; i++) {
        if (Math.abs(i - seam) > 2) nearby.push(Math.abs(y[i] - y[i - 1]));
      }
      nearby.sort((a, b) => a - b);
      const floor = Math.max(.003, 4 * nearby[Math.floor(nearby.length * .95)]);
      const jump = Math.max(...[-1, 0, 1].map((i) => Math.abs(y[seam + i] - y[seam + i - 1])));
      const energy = (slice) => Math.sqrt(slice.reduce((sum, v) => sum + v * v, 0) / slice.length);
      checked.push({ name, channel, rate, samples: seam, start, end, jump, floor,
        before: energy(y.subarray(seam - 96, seam)), after: energy(y.subarray(seam, seam + 96)) });
    }
  }
  return checked;
}
