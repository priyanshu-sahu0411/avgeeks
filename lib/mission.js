// Pure functions that describe a RudraStealth-X mission at time t (seconds).
// Everything on screen is computed from t, so the timeline can be scrubbed,
// paused and replayed and always looks the same.

import * as THREE from 'three';

export const MISSILE_FLIGHT = 3.0;
export const CANNON_ROUNDS = 14;
export const CANNON_RATE = 0.06;
export const CANNON_TRAVEL = 0.65;

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------- terrain ----------

// `pad` = { x, z, r, h } flattens a landing pad to height h.
export function terrainHeight(x, z, kind = 'plains', pad = null) {
  const raw = rawHeight(x, z, kind);
  if (!pad) return raw;
  const d = Math.hypot(x - pad.x, z - pad.z);
  return raw + (pad.h - raw) * (1 - smooth(pad.r, pad.r * 1.9, d));
}

function rawHeight(x, z, kind) {
  const snow = kind === 'snow';
  const width = 70 + 90 * smooth(-110, -200, z);
  const walls = (snow ? 70 : 38) * (1 - Math.exp(-(x * x) / (width * width)));
  const ridge = (snow ? 40 : 34) * Math.exp(-((z + 90) ** 2) / (22 * 22));
  const plain = -6 * smooth(-95, -170, z);
  const n =
    2.2 * Math.sin(x * 0.07 + z * 0.03) +
    1.6 * Math.cos(z * 0.05 - x * 0.02) +
    0.8 * Math.sin(x * 0.21) * Math.cos(z * 0.17);
  const peaks = snow ? 22 * Math.max(0, Math.sin(x * 0.018 + 1.3) * Math.sin(z * 0.011 + 0.4)) * smooth(60, 160, Math.abs(x)) : 0;
  return walls + ridge + plain + n * (snow ? 1.6 : 1) + peaks;
}

// ---------- flight path ----------

// Hover keys sit relative to the ridge crest; the rest follow the terrain.
const KEYS = [
  { t: 0, x: 30, z: 260, c: 12 },
  { t: 2.5, x: -15, z: 150, c: 10 },
  { t: 4.5, x: 12, z: 40, c: 9 },
  { t: 6.2, x: 0, z: -50, c: 8 },
  { t: 8.0, x: 0, z: -62, crest: 12 },
  { t: 13.4, x: 0, z: -64, crest: 13 },
  { t: 15.0, x: 0, z: -56, crest: -12 },
  { t: 17.2, x: 25, z: 20, c: 12 },
  { t: 20, x: -10, z: 160, c: 14 },
];

const YAW = [
  [0, 0.39],
  [2.5, 0.05],
  [4.5, -0.05],
  [6.2, 0],
  [14.0, 0],
  [16.4, -2.83],
  [18.4, -3.3],
  [20, -3.38],
];

function keyY(k, kind) {
  if (k.crest !== undefined) return terrainHeight(0, -90, kind) + k.crest;
  return terrainHeight(k.x, k.z, kind) + k.c;
}

function catmull(p0, p1, p2, p3, u) {
  const u2 = u * u;
  const u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}

export function heloPosition(t, kind, out = new THREE.Vector3()) {
  const tt = Math.min(Math.max(t, 0), KEYS[KEYS.length - 1].t);
  let i = 0;
  while (i < KEYS.length - 2 && tt > KEYS[i + 1].t) i++;
  const k0 = KEYS[Math.max(0, i - 1)];
  const k1 = KEYS[i];
  const k2 = KEYS[i + 1];
  const k3 = KEYS[Math.min(KEYS.length - 1, i + 2)];
  const u = (tt - k1.t) / (k2.t - k1.t);
  const x = catmull(k0.x, k1.x, k2.x, k3.x, u);
  const z = catmull(k0.z, k1.z, k2.z, k3.z, u);
  let y = catmull(keyY(k0, kind), keyY(k1, kind), keyY(k2, kind), keyY(k3, kind), u);
  y = Math.max(y, terrainHeight(x, z, kind) + 5);
  return out.set(x, y, z);
}

function yawAt(t) {
  if (t <= YAW[0][0]) return YAW[0][1];
  for (let i = 0; i < YAW.length - 1; i++) {
    const [ta, a] = YAW[i];
    const [tb, b] = YAW[i + 1];
    if (t <= tb) return a + (b - a) * smooth(ta, tb, t);
  }
  return YAW[YAW.length - 1][1];
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();

// Position plus yaw / pitch / roll, and speed (m/s) for the HUD.
export function heloPose(t, kind) {
  const pos = heloPosition(t, kind);
  heloPosition(t - 0.25, kind, _a);
  heloPosition(t + 0.25, kind, _b);
  const v = _b.sub(_a).multiplyScalar(2);
  const yaw = yawAt(t);
  const fwd = -(v.x * Math.sin(yaw) + v.z * Math.cos(yaw));
  const speed = Math.hypot(v.x, v.z);
  const yawRate = (yawAt(t + 0.2) - yawAt(t - 0.2)) / 0.4;
  const pitch = -THREE.MathUtils.clamp(fwd / 220, -0.12, 0.22);
  const roll = THREE.MathUtils.clamp(yawRate * 0.45, -0.55, 0.55);
  return { pos, yaw, pitch, roll, speed, climb: v.y };
}

export function heloMatrix(t, kind, m = new THREE.Matrix4()) {
  const p = heloPose(t, kind);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.pitch, p.yaw, p.roll, 'YXZ'));
  return m.compose(p.pos, q, new THREE.Vector3(1, 1, 1));
}

// ---------- targets ----------

const TARGET_SETS = {
  tanks: [
    [-14, -292],
    [-2, -308],
    [11, -322],
    [24, -338],
  ],
  sam: [
    [-12, -300],
    [14, -292],
  ],
  bunkers: [
    [-18, -282],
    [6, -300],
    [22, -268],
  ],
};

export function targetList(scenario) {
  return TARGET_SETS[scenario.target].map(([x, z], i) => ({ i, x, z }));
}

// Time each target is destroyed, or Infinity.
export function killTimes(scenario) {
  const out = {};
  for (const s of scenario.shots) {
    const tk = s.kind === 'cannon' ? s.t + CANNON_RATE * CANNON_ROUNDS + CANNON_TRAVEL : s.t + MISSILE_FLIGHT;
    out[s.target] = Math.min(out[s.target] ?? Infinity, tk);
  }
  return out;
}

export function targetPosition(scenario, i, t, kills, out = new THREE.Vector3()) {
  const [x, z0] = TARGET_SETS[scenario.target][i];
  const moving = scenario.target === 'tanks';
  const tt = Math.min(t, kills[i] ?? Infinity);
  const z = moving ? z0 + 1.6 * Math.max(0, tt) : z0;
  return out.set(x, terrainHeight(x, z, scenario.terrain), z);
}

// ---------- weapons ----------

// Missile slot (model space) for the n-th missile fired.
export const MISSILE_SLOTS = [
  [1.6, -0.65, -0.85],
  [-1.6, -0.65, -0.85],
  [1.6, -0.91, -0.85],
  [-1.6, -0.91, -0.85],
];
export const MUZZLE = [0, -1.5, -6.1];

export function missileShots(scenario) {
  return scenario.shots.filter((s) => s.kind === 'missile');
}

export function bayOpenAmount(scenario, t) {
  const ms = missileShots(scenario);
  if (!ms.length) return 0;
  const open = ms[0].t - 1.2;
  const close = ms[ms.length - 1].t + 1.4;
  return smooth(open, open + 0.8, t) * (1 - smooth(close, close + 0.8, t));
}

export function spentCount(scenario, t) {
  return missileShots(scenario).filter((s) => t >= s.t).length;
}

const _m = new THREE.Matrix4();

// Missile position at time t, or null when not in flight.
export function missilePosition(scenario, shot, n, t, kills, out = new THREE.Vector3()) {
  const s = (t - shot.t) / MISSILE_FLIGHT;
  if (s < 0 || s > 1) return null;
  heloMatrix(shot.t, scenario.terrain, _m);
  const start = new THREE.Vector3(...MISSILE_SLOTS[n % 4]).applyMatrix4(_m);
  const end = targetPosition(scenario, shot.target, shot.t + MISSILE_FLIGHT, kills).add(new THREE.Vector3(0, 1.2, 0));
  const mid = start.clone().lerp(end, 0.35);
  mid.y += start.distanceTo(end) * 0.22;
  // short drop off the rail before the motor lights
  const drop = Math.max(0, 0.12 - s) * 10;
  const e = s * s * (1.4 - 0.4 * s);
  const a = start.clone().lerp(mid, e);
  const b = mid.clone().lerp(end, e);
  out.copy(a.lerp(b, e));
  out.y -= drop * 0.6;
  return out;
}

export function muzzleWorld(t, kind) {
  return new THREE.Vector3(...MUZZLE).applyMatrix4(heloMatrix(t, kind, _m));
}

// Mission phase index for t.
export function phaseIndex(scenario, t) {
  let idx = 0;
  scenario.phases.forEach((p, i) => {
    if (t >= p.t) idx = i;
  });
  return idx;
}
