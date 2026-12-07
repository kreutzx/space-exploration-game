// Tiny WebAudio synth: every sound is generated, no audio files, no network. The context is
// created lazily on the first user gesture (browsers refuse sound before one), and every
// failure is swallowed — the game must never break because a browser muted it.
let ctx = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}

export function toggleMute() { muted = !muted; return muted; }

function tone(freqA, freqB, seconds, type = 'sine', gainPeak = 0.12, delay = 0) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + seconds + 0.05);
  } catch { /* sound is decoration; silence is always acceptable */ }
}

function noiseBurst(seconds, gainPeak = 0.1, delay = 0) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const gain = ctx.createGain(); gain.gain.value = gainPeak;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(t0);
  } catch { /* see tone() */ }
}

export const SFX = {
  scan() { tone(420, 1180, 0.28, 'sine', 0.1); tone(840, 1680, 0.2, 'triangle', 0.05, 0.05); },
  land() { noiseBurst(0.35, 0.12); tone(160, 55, 0.4, 'sine', 0.14); },
  sample() { tone(660, 660, 0.09, 'triangle', 0.1); tone(990, 990, 0.12, 'triangle', 0.1, 0.08); },
  hit() { noiseBurst(0.2, 0.16); tone(220, 60, 0.25, 'sawtooth', 0.08); },
  upgrade() { tone(520, 780, 0.12, 'square', 0.06); tone(780, 1040, 0.14, 'square', 0.06, 0.1); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.1, i * 0.11)); },
  lose() { tone(320, 70, 0.9, 'sawtooth', 0.09); },
  click() { tone(880, 660, 0.06, 'sine', 0.06); },
};
