// Pure functions for the air defence map missions: where every threat and
// interceptor is at time t. Everything derives from t, so the timeline can
// be scrubbed and replayed.

import * as THREE from 'three';
import { geo, ALT, KM, LAYERS, TRISHUL_LAYERS } from '@/lib/airDefence';

export const MAP_TOP = 1.2; // height of the land surface on the map
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function mapPoint(lon, lat, altKm = 0, out = new THREE.Vector3()) {
  const [x, z] = geo(lon, lat);
  return out.set(x, MAP_TOP + altKm * ALT, z);
}

const COLORS = Object.fromEntries([...LAYERS, ...TRISHUL_LAYERS].map((l) => [l.id, l.color]));
export const layerColor = (id) => COLORS[id] || '#ffffff';

function catmull(p0, p1, p2, p3, u) {
  const u2 = u * u;
  const u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}

const pathCache = new Map();
function pathPoints(th) {
  if (!pathCache.has(th)) pathCache.set(th, th.path.map(([lon, lat, a]) => mapPoint(lon, lat, a)));
  return pathCache.get(th);
}

// Raw position along the threat's route at time t (ignores the kill).
function routeAt(th, t, out) {
  if (th.orbit) {
    const a = 0.9 + (t - th.t0) * 0.16;
    const [cx, cz] = geo(th.orbit.lon, th.orbit.lat);
    return out.set(cx + Math.cos(a) * th.orbit.r * KM, MAP_TOP + th.alt * ALT, cz + Math.sin(a) * th.orbit.r * KM);
  }
  const P = pathPoints(th);
  const u = Math.min(1, Math.max(0, (t - th.t0) / (th.t1 - th.t0)));
  const f = u * (P.length - 1);
  const i = Math.min(Math.floor(f), P.length - 2);
  const w = f - i;
  const p0 = P[Math.max(0, i - 1)];
  const p1 = P[i];
  const p2 = P[i + 1];
  const p3 = P[Math.min(P.length - 1, i + 2)];
  return out.set(catmull(p0.x, p1.x, p2.x, p3.x, w), Math.max(MAP_TOP, catmull(p0.y, p1.y, p2.y, p3.y, w)), catmull(p0.z, p1.z, p2.z, p3.z, w));
}

export function threatPosition(th, t, out = new THREE.Vector3()) {
  return routeAt(th, Math.min(t, th.kill), out);
}

export function threatAlive(th, t) {
  return t >= th.t0 && t < th.kill;
}

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
export function threatHeading(th, t) {
  routeAt(th, t - 0.1, _a);
  routeAt(th, t + 0.1, _b);
  return Math.atan2(_b.x - _a.x, _b.z - _a.z);
}

export function shotPosition(m, shot, t, out = new THREE.Vector3()) {
  const th = m.threats.find((x) => x.id === shot.threat);
  const S = mapPoint(shot.from[0], shot.from[1], 0, _a);
  const P = routeAt(th, th.kill, _b);
  const u = Math.min(1, Math.max(0, (t - shot.t) / (th.kill - shot.t)));
  const e = u ** 1.12;
  const d = Math.hypot(P.x - S.x, P.z - S.z);
  const loft = (shot.loft ?? d * 0.35 + 3) * 1;
  const cx = (S.x + P.x) / 2;
  const cz = (S.z + P.z) / 2;
  const cy = Math.max(S.y, P.y) + loft;
  const k = 1 - e;
  return out.set(
    k * k * S.x + 2 * k * e * cx + e * e * P.x,
    k * k * S.y + 2 * k * e * cy + e * e * P.y,
    k * k * S.z + 2 * k * e * cz + e * e * P.z,
  );
}

export function shotKill(m, shot) {
  return m.threats.find((x) => x.id === shot.threat).kill;
}

export function phaseIndex(m, t) {
  let i = 0;
  m.phases.forEach((p, k) => {
    if (t >= p.t) i = k;
  });
  return i;
}

export function mapStats(m, t) {
  const total = m.threats.length;
  const killed = m.threats.filter((th) => t >= th.kill).length;
  const inbound = m.threats.filter((th) => threatAlive(th, t)).length;
  const air = m.shots.filter((s) => t >= s.t && t < shotKill(m, s)).length;
  return [`THREATS ${inbound} INBOUND`, `INTERCEPTORS ${air} IN FLIGHT`, `KILLS ${killed}/${total}`];
}

// Camera framing for a map mission: slow push-in around the focus point.
export function mapCamera(m, t, pos, look) {
  const f = m.focus;
  const [fx, fz] = geo(f.lon, f.lat);
  const u = smooth(0, 30, t);
  const a = -0.35 + u * 0.5;
  const dist = f.dist * (1.08 - 0.22 * u);
  pos.set(fx + Math.sin(a) * dist, f.height * (1.05 - 0.25 * u), fz + Math.cos(a) * dist);
  look.set(fx, MAP_TOP + 4, fz - 6);
}

// ---------- battery engagement (ground scene, metres) ----------

export const BATTERY = {
  radar: [0, 0, 0],
  command: [-26, 0, 14],
  fcr: [22, 0, 10],
  tel: [
    [-46, 0, -34],
    [-14, 0, -50],
    [20, 0, -48],
    [50, 0, -30],
  ],
  firing: 1, // which launcher fires
  target: { start: [-5200, 1300, -6400], end: [600, 1050, -2600] },
  launches: [17, 18.2],
  hit: 25.5,
};

export function batteryTarget(t, out = new THREE.Vector3()) {
  const { start, end } = BATTERY.target;
  const u = Math.min(t, BATTERY.hit) / 30;
  return out.set(start[0] + (end[0] - start[0]) * u, start[1] + (end[1] - start[1]) * u, start[2] + (end[2] - start[2]) * u);
}

export function telElevation(t) {
  return smooth(14, 16.4, t) * (1 - smooth(27, 29.5, t));
}

// Missile i: ejected upward from the canister, ignites, then pursues the target.
export function batteryMissile(i, t, out = new THREE.Vector3()) {
  const t0 = BATTERY.launches[i];
  const dt = t - t0;
  const tel = BATTERY.tel[BATTERY.firing];
  const base = _a.set(tel[0] + (i ? 0.65 : -0.65), 12.2, tel[2] + 7.2);
  if (dt <= 0) return out.copy(base);
  if (dt < 0.9) return out.copy(base).add(_b.set(0, 22 * dt * dt + 8 * dt, 0));
  const P0 = _b.copy(base).add(new THREE.Vector3(0, 25, 0));
  const tgt = batteryTarget(BATTERY.hit + (i ? 0.25 : 0), new THREE.Vector3());
  const u = Math.min(1, (dt - 0.9) / (BATTERY.hit + (i ? 0.25 : 0) - t0 - 0.9));
  const e = u ** 1.3;
  const C = new THREE.Vector3(P0.x * 0.6 + tgt.x * 0.4, Math.max(P0.y, tgt.y) + 900, P0.z * 0.6 + tgt.z * 0.4);
  const k = 1 - e;
  return out.set(
    k * k * P0.x + 2 * k * e * C.x + e * e * tgt.x,
    k * k * P0.y + 2 * k * e * C.y + e * e * tgt.y,
    k * k * P0.z + 2 * k * e * C.z + e * e * tgt.z,
  );
}

export function batteryStats(t) {
  // The scene is compressed about 7×; the readout shows the story's range.
  const range = (batteryTarget(t, _a).length() / 1000) * 7.2;
  const fired = BATTERY.launches.filter((l) => t >= l).length;
  return [`TARGET ${t < 5 ? '—' : `${range.toFixed(1)} km`}`, `MISSILES ${fired}/2`, t >= BATTERY.hit ? 'KILL CONFIRMED' : t >= 11 ? 'LOCKED' : 'SEARCH'];
}
