// Pure functions describing a Meridian NX-750 mission at time t (seconds):
// position, attitude, gear, flaps, spoilers, reversers, engine spool and the
// freighter's pallets. Everything derives from t so the timeline can be
// scrubbed, paused and replayed and always looks the same.

import * as THREE from 'three';
import { FLIGHT_LENGTH } from '@/lib/meridian';

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bump = (a, b, c, d, x) => smooth(a, b, x) - smooth(c, d, x);

// Main bogie centre: the aircraft pivots here when it rotates on the ground.
export const MAIN_GEAR_Z = 6.1;
export const RUNWAY = { threshold: 400, end: -3600, width: 60 };

// ---------- departure: integrated once, then sampled ----------

let depTable = null;
function departureTable() {
  if (depTable) return depTable;
  const dt = 0.01;
  const n = Math.round(FLIGHT_LENGTH / dt) + 1;
  const z = new Float32Array(n);
  const y = new Float32Array(n);
  const v = new Float32Array(n);
  const g = new Float32Array(n);
  let vz = 330;
  let vy = 0;
  let vv = 0;
  for (let i = 0; i < n; i++) {
    const t = i * dt;
    const a = t < 14 ? 6.2 * smooth(1.8, 3.5, t) : 2.2;
    const gamma = 0.115 * smooth(13.9, 17, t);
    z[i] = vz;
    y[i] = vy;
    v[i] = vv;
    g[i] = gamma;
    vv = Math.min(vv + a * dt, 105);
    vz -= vv * Math.cos(gamma) * dt;
    vy += vv * Math.sin(gamma) * dt;
  }
  depTable = { dt, n, z, y, v, g };
  return depTable;
}

function sample(arr, tab, t) {
  const f = Math.min(Math.max(t, 0), FLIGHT_LENGTH) / tab.dt;
  const i = Math.min(Math.floor(f), tab.n - 2);
  const u = f - i;
  return arr[i] + (arr[i + 1] - arr[i]) * u;
}

function departure(t) {
  const tab = departureTable();
  const pitch = 0.15 * smooth(12.5, 14.6, t);
  return {
    x: 0,
    y: sample(tab.y, tab, t),
    z: sample(tab.z, tab, t),
    speed: sample(tab.v, tab, t),
    pitch,
    roll: 0,
    yaw: 0,
    gear: 1 - smooth(16, 20, t),
    flaps: 0.4 * (1 - smooth(21, 25, t)),
    spoilers: 0,
    reverse: 0,
    n1: 0.22 + 0.78 * smooth(1.5, 4, t) - 0.1 * smooth(24, 26, t),
  };
}

// ---------- arrival: analytic glide path, flare and rollout ----------

const TD = 13; // touchdown
const VAPP = 72; // approach speed, m/s
const DECEL = 4.6;
const SLOPE = Math.tan((3 * Math.PI) / 180);

function arrival(t) {
  let z;
  let y;
  let speed;
  const yFlare = VAPP * (TD - 11.4) * SLOPE;
  if (t < 11.4) {
    z = VAPP * (TD - t);
    y = z * SLOPE;
    speed = VAPP;
  } else if (t < TD) {
    z = VAPP * (TD - t);
    const u = (TD - t) / (TD - 11.4);
    y = yFlare * (-0.9 * u ** 3 + 1.8 * u ** 2 + 0.1 * u);
    speed = VAPP;
  } else {
    const tau = t - TD;
    const tStop = (VAPP - 10) / DECEL;
    if (tau < tStop) {
      z = -(VAPP * tau - 0.5 * DECEL * tau * tau);
      speed = VAPP - DECEL * tau;
    } else {
      z = -(VAPP * tStop - 0.5 * DECEL * tStop * tStop) - 10 * (tau - tStop);
      speed = 10;
    }
    y = 0;
  }
  const pitch = 0.045 + 0.055 * smooth(11.4, 12.9, t) - 0.1 * smooth(13.8, 15.4, t);
  return {
    x: 0,
    y,
    z,
    speed,
    pitch,
    roll: 0,
    yaw: 0,
    gear: smooth(0.6, 4, t),
    flaps: 0.6 + 0.4 * smooth(3, 6, t),
    spoilers: smooth(13.1, 13.6, t) * (1 - smooth(24, 26, t)),
    reverse: smooth(13.4, 14.4, t) * (1 - smooth(21, 22.5, t)),
    n1: 0.5 - 0.28 * smooth(11.4, 13, t) + 0.6 * bump(13.4, 14.4, 21, 22.5, t),
  };
}

// ---------- cruise: aircraft holds near the origin, the clouds scroll ----------

export const CRUISE_SCROLL = 150; // m/s of cloud scroll shown on screen

function cruise(t) {
  return {
    x: 0,
    y: 20 * smooth(7, 13, t) + 0.6 * Math.sin(t * 0.7),
    z: 0,
    speed: 295,
    pitch: 0.035 + 0.03 * bump(7, 8.4, 11.6, 13, t),
    roll: -0.3 * bump(16, 17.4, 18.4, 19.8, t) + 0.3 * bump(20, 21.2, 21.8, 23, t),
    yaw: -0.22 * (smooth(16.5, 19.6, t) - smooth(20.2, 23.2, t)),
    gear: 0,
    flaps: 0,
    spoilers: 0,
    reverse: 0,
    n1: 0.86 + 0.07 * bump(7, 8, 12, 13, t),
    fl: 410 + 20 * smooth(7, 13, t),
  };
}

// ---------- freighter turnaround ----------

export const DOOR_Z = 15.7;
export const SILL_Y = 6.45;
export const LOADER_X = -6.2;
export const ULD_COUNT = 5;
export const ULD_SIZE = [2.44, 2.4, 3.18]; // x (across door), height, z
const CYCLE = 4;
const LOAD_START = 4;
const PLATFORM_LOW = 1.4;

export function dollyX(k) {
  return -14 - 3.6 * k;
}

export function platformHeight(t) {
  let h = 0;
  for (let k = 0; k < ULD_COUNT; k++) {
    const u = t - (LOAD_START + k * CYCLE);
    h = Math.max(h, bump(1.4, 2.4, 3.0, 3.9, u));
  }
  return PLATFORM_LOW + (SILL_Y - PLATFORM_LOW) * h;
}

// Pallet k: on its dolly, across onto the K-loader, up to the sill, through
// the door and forward to its slot on the main deck.
export function uldPosition(k, t, out = new THREE.Vector3()) {
  const u = t - (LOAD_START + k * CYCLE);
  const slot = 9.5 - 3.3 * k;
  const x0 = dollyX(k);
  let x = x0;
  let y = 1.0;
  let z = DOOR_Z;
  if (u > 0) {
    x = x0 + (LOADER_X - x0) * smooth(0, 1.3, u);
    y = 1.0 + (PLATFORM_LOW - 1.0) * smooth(0, 0.4, u);
  }
  if (u > 1.4) y = platformHeight(t);
  if (u > 2.4) y = SILL_Y;
  if (u > 2.4) x = LOADER_X + (0 - LOADER_X) * smooth(2.4, 3.1, u);
  if (u > 3.1) z = DOOR_Z + (slot - DOOR_Z) * smooth(3.1, 3.9, u);
  return out.set(x, y, z);
}

export function loadedCount(t) {
  let n = 0;
  for (let k = 0; k < ULD_COUNT; k++) if (t - (LOAD_START + k * CYCLE) > 3.1) n++;
  return n;
}

function freight(t) {
  return {
    x: 0,
    y: 0,
    z: 0,
    speed: 0,
    pitch: 0,
    roll: 0,
    yaw: 0,
    gear: 1,
    flaps: 0,
    spoilers: 0,
    reverse: 0,
    n1: 0.3 * smooth(27, 30, t),
    door: smooth(1, 3.5, t) * (1 - smooth(24, 26.5, t)),
  };
}

// ---------- shared ----------

const BUILD = { departure, arrival, cruise, freight };

export function flightState(sc, t) {
  const tt = Math.min(Math.max(t, 0), FLIGHT_LENGTH);
  const s = BUILD[sc.id](tt);
  // Rotate about the main gear while the wheels are on the ground.
  const onGround = sc.id === 'cruise' ? 0 : 1 - smooth(0, 4, s.y);
  s.pos = new THREE.Vector3(s.x, s.y + MAIN_GEAR_Z * Math.sin(s.pitch) * onGround, s.z);
  s.t = tt;
  return s;
}

export function phaseIndex(sc, t) {
  let i = 0;
  sc.phases.forEach((p, k) => {
    if (t >= p.t) i = k;
  });
  return i;
}

const fmt = (n) => Math.round(n).toLocaleString('en-IN');

export function hudStats(sc, s) {
  if (sc.id === 'cruise')
    return [`FL ${Math.round(s.fl)}`, 'MACH 0.86', 'GS 1,060 km/h', `N1 ${Math.round(s.n1 * 100)}%`];
  if (sc.id === 'freight') {
    const n = loadedCount(s.t);
    return [`PALLETS ${n}/${ULD_COUNT}`, s.door > 0.02 ? 'CARGO DOOR OPEN' : 'CARGO DOOR SHUT', `N1 ${Math.round(s.n1 * 100)}%`];
  }
  return [`ALT ${fmt(s.y * 3.281)} ft`, `SPD ${fmt(s.speed * 3.6)} km/h`, `N1 ${Math.round(s.n1 * 100)}%`];
}
