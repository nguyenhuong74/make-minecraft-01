// Every sound in Fliprock Isles is made on the spot by the Web Audio API, so the game ships no
// audio files and asks the network for nothing: a mine is a filtered noise chip, a flip is a
// swept whoosh with a rising ghost tone, a shard is a small triangle arpeggio. The context only
// starts on the first key or click, as browsers require.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    // A shard chime over a flip whoosh over a win fanfare is three oscillators and a noise burst at
    // once; a soft limiter keeps that stack from clipping instead of asking each cue to be quieter.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -18;
    limiter.knee.value = 12;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;
    master.connect(limiter).connect(ctx.destination);
    return ctx;
  }

  function now() {
    return ctx ? ctx.currentTime : 0;
  }

  /** One shaped tone: start frequency, glide end, length, and how it dies away. */
  function tone({ freq = 440, to = freq, dur = 0.15, type = 'sine', gain = 0.3, delay = 0, attack = 0.005 }) {
    if (!ensure() || muted) return;
    const t = now() + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.linearRampToValueAtTime(gain, t + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** A burst of filtered noise, for chips and whooshes. */
  function noise({ dur = 0.12, gain = 0.2, from = 1800, to = 700, q = 1.2, delay = 0, type = 'bandpass' }) {
    if (!ensure() || muted) return;
    const t = now() + delay;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, to), t + dur);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(amp).connect(master);
    src.start(t);
  }

  const api = {
    resume() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      // The bus is silenced too, so a sound already ringing stops instead of finishing.
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.01);
      return muted;
    },
    mine() {
      noise({ dur: 0.1, gain: 0.22, from: 2400, to: 900, q: 0.9 });
      tone({ freq: 180, to: 90, dur: 0.09, type: 'square', gain: 0.08 });
    },
    place() {
      tone({ freq: 150, to: 62, dur: 0.12, type: 'sine', gain: 0.26 });
      noise({ dur: 0.06, gain: 0.1, from: 700, to: 260 });
    },
    flip() {
      noise({ dur: 0.42, gain: 0.16, from: 320, to: 2400, q: 1.6 });
      tone({ freq: 220, to: 660, dur: 0.36, type: 'triangle', gain: 0.12 });
      tone({ freq: 110, to: 330, dur: 0.42, type: 'sine', gain: 0.09, delay: 0.03 });
    },
    shard() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ freq: f, dur: 0.32, type: 'triangle', gain: 0.16, delay: i * 0.075 }));
      tone({ freq: 1568, dur: 0.5, type: 'sine', gain: 0.07, delay: 0.22 });
    },
    jump() {
      tone({ freq: 340, to: 520, dur: 0.1, type: 'triangle', gain: 0.08 });
    },
    land() {
      tone({ freq: 120, to: 55, dur: 0.09, type: 'sine', gain: 0.12 });
    },
    hurt() {
      tone({ freq: 300, to: 70, dur: 0.5, type: 'sawtooth', gain: 0.13 });
      noise({ dur: 0.3, gain: 0.1, from: 900, to: 180 });
    },
    win() {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ freq: f, dur: 0.5, type: 'triangle', gain: 0.15, delay: i * 0.12 }));
      tone({ freq: 130.81, dur: 1.1, type: 'sine', gain: 0.1 });
    },
    lose() {
      [330, 277.18, 220, 164.81].forEach((f, i) => tone({ freq: f, dur: 0.45, type: 'triangle', gain: 0.13, delay: i * 0.13 }));
    },
  };

  return api;
}
