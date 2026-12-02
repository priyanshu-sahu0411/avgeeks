// Pure functions describing a helicopter lift mission at time t (seconds):
// flight path, ramp/doors, unloading vehicles and troops, and sling loads.
// Everything derives from t so the timeline can be scrubbed and replayed.

import * as THREE from 'three';
import { terrainHeight } from '@/lib/mission';
import { LIFT_LENGTH } from '@/lib/helicopters';

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const TOUCHDOWN = 12.2;
export const LIFTOFF = 19.6;
export const SET_DOWN = 13.6;
export const RELEASE = 14.6;

export const HELI_INFO = {
  garud: { hook: [0, 0.75, -1.0], chase: [0, 12, 50], orbit: 40, camH: 12, rate: 13 },
  vayu: { hook: [0, 0.6, 0.3], chase: [0, 6, 24], orbit: 22, camH: 6, rate: 24 },
};

// Load height: the cable runs from the hook to the top of the load.
const LOAD_H = { artillery: 1.8, net: 1.5 };

const padCache = new Map();
export function padOf(sc) {
  if (!padCache.has(sc.id)) {
    padCache.set(sc.id, { x: sc.pad.x, z: sc.pad.z, r: 24, h: terrainHeight(sc.pad.x, sc.pad.z, sc.terrain) });
  }
  return padCache.get(sc.id);
}

export function ground(sc, x, z) {
  return terrainHeight(x, z, sc.terrain, padOf(sc));
}

function catmull(p0, p1, p2, p3, u) {
  const u2 = u * u;
  const u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}

const keyCache = new Map();
function keysOf(sc) {
  if (keyCache.has(sc.id)) return keyCache.get(sc.id);
  const p = padOf(sc);
  const crest = terrainHeight(0, -90, sc.terrain);
  const sling = sc.mode === 'sling';
  const extra = sling ? sc.cable + LOAD_H[sc.load] + 2 : 0;
  const gy = (x, z, c) => terrainHeight(x, z, sc.terrain) + c + extra;
  const hookY = HELI_INFO[sc.heli].hook[1];
  // Helicopter height that puts the load's base exactly on the pad.
  const setY = sling ? p.h + sc.cable + LOAD_H[sc.load] - hookY : 0;
  const k = [
    { t: 0, x: 25, z: 260, y: gy(25, 260, 16) },
    { t: 3, x: -10, z: 130, y: gy(-10, 130, 16) },
    { t: 6, x: 0, z: 0, y: gy(0, 0, 18) },
    { t: 7.6, x: 0, z: -82, y: crest + 20 + extra },
    { t: 9.4, x: p.x * 0.5, z: -170, y: p.h + 26 + extra },
    { t: 11, x: p.x, z: p.z + 7, y: p.h + (sling ? setY - p.h + 5 : 7) },
  ];
  if (sling) {
    k.push(
      { t: 12.2, x: p.x, z: p.z, y: setY + 2.2 },
      { t: SET_DOWN, x: p.x, z: p.z, y: setY },
      { t: RELEASE, x: p.x, z: p.z, y: setY },
      { t: 16.2, x: p.x, z: p.z + 2, y: setY + 8 },
    );
  } else {
    k.push({ t: TOUCHDOWN, x: p.x, z: p.z, y: p.h }, { t: LIFTOFF, x: p.x, z: p.z, y: p.h }, { t: 21, x: p.x, z: p.z, y: p.h + 10 });
  }
  const d = sling ? 0 : 1.6;
  k.push(
    { t: 21.5 + d, x: p.x + 30, z: p.z + 40, y: p.h + 32 + extra },
    { t: 24 + d, x: 20, z: -60, y: crest + 30 + extra },
    { t: 26.4 + d, x: 0, z: 40, y: terrainHeight(0, 40, sc.terrain) + 28 + extra },
  );
  if (sling) k.push({ t: LIFT_LENGTH, x: -8, z: 110, y: terrainHeight(-8, 110, sc.terrain) + 30 + extra });
  keyCache.set(sc.id, k);
  return k;
}

const YAW = [
  [0, 0.24],
  [3, 0.06],
  [6, 0],
  [18.6, 0],
  [21.2, -2.5],
  [23.6, -3.05],
  [26, -3.14],
];
const YAW_LAND = YAW.map(([t, y], i) => [i > 3 ? t + 1.6 : t, y]);

function yawAt(t, sc) {
  const Y = sc && sc.mode === 'land' ? YAW_LAND : YAW;
  return yawFrom(Y, t);
}

function yawFrom(YAW, t) {
  if (t <= 0) return YAW[0][1];
  for (let i = 0; i < YAW.length - 1; i++) {
    const [ta, a] = YAW[i];
    const [tb, b] = YAW[i + 1];
    if (t <= tb) return a + (b - a) * smooth(ta, tb, t);
  }
  return YAW[YAW.length - 1][1];
}

// Fixed while landed (land) or while placing the load (sling).
function heldUntil(sc) {
  return sc.mode === 'sling' ? null : [TOUCHDOWN, LIFTOFF];
}

export function heliPosition(sc, t, out = new THREE.Vector3()) {
  const K = keysOf(sc);
  const tt = Math.min(Math.max(t, 0), LIFT_LENGTH);
  const hold = heldUntil(sc);
  const p = padOf(sc);
  if (hold && tt >= hold[0] && tt <= hold[1]) return out.set(p.x, p.h, p.z);
  let i = 0;
  while (i < K.length - 2 && tt > K[i + 1].t) i++;
  const k0 = K[Math.max(0, i - 1)];
  const k1 = K[i];
  const k2 = K[i + 1];
  const k3 = K[Math.min(K.length - 1, i + 2)];
  const u = (tt - k1.t) / (k2.t - k1.t);
  let x = catmull(k0.x, k1.x, k2.x, k3.x, u);
  let z = catmull(k0.z, k1.z, k2.z, k3.z, u);
  let y = catmull(k0.y, k1.y, k2.y, k3.y, u);
  // Settle the last metres of the approach straight down onto the pad.
  if (hold && tt > hold[0] - 1.2 && tt < hold[0]) {
    const w = smooth(hold[0] - 1.2, hold[0], tt);
    x += (p.x - x) * w;
    z += (p.z - z) * w;
  }
  const floor = ground(sc, x, z) + (hold ? 0 : 3);
  y = Math.max(y, floor);
  return out.set(x, y, z);
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

export function heliPose(sc, t) {
  const pos = heliPosition(sc, t);
  heliPosition(sc, t - 0.25, _a);
  heliPosition(sc, t + 0.25, _b);
  const v = _b.sub(_a).multiplyScalar(2);
  const yaw = yawAt(t, sc);
  const fwd = -(v.x * Math.sin(yaw) + v.z * Math.cos(yaw));
  const speed = Math.hypot(v.x, v.z);
  const yawRate = (yawAt(t + 0.2, sc) - yawAt(t - 0.2, sc)) / 0.4;
  const heavy = sc.heli === 'garud' ? 0.7 : 1;
  const pitch = -THREE.MathUtils.clamp(fwd / 240, -0.12, 0.2) * heavy;
  const roll = THREE.MathUtils.clamp(yawRate * 0.4, -0.45, 0.45) * heavy;
  return { pos, yaw, pitch, roll, speed };
}

export function heliMatrix(sc, t, m = new THREE.Matrix4()) {
  const p = heliPose(sc, t);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.pitch, p.yaw, p.roll, 'YXZ'));
  return m.compose(p.pos, q, new THREE.Vector3(1, 1, 1));
}

// ---------- ramp / doors ----------

export function hatchOpen(sc, t) {
  if (sc.mode !== 'land') return 0;
  return smooth(12.8, 13.8, t) * (1 - smooth(18.6, 19.4, t));
}

// ---------- vehicle (GarudLift airlift) ----------

// Local path out of the hold: floor (y 1.0) → ramp → ground → clear.
const VEHICLE_PATH = [
  [0, 1.02, -1.0],
  [0, 1.02, 8.5],
  [0, 0.02, 12.4],
  [0, 0.02, 16],
  [6, 0.02, 24],
];

function along(path, s) {
  // s = distance travelled
  let left = s;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (left <= len) {
      const u = len ? left / len : 0;
      return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], dir: [b[0] - a[0], b[2] - a[2]], done: false };
    }
    left -= len;
  }
  const a = path[path.length - 2];
  const b = path[path.length - 1];
  return { p: [...b], dir: [b[0] - a[0], b[2] - a[2]], done: true };
}

function pathLength(path) {
  let L = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    L += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return L;
}

const _m = new THREE.Matrix4();

// World transform for something that rides inside the helicopter until it
// leaves at `start` and then follows `path` (local to the landed aircraft).
function rider(sc, t, path, start, speed) {
  if (t < start) {
    heliMatrix(sc, t, _m);
    const pos = new THREE.Vector3(...path[0]).applyMatrix4(_m);
    const p = heliPose(sc, t);
    return { pos, heading: p.yaw + Math.PI, moving: false, arrived: false };
  }
  const p = padOf(sc);
  const s = (t - start) * speed;
  const r = along(path, s);
  const pos = new THREE.Vector3(p.x + r.p[0], p.h + r.p[1], p.z + r.p[2]);
  const heading = Math.atan2(-r.dir[0], -r.dir[1]);
  return { pos, heading, moving: !r.done, arrived: r.done, progress: Math.min(1, s / pathLength(path)) };
}

export function vehicleState(sc, t) {
  if (sc.cargo !== 'vehicle') return null;
  return rider(sc, t, VEHICLE_PATH, 13.8, 4.6);
}

// ---------- troops ----------

const troopCache = new Map();
function troopPaths(sc) {
  if (troopCache.has(sc.id)) return troopCache.get(sc.id);
  const out = [];
  const n = sc.troops || 0;
  for (let i = 0; i < n; i++) {
    if (sc.heli === 'garud') {
      const side = i % 2 ? -1 : 1;
      const seatZ = 2.4 + Math.floor(i / 2) * 1.3;
      const ang = -0.9 + (i / Math.max(1, n - 1)) * 1.8;
      out.push({
        start: 14.3 + i * 0.3,
        path: [
          [1.35 * side, 1.02, seatZ],
          [0.6 * side, 1.02, 8.5],
          [0.6 * side, 0.02, 12.4],
          [Math.sin(ang) * 15, 0.02, 12 + Math.cos(ang) * 11],
        ],
      });
    } else {
      const side = i % 2 ? -1 : 1;
      const row = Math.floor(i / 2);
      const z = -2.75 + row * 0.62;
      out.push({
        start: 13.9 + row * 0.4 + (side < 0 ? 0.15 : 0),
        path: [
          [0.48 * side, 0.6, z],
          [1.15 * side, 0.6, z],
          [1.6 * side, 0.02, z],
          [side * (6 + row * 1.4), 0.02, -6 + row * 3.4],
        ],
      });
    }
  }
  troopCache.set(sc.id, out);
  return out;
}

export function troopState(sc, t, i) {
  const tp = troopPaths(sc)[i];
  return rider(sc, t, tp.path, tp.start, sc.heli === 'garud' ? 4.2 : 3.4);
}

export function troopStart(sc, i) {
  return troopPaths(sc)[i].start;
}

export function troopCount(sc) {
  return troopPaths(sc).length;
}

// Troops that have left the cabin (the rest are drawn seated in the model).
export function departedCount(sc, t) {
  return troopPaths(sc).filter((tp) => t >= tp.start).length;
}

// ---------- sling load ----------

const _h = new THREE.Vector3();

export function slingState(sc, t) {
  if (sc.mode !== 'sling') return null;
  const tt = Math.min(t, RELEASE);
  heliMatrix(sc, tt, _m);
  const hook = _h.set(...HELI_INFO[sc.heli].hook).applyMatrix4(_m).clone();
  const settle = smooth(11.5, 13.4, tt);
  const swing = (1 - settle) * 0.9;
  const load = hook.clone();
  load.x += Math.sin(tt * 1.3) * swing;
  load.z += Math.cos(tt * 1.1) * swing * 0.6;
  load.y -= sc.cable + LOAD_H[sc.load];
  const g = ground(sc, load.x, load.z);
  load.y = Math.max(load.y, g);
  const attached = t < RELEASE;
  // hook position now (for the cable while attached)
  heliMatrix(sc, t, _m);
  const hookNow = _h.set(...HELI_INFO[sc.heli].hook).applyMatrix4(_m).clone();
  return { load, hook: hookNow, attached, yaw: heliPose(sc, tt).yaw };
}

export function phaseIndex(sc, t) {
  let idx = 0;
  sc.phases.forEach((p, i) => {
    if (t >= p.t) idx = i;
  });
  return idx;
}
