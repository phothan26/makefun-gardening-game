// Tiny WebAudio synth for THISTLEDOWN: every sound is a few oscillators and
// noise bursts written here, no audio files, no network.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let humNodes = null;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass || 1200;
    const g = c.createGain();
    g.gain.value = vol || 0.08;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; if (muted) this.stopHum(); return muted; },
    unlock() { ac(); },
    click() { tone(660, 0.06, 'triangle', 0.08); },
    pluck() { tone(520, 0.18, 'sine', 0.14, 780); tone(1040, 0.12, 'sine', 0.05); },
    chime() { tone(880, 0.35, 'sine', 0.1); setTimeout(() => tone(1318, 0.4, 'sine', 0.08), 90); },
    sprinkle() { noiseBurst(0.35, 0.05, 2400); },
    dig() { noiseBurst(0.12, 0.1, 500); tone(180, 0.1, 'triangle', 0.07, 120); },
    coin() { tone(988, 0.1, 'square', 0.05); setTimeout(() => tone(1319, 0.22, 'square', 0.05), 80); },
    error() { tone(220, 0.16, 'sawtooth', 0.05, 160); },
    pop() { tone(300, 0.08, 'sine', 0.1, 520); },
    shoo() { tone(700, 0.1, 'triangle', 0.07, 980); },
    sleep() { tone(392, 0.5, 'sine', 0.09); setTimeout(() => tone(330, 0.6, 'sine', 0.08), 200); },
    startHum() {
      if (muted || humNodes) return;
      const c = ac();
      if (!c) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = 190;
      g.gain.value = 0.012;
      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = 7;
      lg.gain.value = 0.006;
      lfo.connect(lg).connect(g.gain);
      o.connect(g).connect(c.destination);
      o.start(); lfo.start();
      humNodes = { o, lfo, g };
    },
    stopHum() {
      if (!humNodes) return;
      try { humNodes.o.stop(); humNodes.lfo.stop(); } catch (e) { /* already stopped */ }
      humNodes = null;
    },
  };
}
