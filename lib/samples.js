'use client';

// Recorded sound samples layered over the synthesised engine sounds.
// A slot is only fetched when `ready` is true, so a missing file never
// costs a request; with no samples the Web Audio synth plays on its own.
// Licences and authors are listed in lib/credits.js (SOUND_CREDITS).

export const SAMPLES = {
  // Low engine rumble bed under the synthesised jet roar and whine.
  'jet-loop': { url: '/sounds/jet-loop.mp3', ready: false },
  // One-shot pass with Doppler, played on fly-bys.
  'jet-flyby': { url: '/sounds/jet-flyby.mp3', ready: false },
  // Rotor and turbine loop for the helicopters.
  'heli-loop': { url: '/sounds/heli-loop.mp3', ready: false },
};

const cache = new Map();

export function loadSample(ac, id) {
  const s = SAMPLES[id];
  if (!ac || !s?.ready) return Promise.resolve(null);
  if (!cache.has(id)) {
    cache.set(
      id,
      fetch(s.url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((b) => (b ? ac.decodeAudioData(b) : null))
        .catch(() => null),
    );
  }
  return cache.get(id);
}

// Start a looping sample into `dest`. Resolves to a handle, or null when
// the slot is empty or `isLive()` turned false while it was loading.
export async function startLoop(ac, dest, id, { gain = 0.5, rate = 1, fadeIn = 1.2, isLive = () => true } = {}) {
  const buf = await loadSample(ac, id);
  if (!buf || !isLive()) return null;
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.playbackRate.value = rate;
  const g = ac.createGain();
  g.gain.value = 0;
  src.connect(g).connect(dest);
  // start at a random point so repeated visits don't sound identical
  src.start(0, Math.random() * buf.duration);
  g.gain.linearRampToValueAtTime(gain, ac.currentTime + fadeIn);
  return { src, gain: g };
}

export function stopLoop(ac, handle, fade = 0.8) {
  if (!ac || !handle) return;
  const t = ac.currentTime;
  handle.gain.gain.cancelScheduledValues(t);
  handle.gain.gain.setValueAtTime(handle.gain.gain.value, t);
  handle.gain.gain.linearRampToValueAtTime(0, t + fade);
  setTimeout(() => {
    try {
      handle.src.stop();
    } catch {}
  }, fade * 1000 + 60);
}

// Fire-and-forget one-shot. Resolves true if a sample played.
export async function playOnce(ac, dest, id, { gain = 0.8, rate = 1 } = {}) {
  const buf = await loadSample(ac, id);
  if (!buf) return false;
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(g).connect(dest);
  src.start();
  return true;
}

export function hasSample(id) {
  return Boolean(SAMPLES[id]?.ready);
}
