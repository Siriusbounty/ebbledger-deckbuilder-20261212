// Tiny synthesized harbour sounds — no audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  play: () => tone(520, 0.14, 'triangle', 0.07, 780),
  resonate: () => { tone(660, 0.2, 'sine', 0.09); setTimeout(() => tone(990, 0.28, 'sine', 0.09), 70); },
  hit: () => tone(160, 0.18, 'sawtooth', 0.06, 70),
  hurt: () => tone(110, 0.25, 'sawtooth', 0.08, 55),
  ward: () => tone(340, 0.2, 'sine', 0.07, 460),
  bell: () => { tone(1180, 0.7, 'sine', 0.06); tone(1770, 0.5, 'sine', 0.03); },
  coin: () => { tone(1320, 0.1, 'square', 0.04); setTimeout(() => tone(1760, 0.16, 'square', 0.04), 80); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.08), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.08), i * 180)),
};
