// Flight mode: aircraft handling, physics and the practice range.
// Two handling models share one integrator:
//  · Arcade — assisted: no stall, auto-level, the nose follows the stick.
//  · Sim    — lift from angle of attack, stalls, energy and inertia matter.
// World units are metres; the aircraft nose points along −Z.

import * as THREE from 'three';
import { HILLS } from '@/lib/hills';

export const G = 9.81;

export const FLYERS = [
  {
    id: 'su30',
    name: 'Sukhoi Su-30MKI',
    kind: 'jet',
    segment: 'fighter-aircraft',
    vStall: 62,
    vMax: 620,
    thrust: 12.5,
    pitchRate: 1.5,
    rollRate: 3.6,
    yawRate: 0.45,
    weapons: true,
    gear: true,
    chase: [0, 6, 30],
    cockpit: [0, 1.25, -6.2],
    sound: 'jet',
  },
  {
    id: 'fx31',
    name: 'Meridian FX-31 Vayu',
    kind: 'jet',
    segment: 'fighter-aircraft',
    vStall: 68,
    vMax: 960,
    thrust: 14,
    pitchRate: 1.7,
    rollRate: 4,
    yawRate: 0.45,
    weapons: true,
    gear: true,
    chase: [0, 6, 31],
    cockpit: [0, 1.4, -6.6],
    sound: 'jet',
  },
  {
    id: 'meridian',
    name: 'Meridian NX-750',
    kind: 'jet',
    segment: 'passenger-aircraft',
    vStall: 58,
    vMax: 300,
    thrust: 3.4,
    pitchRate: 0.45,
    rollRate: 0.75,
    yawRate: 0.12,
    weapons: false,
    gear: true,
    flaps: true,
    chase: [0, 26, 150],
    cockpit: [0, 9.3, -37.6],
    sound: 'jet',
  },
  {
    id: 'rudra',
    name: 'RudraStealth-X',
    kind: 'heli',
    segment: 'attack-helicopters',
    vMax: 340,
    climb: 22,
    tilt: 0.55,
    yawRate: 1.6,
    weapons: true,
    chase: [0, 6, 26],
    cockpit: [0, 2.6, -5.2],
    sound: 'rotor',
    rotorRate: 24,
  },
  {
    id: 'garud',
    name: 'GarudLift-X',
    kind: 'heli',
    segment: 'helicopters',
    vMax: 170,
    climb: 12,
    tilt: 0.35,
    yawRate: 0.7,
    weapons: false,
    chase: [0, 12, 50],
    cockpit: [0, 3.4, -12.6],
    sound: 'rotor',
    rotorRate: 13,
  },
  {
    id: 'vayu',
    name: 'Vayu-LT',
    kind: 'heli',
    segment: 'helicopters',
    vMax: 83,
    climb: 12,
    tilt: 0.42,
    yawRate: 1.4,
    weapons: false,
    chase: [0, 6, 24],
    cockpit: [0, 2.2, -3.6],
    sound: 'rotor',
    rotorRate: 24,
  },
];

export const FLYER_BY_ID = Object.fromEntries(FLYERS.map((f) => [f.id, f]));

// ---------- world ----------

export const WORLD = 12000; // soft boundary (m)

export function groundHeight(x, z) {
  let h = 0;
  for (const c of HILLS) {
    const r = Math.hypot(x - c.p[0], z - c.p[2]);
    if (r < c.w) h = Math.max(h, c.h * (1 - r / c.w) - 2);
  }
  return h;
}

function rnd(i) {
  const x = Math.sin(i * 91.7 + 3.1) * 43758.5453;
  return x - Math.floor(x);
}

// Ground targets (vehicles) and target drones for armed aircraft.
export const GROUND_TARGETS = Array.from({ length: 10 }, (_, i) => {
  const a = rnd(i) * Math.PI * 2;
  const r = 1800 + rnd(i + 20) * 5500;
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r - 2500;
  return { id: `g${i}`, x, z, y: groundHeight(x, z) };
});

export const AIR_TARGETS = Array.from({ length: 6 }, (_, i) => ({
  id: `a${i}`,
  cx: (rnd(i + 40) - 0.5) * 9000,
  cz: (rnd(i + 50) - 0.5) * 9000 - 2500,
  r: 400 + rnd(i + 60) * 500,
  y: 700 + rnd(i + 70) * 1500,
  w: (rnd(i + 80) > 0.5 ? 1 : -1) * (0.08 + rnd(i + 90) * 0.06),
  ph: rnd(i + 100) * 6.28,
}));

export function airTargetPos(t, time, out = new THREE.Vector3()) {
  const a = t.ph + time * t.w;
  return out.set(t.cx + Math.cos(a) * t.r, t.y + Math.sin(time * 0.3 + t.ph) * 40, t.cz + Math.sin(a) * t.r);
}

// Ring courses, sized to the aircraft.
export function ringCourse(f) {
  if (f.kind === 'heli') {
    const pts = [
      [60, 40, -200],
      [-150, 60, -700],
      [-500, 90, -1100],
      [-450, 70, -1700],
      [0, 50, -2100],
      [450, 110, -1800],
      [520, 60, -1100],
      [250, 40, -500],
    ];
    return pts.map(([x, y, z]) => ({ x, y: y + groundHeight(x, z), z, r: f.id === 'garud' ? 32 : 22 }));
  }
  const big = f.id === 'meridian';
  const s = big ? 2.2 : 1;
  const pts = [
    [0, 250, -2400],
    [-900, 450, -4600],
    [-2600, 700, -5600],
    [-4300, 600, -4200],
    [-4400, 450, -1400],
    [-2600, 350, 600],
    [-600, 300, 1400],
    [400, 200, -200],
  ];
  return pts.map(([x, y, z]) => ({ x: x * s, y: y * (big ? 1.6 : 1), z: z * s - (big ? 2000 : 0), r: big ? 130 : 70 }));
}

// ---------- state ----------

export function spawn(f, airborne) {
  const s = {
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    throttle: 0,
    gear: 1,
    flaps: f.flaps ? 0.4 : 0,
    onGround: true,
    crashed: false,
    crashTime: 0,
    g: 1,
    aoa: 0,
    stall: false,
    brake: false,
  };
  if (f.kind === 'jet') {
    if (airborne) {
      const alt = f.id === 'meridian' ? 1500 : 1200;
      s.pos.set(0, alt, 600);
      s.vel.set(0, 0, -(f.id === 'meridian' ? 140 : 180));
      s.throttle = f.id === 'meridian' ? 0.6 : 0.55;
      // Trimmed for level flight: enough nose-up for lift to equal weight.
      const v = -s.vel.z;
      s.q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), (f.vStall / v) ** 2 * 0.28);
      s.gear = 0;
      s.flaps = 0;
      s.onGround = false;
    } else {
      s.pos.set(0, 0, 340);
    }
  } else {
    s.pos.set(80, 0, 150);
    if (airborne) {
      s.pos.y = 120;
      s.onGround = false;
    }
    s.throttle = airborne ? 0.5 : 0;
  }
  return s;
}

const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3();
const _right = new THREE.Vector3();
const _v = new THREE.Vector3();
const _a = new THREE.Vector3();
const _w = new THREE.Vector3();
const _dq = new THREE.Quaternion();
const _e = new THREE.Euler();

function basis(q) {
  _fwd.set(0, 0, -1).applyQuaternion(q);
  _up.set(0, 1, 0).applyQuaternion(q);
  _right.set(1, 0, 0).applyQuaternion(q);
}

// Rotate q by body-axis rates: pitch + is nose up, yaw + is nose left,
// roll + is right wing down.
function rotateBody(q, pitch, yaw, roll, dt) {
  _w.set(pitch, yaw, -roll).multiplyScalar(dt);
  const angle = _w.length();
  if (angle < 1e-7) return;
  _dq.setFromAxisAngle(_w.normalize(), angle);
  q.multiply(_dq).normalize();
}

export function attitude(q) {
  _e.setFromQuaternion(q, 'YXZ');
  // roll is positive in a right bank
  return { pitch: _e.x, roll: -_e.z, heading: ((-_e.y * 180) / Math.PI + 360) % 360 };
}

// ---------- fixed wing ----------

function stepJet(f, s, inp, dt, sim, clearance) {
  basis(s.q);
  const V = s.vel.length();
  // Angle of attack and sideslip in the body frame.
  const vf = s.vel.dot(_fwd);
  const vu = s.vel.dot(_up);
  const vr = s.vel.dot(_right);
  const aoa = V > 1 ? Math.atan2(-vu, Math.max(vf, 0.1)) : 0;
  const beta = V > 1 ? Math.atan2(vr, Math.max(vf, 0.1)) : 0;
  const stallAoa = 0.28 + s.flaps * 0.06;
  const vs = f.vStall * (1 - s.flaps * 0.18);

  // Lift coefficient relative to max: linear, then falls off past the stall (sim only).
  let cl = aoa / stallAoa;
  s.stall = false;
  if (sim && Math.abs(aoa) > stallAoa) {
    cl = Math.sign(aoa) * Math.max(0.35, 1 - (Math.abs(aoa) - stallAoa) * 4);
    s.stall = V > 5;
  } else cl = THREE.MathUtils.clamp(cl, -1, 1);
  const q = (V / vs) ** 2; // dynamic pressure, normalised so lift = g at stall
  // Arcade wings give "free" 1 g of support above the stall, so hands-off
  // flight stays level; pulling adds lift on top.
  const liftAcc = sim ? G * q * cl : G * Math.min(q, 1) * (0.9 + 0.1 * s.throttle) * Math.cos(attitude(s.q).roll) + G * q * cl * 0.5;
  const cd0 = (f.thrust / G) * (vs / f.vMax) ** 2;
  const dragAcc = G * q * (cd0 + 0.1 * cl * cl + s.gear * cd0 * 0.6 + s.flaps * cd0 * 1.2 + (s.brake && s.onGround ? 0 : 0));

  _a.set(0, -G, 0);
  // thrust (afterburner above 85 %)
  const ab = s.throttle > 0.85 ? 1 + (s.throttle - 0.85) * 3 : 1;
  _a.addScaledVector(_fwd, f.thrust * s.throttle * ab * 0.8);
  if (V > 0.5) {
    _v.copy(s.vel).normalize();
    // lift is perpendicular to the airflow, in the wings' up direction
    const liftDir = _up.clone().addScaledVector(_v, -_up.dot(_v)).normalize();
    _a.addScaledVector(liftDir, liftAcc);
    _a.addScaledVector(_v, -dragAcc);
    // side force keeps sideslip small
    _a.addScaledVector(_right, -vr * (sim ? 0.6 : 3));
  }

  // Control authority grows with airspeed.
  const auth = THREE.MathUtils.clamp(V / (vs * 1.2), 0.08, 1);
  let pitchRate = inp.pitch * f.pitchRate * auth;
  let rollRate = inp.roll * f.rollRate * auth;
  let yawRate = -inp.yaw * f.yawRate * auth;
  // Weathervane: the nose tends toward the airflow.
  const stab = sim ? 1.8 : 5;
  // Sim: the aircraft is trimmed for 1 g at its current speed, so hands-off it
  // settles toward level flight; pulling past the stall still stalls it.
  const aoaTrim = sim && !s.onGround ? THREE.MathUtils.clamp((vs / Math.max(V, 1)) ** 2 * stallAoa, 0, stallAoa * 0.85) : 0;
  pitchRate += -(aoa - aoaTrim) * stab * auth * (sim ? 1 : 0.08);
  yawRate += -beta * stab * auth;
  const att = attitude(s.q);
  if (!sim) {
    // Arcade assists: coordinated turns, auto-level, nose follows the stick.
    yawRate -= (G * Math.tan(THREE.MathUtils.clamp(att.roll, -1.3, 1.3)) / Math.max(V, 40)) * 0.9;
    if (Math.abs(inp.roll) < 0.05) rollRate += -att.roll * 1.6;
    // keep speed above the stall in arcade
    if (!s.onGround && V < vs * 1.05) _a.addScaledVector(_fwd, (vs * 1.05 - V) * 0.6);
  }
  if (s.onGround) {
    rollRate = -att.roll * 4;
    yawRate = -(inp.yaw * 0.5 + inp.roll * 0.3);
    if (att.pitch < 0) pitchRate = Math.max(pitchRate, -att.pitch * 3);
  }
  rotateBody(s.q, pitchRate, yawRate, rollRate, dt);

  s.vel.addScaledVector(_a, dt);
  if (!sim && !s.onGround) {
    // Arcade: velocity follows the nose quickly (no sideslip, little mush).
    const sp = s.vel.length();
    _v.copy(_fwd).multiplyScalar(sp);
    s.vel.lerp(_v, Math.min(1, dt * 2.2));
    if (sp > f.vMax) s.vel.multiplyScalar(f.vMax / sp);
  }
  if (s.onGround) {
    // Rolling on the gear: wheels only allow motion along the nose.
    _v.copy(_fwd).setY(0).normalize();
    const along = s.vel.dot(_v);
    const fric = s.brake || s.throttle < 0.02 ? 6 : 0.4;
    const along2 = Math.sign(along) * Math.max(0, Math.abs(along) - fric * dt);
    const vy = s.vel.y;
    s.vel.copy(_v).multiplyScalar(along2);
    s.vel.y = Math.max(vy, 0);
  }
  s.pos.addScaledVector(s.vel, dt);

  s.aoa = aoa;
  s.g = 1 + (liftAcc / G - Math.cos(att.pitch) * Math.cos(att.roll));
  groundContact(f, s, dt, clearance);
}

// ---------- rotorcraft ----------

function stepHeli(f, s, inp, dt, sim, clearance) {
  const att = attitude(s.q);
  // Cyclic: arcade holds a target attitude, sim commands rates.
  let pitchRate;
  let rollRate;
  if (sim) {
    pitchRate = inp.pitch * 1.2 - att.pitch * 0.25;
    rollRate = inp.roll * 1.6 - att.roll * 0.25;
  } else {
    pitchRate = (inp.pitch * f.tilt - att.pitch) * 3;
    rollRate = (inp.roll * f.tilt - att.roll) * 3;
  }
  const yawRate = -inp.yaw * f.yawRate;
  if (s.onGround) {
    pitchRate = -att.pitch * 3;
    rollRate = -att.roll * 3;
  }
  rotateBody(s.q, pitchRate, yawRate, rollRate, dt);
  basis(s.q);

  const k = (G * Math.tan(f.tilt)) / (f.vMax * f.vMax);
  const V = Math.hypot(s.vel.x, s.vel.z);
  _a.set(0, 0, 0);
  if (sim) {
    // Collective: hover at about 62 %.
    const lift = s.throttle * 1.6 * G;
    _a.addScaledVector(_up, lift);
    _a.y -= G;
    _a.y -= s.vel.y * 0.25;
  } else {
    // Arcade: the throttle commands a climb rate; tilt makes horizontal speed.
    const targetVy = (s.throttle - 0.5) * 2 * f.climb;
    _a.y = (targetVy - s.vel.y) * 2.2;
    _a.x = _up.x * G / Math.max(_up.y, 0.3);
    _a.z = _up.z * G / Math.max(_up.y, 0.3);
  }
  // Horizontal drag gives a top speed at full tilt.
  _a.x -= s.vel.x * V * k;
  _a.z -= s.vel.z * V * k;
  s.vel.addScaledVector(_a, dt);
  if (s.onGround) {
    s.vel.x *= Math.max(0, 1 - dt * 4);
    s.vel.z *= Math.max(0, 1 - dt * 4);
  }
  s.pos.addScaledVector(s.vel, dt);
  s.aoa = 0;
  s.stall = false;
  s.g = 1 + _a.y / G;
  groundContact(f, s, dt, clearance);
}

function groundContact(f, s, dt, clearance) {
  const gh = groundHeight(s.pos.x, s.pos.z);
  const bottom = s.pos.y - clearance;
  // Airborne, or lifting off (climbing away from the surface).
  if (bottom > gh + 0.05 || (s.vel.y > 0.3 && bottom > gh - 0.2)) {
    s.onGround = false;
    return;
  }
  const att = attitude(s.q);
  const sink = -s.vel.y;
  const onRunway = Math.abs(s.pos.x) < 30 && s.pos.z < 400 && s.pos.z > -3600;
  const flat = gh < 0.5;
  const gearOk = f.kind === 'heli' || s.gear > 0.9;
  const softEnough = sink < (f.kind === 'heli' ? 5 : 4.5) && Math.abs(att.roll) < 0.35 && att.pitch > -0.2 && att.pitch < 0.4;
  const speedOk = f.kind === 'heli' ? Math.hypot(s.vel.x, s.vel.z) < 25 : s.vel.length() < f.vStall * 2.4;
  const surfaceOk = f.kind === 'heli' ? flat : flat && (onRunway || f.id !== 'meridian');
  if (!s.onGround && !(gearOk && softEnough && speedOk && surfaceOk)) {
    s.crashed = true;
    s.vel.set(0, 0, 0);
    s.pos.y = gh + clearance;
    return;
  }
  s.onGround = true;
  s.pos.y = gh + clearance;
  if (s.vel.y < 0) s.vel.y = 0;
}

export function step(f, s, inp, dt, sim, clearance) {
  if (s.crashed) {
    s.crashTime += dt;
    return;
  }
  // Throttle and switches
  s.throttle = THREE.MathUtils.clamp(s.throttle + inp.throttle * dt * 0.6, 0, 1);
  if (inp.throttleSet != null) s.throttle = inp.throttleSet;
  s.brake = inp.brake;
  const sub = Math.ceil(dt / 0.01);
  const h = dt / sub;
  for (let i = 0; i < sub && !s.crashed; i++) {
    if (f.kind === 'jet') stepJet(f, s, inp, h, sim, clearance);
    else stepHeli(f, s, inp, h, sim, clearance);
  }
  // Soft world boundary: turn the aircraft gently back toward the centre.
  const d = Math.hypot(s.pos.x, s.pos.z + 2500);
  s.outOfBounds = d > WORLD;
}
