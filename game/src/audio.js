// Synthesised sound: engine hum, wind rush, ring chimes, stall horn.
// No audio files — everything is WebAudio oscillators and noise.

export function makeAudio() {
  let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;

  function start() {
    if (ctx) { ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();

    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuffer;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    wind.connect(windFilter).connect(windGain).connect(ctx.destination);
    wind.start();
  }

  function tone(freq, seconds, type = 'sine', gain = 0.16, delay = 0) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const at = ctx.currentTime + delay;
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    osc.connect(g).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + seconds + 0.05);
  }

  return {
    start,
    toggleMute() { muted = !muted; return muted; },
    update(plane, flying) {
      if (!ctx) return;
      const target = muted || !flying ? 0 : 0.028 + plane.throttle * 0.075;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engine.frequency.setTargetAtTime(52 + plane.throttle * 88, ctx.currentTime, 0.1);
      windGain.gain.setTargetAtTime(
        muted || !flying ? 0 : Math.min(0.09, plane.speed / 2600), ctx.currentTime, 0.2);
    },
    ring() { tone(880, 0.35); tone(1318, 0.5, 'sine', 0.14, 0.09); },
    miss() { tone(220, 0.3, 'triangle', 0.12); },
    stall() { tone(620, 0.16, 'square', 0.045); },
    touchdown() { tone(72, 0.4, 'sine', 0.3); tone(140, 0.22, 'triangle', 0.16, 0.03); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, 'triangle', 0.16, i * 0.13)); },
  };
}
