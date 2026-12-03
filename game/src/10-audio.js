// 10-audio.js — procedural WebAudio sounds: no audio files, everything synthesised.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, muted = false;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 60;
        engineGain = ctx.createGain(); engineGain.gain.value = 0;
        const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
        engineOsc.connect(filt); filt.connect(engineGain); engineGain.connect(ctx.destination);
        engineOsc.start();
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function blip(freq, dur, type, vol, slideTo) {
    if (muted || !ensure()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    unlock() { ensure(); },
    setEngine(speedKmh, boosting) {
      if (!ensure() || !engineOsc) return;
      engineOsc.frequency.value = 55 + speedKmh * 0.9 + (boosting ? 40 : 0);
      engineGain.gain.value = muted ? 0 : 0.028 + Math.min(0.05, speedKmh * 0.0003);
    },
    countdown(final) { blip(final ? 880 : 440, 0.22, 'square', 0.14); },
    go() { blip(660, 0.5, 'square', 0.16, 1320); },
    fruit() { blip(920, 0.12, 'sine', 0.12, 1400); },
    item() { blip(520, 0.18, 'triangle', 0.14, 1040); },
    missile() { blip(220, 0.5, 'sawtooth', 0.14, 880); },
    hit() { blip(180, 0.4, 'sawtooth', 0.2, 60); },
    boost() { blip(300, 0.4, 'sawtooth', 0.12, 1200); },
    finish() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.15), i * 130)); },
    toggleMute() { muted = !muted; return muted; },
  };
}
