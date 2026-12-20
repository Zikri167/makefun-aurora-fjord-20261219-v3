// All sound is synthesised with WebAudio: a radial-engine hum whose pitch
// follows the throttle, wind noise with speed, and little chimes/thuds.
export function makeAudio() {
  let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 62;
      const sub = ctx.createOscillator(); sub.type = 'square'; sub.frequency.value = 31;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engine.connect(lp); sub.connect(lp); lp.connect(engineGain); engineGain.connect(ctx.destination);
      engine.start(); sub.start(); engine._sub = sub;
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900;
      windGain = ctx.createGain(); windGain.gain.value = 0;
      noise.connect(bp); bp.connect(windGain); windGain.connect(ctx.destination);
      noise.start();
    } catch { ctx = null; }
  }
  function blip(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    ensure,
    toggleMute() { muted = !muted; return muted; },
    update(g) {
      if (!ctx) return;
      const on = g.mode === 'flying' && !muted;
      engine.frequency.value = 48 + g.throttle * 74 + g.speed * 0.22;
      engine._sub.frequency.value = engine.frequency.value / 2;
      engineGain.gain.value = on ? 0.028 + g.throttle * 0.05 : 0;
      windGain.gain.value = on ? Math.min(0.09, g.speed * 0.0009) : 0;
    },
    ring() { blip(880, 0.28, 'sine', 0.18); setTimeout(() => blip(1318, 0.34, 'sine', 0.15), 70); },
    drop() { blip(320, 0.5, 'triangle', 0.14, -210); },
    splash() { blip(190, 0.4, 'triangle', 0.2, -120); },
    thud() { blip(74, 0.32, 'sine', 0.3, -34); },
    warn() { blip(1180, 0.14, 'square', 0.05); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.5, 'triangle', 0.17), i * 130)); },
  };
}
