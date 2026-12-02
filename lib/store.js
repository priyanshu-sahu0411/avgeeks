'use client';

import { create } from 'zustand';

const QUALITY_KEY = 'avgeeks.quality';

function readQuality() {
  try {
    return window.localStorage.getItem(QUALITY_KEY);
  } catch {
    return null;
  }
}

// Rough GPU tier guess used until the user picks a level themselves.
export function detectQuality() {
  if (typeof window === 'undefined') return 'high';
  const saved = readQuality();
  if (saved) return saved;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  if (cores <= 4 || mem <= 3) return 'low';
  if (small || cores <= 6) return 'medium';
  if (cores >= 12 && mem >= 8) return 'ultra';
  return 'high';
}

export const QUALITY = {
  low: { dpr: [0.75, 1], shadows: false, clouds: 4, trails: false },
  medium: { dpr: [1, 1.25], shadows: false, clouds: 8, trails: true },
  high: { dpr: [1, 1.75], shadows: true, clouds: 14, trails: true },
  ultra: { dpr: [1, 2], shadows: true, clouds: 22, trails: true },
};

export const useApp = create((set) => ({
  quality: 'high',
  sound: false,
  homeLoaderDone: false,
  seenLoaders: {},
  // Mission environment: time of day and weather ('auto' keeps each scene's own look).
  envTime: 'auto',
  envWeather: 'clear',
  setEnv: (patch) => set(patch),
  setQuality: (quality) => {
    try {
      window.localStorage.setItem(QUALITY_KEY, quality);
    } catch {}
    set({ quality });
  },
  toggleSound: () => set((s) => ({ sound: !s.sound })),
  finishHomeLoader: () => set({ homeLoaderDone: true }),
  markLoaderSeen: (slug) => set((s) => ({ seenLoaders: { ...s.seenLoaders, [slug]: true } })),
}));
