// Tiny WebAudio synth: every sound is an oscillator envelope, no audio files.
// The context is created lazily on the first user gesture so the page never
// autoplays; M toggles the mute flag the HUD reads.

let ctx = null;
let muted = false;
let unlocked = false; // no context, no sound, until the first real gesture

export function unlockAudio() {
  unlocked = true;
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, { type = 'sine', dur = 0.18, gain = 0.16, delay = 0, slideTo = null } = {}) {
  if (muted || !unlocked) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A find rings a little bell that climbs with the combo streak.
export function playFindChime(combo) {
  const base = 660 * Math.pow(2, Math.min(combo, 8) / 12);
  tone(base, { type: 'triangle', dur: 0.35, gain: 0.2 });
  tone(base * 1.5, { type: 'sine', dur: 0.4, gain: 0.12, delay: 0.05 });
  tone(base * 2, { type: 'sine', dur: 0.5, gain: 0.08, delay: 0.1 });
}

export function playMistakeThud() {
  tone(150, { type: 'sawtooth', dur: 0.22, gain: 0.1, slideTo: 82 });
  tone(75, { type: 'sine', dur: 0.3, gain: 0.16 });
}

export function playHintShimmer() {
  tone(1180, { type: 'sine', dur: 0.5, gain: 0.07 });
  tone(1560, { type: 'sine', dur: 0.6, gain: 0.05, delay: 0.12 });
}

export function playTick() {
  tone(980, { type: 'square', dur: 0.05, gain: 0.035 });
}

export function playWinFanfare() {
  [523, 659, 784, 1046].forEach((f, i) =>
    tone(f, { type: 'triangle', dur: 0.45, gain: 0.16, delay: i * 0.13 }));
  tone(1318, { type: 'sine', dur: 0.8, gain: 0.1, delay: 0.55 });
}

export function playTimeUp() {
  [392, 330, 262].forEach((f, i) =>
    tone(f, { type: 'triangle', dur: 0.4, gain: 0.14, delay: i * 0.2 }));
}

export function playUiClick() {
  tone(520, { type: 'triangle', dur: 0.08, gain: 0.08 });
}
