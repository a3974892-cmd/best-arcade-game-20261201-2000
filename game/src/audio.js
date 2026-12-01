// EMBER DASH — synthesized sound effects and music.
// Everything is generated with the Web Audio API at run time: no audio
// files, no network. The context is created on the first user gesture,
// because browsers block audio before one.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicNodes = null;
  let enabled = true;

  function ensure() {
    if (ctx) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function unlock() {
    if (ensure() && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!enabled || !ensure()) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  function noise(dur, vol, filterFreq) {
    if (!enabled || !ensure()) return;
    try {
      const now = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(now);
    } catch {
      // Ignore audio failures.
    }
  }

  return {
    unlock,
    setEnabled(value) {
      enabled = value;
    },
    // Higher combo, higher pitch: collecting fast literally sounds better.
    collect(combo) {
      const base = 520 + Math.min(combo, 8) * 60;
      tone(base, 0.12, 'sine', 0.25, base * 1.5);
      tone(base * 2, 0.08, 'triangle', 0.1);
    },
    dash() {
      noise(0.18, 0.3, 2400);
      tone(180, 0.14, 'sawtooth', 0.08, 720);
    },
    snuff() {
      tone(320, 0.16, 'square', 0.16, 90);
      noise(0.12, 0.2, 900);
    },
    hit() {
      tone(140, 0.35, 'sawtooth', 0.3, 55);
      noise(0.25, 0.35, 300);
    },
    wave() {
      [523, 659, 784].forEach((f, i) => {
        setTimeout(() => tone(f, 0.16, 'triangle', 0.2), i * 90);
      });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => {
        setTimeout(() => tone(f, 0.3, 'triangle', 0.22), i * 170);
      });
    },
    start() {
      tone(262, 0.1, 'triangle', 0.2);
      setTimeout(() => tone(392, 0.1, 'triangle', 0.2), 90);
      setTimeout(() => tone(523, 0.18, 'triangle', 0.22), 180);
    },
    startMusic() {
      if (!ensure() || musicNodes) return;
      try {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 55;
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.12;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 18;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        const gain = ctx.createGain();
        gain.gain.value = 0.05;
        osc.connect(gain);
        gain.connect(master);
        osc.start();
        lfo.start();
        musicNodes = { osc, lfo, gain };
      } catch {
        musicNodes = null;
      }
    },
    stopMusic() {
      if (!musicNodes) return;
      try {
        musicNodes.osc.stop();
        musicNodes.lfo.stop();
      } catch {
        // Already stopped.
      }
      musicNodes = null;
    },
  };
}
