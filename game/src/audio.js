// Procedural WebAudio: every sound is synthesized, no audio files.
// The context starts on the first user gesture, per browser policy.

let ctx = null;
let master = null;
let noiseBuffer = null;

export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
  const len = ctx.sampleRate;
  noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
}

function tone({ type = 'sine', from = 440, to = null, dur = 0.15, gain = 0.5, delay = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.15, gain = 0.4, freq = 1200, q = 1, delay = 0, type = 'bandpass' }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

export const sfx = {
  select() { tone({ from: 660, dur: 0.06, gain: 0.25 }); },
  playCard() { noise({ dur: 0.18, gain: 0.5, freq: 1800, q: 0.8 }); },
  hit() {
    tone({ type: 'sine', from: 160, to: 55, dur: 0.16, gain: 0.9 });
    noise({ dur: 0.1, gain: 0.35, freq: 500, type: 'lowpass' });
  },
  bigHit() {
    tone({ type: 'sine', from: 220, to: 40, dur: 0.3, gain: 1 });
    noise({ dur: 0.22, gain: 0.5, freq: 700, type: 'lowpass' });
  },
  block() {
    tone({ type: 'square', from: 320, to: 240, dur: 0.09, gain: 0.22 });
    noise({ dur: 0.07, gain: 0.3, freq: 2600, q: 2 });
  },
  poison() { tone({ type: 'sawtooth', from: 300, to: 140, dur: 0.2, gain: 0.18 }); },
  coin() {
    tone({ from: 1320, dur: 0.07, gain: 0.3 });
    tone({ from: 1760, dur: 0.12, gain: 0.3, delay: 0.06 });
  },
  heal() {
    tone({ from: 523, dur: 0.14, gain: 0.3 });
    tone({ from: 784, dur: 0.2, gain: 0.3, delay: 0.09 });
  },
  death() { tone({ type: 'triangle', from: 300, to: 60, dur: 0.4, gain: 0.5 }); },
  bell() {
    tone({ from: 196, dur: 1.1, gain: 0.5 });
    tone({ from: 294, dur: 0.8, gain: 0.25 });
    tone({ from: 587, dur: 0.5, gain: 0.12 });
  },
  victory() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ from: f, dur: 0.22, gain: 0.32, delay: i * 0.11 }));
  },
  defeat() {
    [392, 330, 262, 196].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.3, gain: 0.35, delay: i * 0.16 }));
  },
  turn() { tone({ from: 440, to: 554, dur: 0.09, gain: 0.2 }); },
};
