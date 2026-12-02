'use client';

// Jet engine sound built with the Web Audio API: filtered noise for the
// roar, a high whine for the turbine and a slow swell for the fly-past.
// Recorded samples get layered on top in a later phase.

let ctx = null;
let master = null;
let active = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// Shared context and master gain for other sound modules.
export function getAudio() {
  const ac = getCtx();
  return ac ? { ctx: ac, master } : null;
}

function noiseBuffer(ac, seconds = 2) {
  const len = ac.sampleRate * seconds;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    // brown-ish noise: deeper than white noise, closer to engine roar
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buf;
}

export function startJet({ intensity = 1 } = {}) {
  const ac = getCtx();
  if (!ac || active) return;

  const noise = ac.createBufferSource();
  noise.buffer = noiseBuffer(ac);
  noise.loop = true;

  const low = ac.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 420;

  const roarGain = ac.createGain();
  roarGain.gain.value = 0;

  const whine = ac.createOscillator();
  whine.type = 'sawtooth';
  whine.frequency.value = 1850;
  const whineFilter = ac.createBiquadFilter();
  whineFilter.type = 'bandpass';
  whineFilter.frequency.value = 1900;
  whineFilter.Q.value = 12;
  const whineGain = ac.createGain();
  whineGain.gain.value = 0;

  noise.connect(low).connect(roarGain).connect(master);
  whine.connect(whineFilter).connect(whineGain).connect(master);

  const t = ac.currentTime;
  roarGain.gain.linearRampToValueAtTime(0.5 * intensity, t + 1.2);
  whineGain.gain.linearRampToValueAtTime(0.025 * intensity, t + 1.2);

  noise.start();
  whine.start();
  active = { noise, whine, roarGain, whineGain, low };
}

// Swell the roar for a fly-past (Doppler-like pitch drop on the whine).
export function flyBy(duration = 2.5) {
  const ac = getCtx();
  if (!ac || !active) return;
  const t = ac.currentTime;
  const { roarGain, whine, low } = active;
  roarGain.gain.cancelScheduledValues(t);
  roarGain.gain.setValueAtTime(roarGain.gain.value, t);
  roarGain.gain.linearRampToValueAtTime(1.0, t + duration * 0.5);
  roarGain.gain.linearRampToValueAtTime(0.35, t + duration);
  low.frequency.setValueAtTime(420, t);
  low.frequency.linearRampToValueAtTime(900, t + duration * 0.5);
  low.frequency.linearRampToValueAtTime(320, t + duration);
  whine.frequency.setValueAtTime(2100, t);
  whine.frequency.linearRampToValueAtTime(1500, t + duration);
}

export function stopJet(fade = 0.8) {
  if (!ctx || !active) return;
  const t = ctx.currentTime;
  const a = active;
  active = null;
  a.roarGain.gain.cancelScheduledValues(t);
  a.roarGain.gain.setValueAtTime(a.roarGain.gain.value, t);
  a.roarGain.gain.linearRampToValueAtTime(0, t + fade);
  a.whineGain.gain.linearRampToValueAtTime(0, t + fade);
  setTimeout(() => {
    try {
      a.noise.stop();
      a.whine.stop();
    } catch {}
  }, fade * 1000 + 50);
}

// Engine spool for the airliner: level 0 (idle) to 1 (take-off thrust).
export function setJet(level = 0.5) {
  if (!ctx || !active) return;
  const t = ctx.currentTime;
  const l = Math.min(Math.max(level, 0), 1.2);
  active.roarGain.gain.setTargetAtTime(0.12 + 0.55 * l, t, 0.25);
  active.low.frequency.setTargetAtTime(260 + 520 * l, t, 0.25);
  active.whine.frequency.setTargetAtTime(900 + 1300 * l, t, 0.35);
  active.whineGain.gain.setTargetAtTime(0.008 + 0.028 * l, t, 0.25);
}
