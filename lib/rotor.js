'use client';

import { getAudio } from '@/lib/audio';
import { startLoop, stopLoop, hasSample } from '@/lib/samples';

// Helicopter sounds with the Web Audio API: blade slap is noise whose
// volume is chopped at the blade-pass rate (5 blades × ~5 rev/s), with a
// turbine whine on top. Weapon effects are short shaped noise bursts.

let rotor = null;

function noise(ac, seconds = 2, brown = true) {
  const len = ac.sampleRate * seconds;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else d[i] = w;
  }
  return buf;
}

// `rate` is the blade-pass frequency in Hz (blades × rotor revs per second).
export function startRotor({ level = 1, rate = 22 } = {}) {
  const a = getAudio();
  if (!a || rotor) return;
  const { ctx: ac, master } = a;

  const src = ac.createBufferSource();
  src.buffer = noise(ac);
  src.loop = true;
  const band = ac.createBiquadFilter();
  band.type = 'lowpass';
  band.frequency.value = 650;

  // Amplitude chopper at blade-pass frequency.
  const chop = ac.createGain();
  chop.gain.value = 0.5;
  const lfo = ac.createOscillator();
  lfo.type = 'sawtooth';
  lfo.frequency.value = rate * level;
  const lfoDepth = ac.createGain();
  lfoDepth.gain.value = 0.45;
  lfo.connect(lfoDepth).connect(chop.gain);

  const out = ac.createGain();
  out.gain.value = 0;

  const whine = ac.createOscillator();
  whine.type = 'triangle';
  whine.frequency.value = 2400;
  const whineGain = ac.createGain();
  whineGain.gain.value = 0;

  src.connect(band).connect(chop).connect(out).connect(master);
  whine.connect(whineGain).connect(master);

  // with a recorded rotor loop the synthesised slap drops to a thin layer
  const bed = hasSample('heli-loop') ? 0.35 : 1;
  const t = ac.currentTime;
  out.gain.linearRampToValueAtTime(0.75 * level * bed, t + 1.5);
  whineGain.gain.linearRampToValueAtTime(0.012 * level, t + 1.5);
  src.start();
  lfo.start();
  whine.start();
  const me = { src, lfo, whine, out, whineGain, rate, bed, sample: null };
  rotor = me;
  startLoop(ac, master, 'heli-loop', { gain: 0.7 * level, rate: 0.9 + 0.1 * level, isLive: () => rotor === me }).then((h) => {
    me.sample = h;
  });
}

export function setRotor(level) {
  const a = getAudio();
  if (!a || !rotor) return;
  const t = a.ctx.currentTime;
  rotor.out.gain.setTargetAtTime(0.75 * level * rotor.bed, t, 0.4);
  if (rotor.sample) {
    rotor.sample.gain.gain.setTargetAtTime(0.7 * level, t, 0.4);
    rotor.sample.src.playbackRate.setTargetAtTime(0.8 + 0.2 * level, t, 0.6);
  }
  rotor.lfo.frequency.setTargetAtTime(rotor.rate * (0.6 + 0.45 * level), t, 0.6);
  rotor.whineGain.gain.setTargetAtTime(0.012 * level, t, 0.4);
}

export function stopRotor(fade = 0.8) {
  const a = getAudio();
  if (!a || !rotor) return;
  const r = rotor;
  rotor = null;
  const t = a.ctx.currentTime;
  r.out.gain.cancelScheduledValues(t);
  r.out.gain.setValueAtTime(r.out.gain.value, t);
  r.out.gain.linearRampToValueAtTime(0, t + fade);
  r.whineGain.gain.linearRampToValueAtTime(0, t + fade);
  stopLoop(a.ctx, r.sample, fade);
  setTimeout(() => {
    try {
      r.src.stop();
      r.lfo.stop();
      r.whine.stop();
    } catch {}
  }, fade * 1000 + 60);
}

function burst({ dur, from, to, type = 'bandpass', gain = 0.6, brown = false, delay = 0 }) {
  const a = getAudio();
  if (!a) return;
  const { ctx: ac, master } = a;
  const src = ac.createBufferSource();
  src.buffer = noise(ac, dur + 0.1, brown);
  const f = ac.createBiquadFilter();
  f.type = type;
  const g = ac.createGain();
  const t = ac.currentTime + delay;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.04, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.05);
}

// Missile motor ignition and roar fading into the distance.
export function launchSound() {
  burst({ dur: 1.6, from: 3000, to: 500, gain: 0.7 });
  burst({ dur: 0.25, from: 900, to: 200, type: 'lowpass', gain: 0.8, brown: true });
}

// Distant detonation: low thump with a rumbling tail.
export function impactSound(distance = 1) {
  const g = Math.max(0.25, 1 / distance);
  burst({ dur: 2.2, from: 500, to: 60, type: 'lowpass', gain: 0.9 * g, brown: true, delay: 0.15 });
}

export function cannonSound(rounds = 12, rate = 0.06) {
  for (let i = 0; i < rounds; i++) {
    burst({ dur: 0.07, from: 1800, to: 300, type: 'bandpass', gain: 0.5, delay: i * rate });
  }
}
