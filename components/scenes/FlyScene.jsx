'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import SkyEnv from '@/components/scenes/SkyEnv';
import { Airport } from '@/components/scenes/FlightMissionScene';
import GltfAircraft from '@/components/models/GltfAircraft';
import Aircraft from '@/components/models/Aircraft';
import Rudra from '@/components/models/Rudra';
import GarudLift from '@/components/models/GarudLift';
import Vayu from '@/components/models/Vayu';
import Meridian from '@/components/models/Meridian';
import {
  step,
  spawn,
  attitude,
  groundHeight,
  ringCourse,
  GROUND_TARGETS,
  AIR_TARGETS,
  airTargetPos,
} from '@/lib/fly';
import { launchSound, impactSound, cannonSound } from '@/lib/rotor';

const smooth = THREE.MathUtils.smoothstep;
const UP = new THREE.Vector3(0, 1, 0);

// ---------------- aircraft ----------------

function Model({ f, stateRef, burner }) {
  switch (f.id) {
    case 'su30':
      return <GltfAircraft id="su30" afterburner={burner} />;
    case 'fx31':
      return <Aircraft variant="stealth" weapons={false} afterburner={burner} />;
    case 'meridian':
      return <Meridian stateRef={stateRef} lights />;
    case 'rudra':
      return <Rudra rpm={1} lights />;
    case 'garud':
      return <GarudLift rpm={1} lights />;
    case 'vayu':
      return <Vayu rpm={1} variant={null} lights />;
    default:
      return null;
  }
}

// Measures how far below its origin the model reaches (wheels / skids).
function useClearance(ref, f) {
  const clearance = useRef(f.kind === 'heli' ? 0.1 : 2.5);
  const frames = useRef(0);
  useFrame(() => {
    if (!ref.current || frames.current > 30) return;
    frames.current++;
    const q = ref.current.quaternion.clone();
    const p = ref.current.position.clone();
    ref.current.quaternion.identity();
    ref.current.position.set(0, 0, 0);
    ref.current.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(ref.current, true);
    if (!box.isEmpty()) clearance.current = Math.max(0.05, -box.min.y);
    ref.current.quaternion.copy(q);
    ref.current.position.copy(p);
  });
  return clearance;
}

// ---------------- range objects ----------------

// A diamond that keeps the same size on screen, so far targets stay visible.
function Marker({ color = '#ff4a3a', y = 0, size = 0.028 }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.strokeStyle = '#ffffff';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(32, 6);
    g.lineTo(58, 32);
    g.lineTo(32, 58);
    g.lineTo(6, 32);
    g.closePath();
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    return t;
  }, []);
  return (
    <sprite position={[0, y, 0]} scale={[size, size, 1]}>
      <spriteMaterial map={tex} color={color} sizeAttenuation={false} depthTest={false} transparent toneMapped={false} />
    </sprite>
  );
}

function GroundTarget({ t, deadRef }) {
  const g = useRef();
  useFrame(() => {
    const dead = deadRef.current[t.id];
    if (g.current) g.current.visible = !dead || performance.now() / 1000 - dead < 0.15;
  });
  return (
    <group ref={g} position={[t.x, t.y, t.z]}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[3.6, 1.6, 7]} />
        <meshStandardMaterial color="#6b5a3a" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.4, -0.4]}>
        <boxGeometry args={[2.4, 1, 3]} />
        <meshStandardMaterial color="#5c4d31" />
      </mesh>
      <mesh position={[0, 2.5, -3.6]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 4.5, 8]} />
        <meshStandardMaterial color="#3d3424" />
      </mesh>
      <Marker y={14} />
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[14, 16, 32]} />
        <meshBasicMaterial color="#ff4a3a" transparent opacity={0.7} toneMapped={false} />
      </mesh>
    </group>
  );
}

function AirTarget({ t, deadRef, clock }) {
  const g = useRef();
  const v = useMemo(() => new THREE.Vector3(), []);
  const w = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const dead = deadRef.current[t.id];
    if (!g.current) return;
    g.current.visible = !dead;
    airTargetPos(t, clock.current, v);
    airTargetPos(t, clock.current + 0.2, w);
    g.current.position.copy(v);
    g.current.lookAt(w);
  });
  return (
    <group ref={g}>
      <group scale={3}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.35, 0.35, 4, 10]} />
          <meshStandardMaterial color="#d23c2c" />
        </mesh>
        <mesh position={[0, 0, 0.3]}>
          <boxGeometry args={[4.5, 0.08, 0.9]} />
          <meshStandardMaterial color="#e8e8e0" />
        </mesh>
        <mesh position={[0, 0.6, 1.7]}>
          <boxGeometry args={[0.06, 1, 0.6]} />
          <meshStandardMaterial color="#e8e8e0" />
        </mesh>
      </group>
      <Marker y={10} color="#ff7a3a" />
    </group>
  );
}

function Rings({ course, ringRef }) {
  const refs = useRef([]);
  useFrame((state) => {
    refs.current.forEach((m, i) => {
      if (!m) return;
      const idx = ringRef.current;
      m.visible = i >= idx;
      const next = i === idx;
      m.material.color.set(next ? '#ffd24a' : '#4fc3ff');
      m.material.opacity = next ? 0.75 + Math.sin(state.clock.elapsedTime * 6) * 0.2 : 0.35;
    });
  });
  // Each ring faces the next one along the course.
  const frames = useMemo(
    () =>
      course.map((r, i) => {
        const n = course[(i + 1) % course.length];
        const p = course[(i - 1 + course.length) % course.length];
        const dir = new THREE.Vector3(n.x - p.x, 0, n.z - p.z).normalize();
        return { pos: [r.x, r.y, r.z], yaw: Math.atan2(dir.x, dir.z) };
      }),
    [course],
  );
  const marker = useRef();
  useFrame(() => {
    const r = course[ringRef.current];
    if (!marker.current) return;
    marker.current.visible = !!r;
    if (r) marker.current.position.set(r.x, r.y + r.r * 1.3, r.z);
  });
  return (
    <>
      {frames.map((fr, i) => (
        <mesh key={i} ref={(el) => (refs.current[i] = el)} position={fr.pos} rotation={[0, fr.yaw, 0]}>
          <torusGeometry args={[course[i].r, course[i].r * 0.06, 10, 48]} />
          <meshBasicMaterial color="#4fc3ff" transparent opacity={0.5} toneMapped={false} />
        </mesh>
      ))}
      <group ref={marker}>
        <Marker color="#ffd24a" size={0.035} />
      </group>
    </>
  );
}

// ---------------- weapons ----------------

const MISSILES = 6;
const ROUNDS = 40;

function Booms({ boomsRef }) {
  const tex = useTexture('/textures/cloud.png');
  const refs = useRef([]);
  useFrame(() => {
    const now = performance.now() / 1000;
    refs.current.forEach((s, i) => {
      const b = boomsRef.current[i];
      if (!s) return;
      const dt = b ? now - b.t : 99;
      s.visible = dt < 2.5;
      if (!s.visible) return;
      s.position.copy(b.p);
      s.scale.setScalar(b.size * (1 + 6 * smooth(dt, 0, 0.6)));
      s.material.opacity = 1 - smooth(dt, 0.3, 2.5);
      s.material.color.set(dt < 0.4 ? '#ffd27a' : '#5a4a3a');
    });
  });
  return Array.from({ length: 10 }, (_, i) => (
    <sprite key={i} ref={(el) => (refs.current[i] = el)} visible={false}>
      <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  ));
}

// ---------------- cameras ----------------

function Rig({ f, s, mode, plane }) {
  const { camera, controls } = useThree();
  const look = useRef(new THREE.Vector3());
  const last = useRef(null);
  useFrame((_, dt) => {
    const st = s.current;
    if (!st) return;
    if (mode === 'orbit') {
      if (controls) {
        if (last.current) camera.position.add(st.pos.clone().sub(last.current));
        controls.target.copy(st.pos);
        last.current = st.pos.clone();
      }
      return;
    }
    last.current = null;
    if (mode === 'cockpit') {
      const p = new THREE.Vector3(...f.cockpit).applyQuaternion(st.q).add(st.pos);
      camera.position.copy(p);
      camera.quaternion.copy(st.q);
      return;
    }
    // Chase camera: behind and above, following heading and a little of the pitch.
    const att = attitude(st.q);
    const yawQ = new THREE.Quaternion().setFromAxisAngle(UP, (-att.heading * Math.PI) / 180);
    const off = new THREE.Vector3(...f.chase);
    off.applyAxisAngle(new THREE.Vector3(1, 0, 0), -att.pitch * 0.5);
    off.applyQuaternion(yawQ);
    const want = st.pos.clone().add(off);
    const g = groundHeight(want.x, want.z) + 2;
    if (want.y < g) want.y = g;
    const k = 1 - Math.exp(-dt * 5);
    if (camera.position.distanceTo(want) > 600) camera.position.copy(want);
    camera.position.lerp(want, k);
    const at = new THREE.Vector3(0, f.chase[1] * 0.25, -f.chase[2] * 0.6).applyQuaternion(yawQ).add(st.pos);
    look.current.lerp(at, Math.min(1, k * 1.5));
    camera.up.set(0, 1, 0);
    camera.lookAt(look.current);
  });
  return null;
}

// ---------------- scene ----------------

export default function FlyScene({ f, sim, airborne, challenge, inputRef, camMode, paused, quality, sound, resetKey, burner = 0.3, onHud, onEvent }) {
  const plane = useRef();
  const s = useRef(null);
  const stateRef = useRef({ gear: 1, flaps: 0, spoilers: 0, reverse: 0, n1: 0.2 });
  const clearance = useClearance(plane, f);
  const clock = useRef(0);
  const dead = useRef({});
  const booms = useRef([]);
  const missiles = useRef([]);
  const rounds = useRef([]);
  const ring = useRef(0);
  const prevRingSide = useRef(null);
  const tick = useRef(0);
  const prevFire = useRef(false);
  const ammo = useRef(MISSILES);
  const score = useRef(0);
  const course = useMemo(() => ringCourse(f), [f]);
  const missileMeshes = useRef([]);
  const roundMeshes = useRef([]);
  const lastGun = useRef(0);
  const stats = useRef({ start: 0, done: false });
  const flightTime = useRef(0);

  useEffect(() => {
    s.current = spawn(f, airborne);
    dead.current = {};
    missiles.current = [];
    rounds.current = [];
    ring.current = 0;
    prevRingSide.current = null;
    ammo.current = f.weapons ? MISSILES : 0;
    score.current = 0;
    flightTime.current = 0;
    stats.current = { start: 0, done: false };
  }, [f, airborne, resetKey, challenge]);

  function boom(p, size) {
    booms.current = [...booms.current.slice(-9), { p: p.clone(), t: performance.now() / 1000, size }];
  }

  useFrame((_, delta) => {
    const st = s.current;
    if (!st) return;
    const dt = Math.min(delta, 0.05);
    const inp = inputRef.current.read();
    if (inp.reset) {
      s.current = spawn(f, airborne);
      return;
    }
    if (!paused) {
      clock.current += dt;
      const wasCrashed = st.crashed;
      if (inp.gearToggle && f.gear && !st.onGround) st.gear = st.gear > 0.5 ? 0 : 1;
      if (inp.flapsToggle && f.flaps) st.flaps = st.flaps >= 1 ? 0 : st.flaps >= 0.4 ? 1 : 0.4;
      step(f, st, inp, dt, sim, clearance.current);
      if (!st.crashed && !st.onGround) flightTime.current += dt;
      if (st.crashed && !wasCrashed) {
        boom(st.pos, f.kind === 'heli' ? 18 : f.id === 'meridian' ? 60 : 26);
        if (sound) impactSound(0.8);
        onEvent?.('crash');
      }
      if (st.crashed && st.crashTime > 3) s.current = spawn(f, airborne);

      // Weapons: missiles home on the nearest target ahead; the gun fires straight.
      if (f.weapons && !st.crashed) {
        const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(st.q);
        if (inp.fire && !prevFire.current && ammo.current > 0) {
          let best = null;
          let bestScore = Infinity;
          const tp = new THREE.Vector3();
          const candidates = [
            ...GROUND_TARGETS.map((t) => ({ id: t.id, p: new THREE.Vector3(t.x, t.y + 2, t.z) })),
            ...AIR_TARGETS.map((t) => ({ id: t.id, p: airTargetPos(t, clock.current, tp).clone() })),
          ];
          candidates.forEach((c) => {
            if (dead.current[c.id] || challenge !== 'targets') return;
            const d = c.p.clone().sub(st.pos);
            const dist = d.length();
            const cos = d.normalize().dot(fwd);
            if (cos > 0.85 && dist < 9000 && dist / cos < bestScore) {
              best = c.id;
              bestScore = dist / cos;
            }
          });
          missiles.current.push({
            p: st.pos.clone().add(new THREE.Vector3(0, -1.5, 0).applyQuaternion(st.q)),
            v: st.vel.clone().add(fwd.clone().multiplyScalar(60)),
            target: best,
            t: 0,
          });
          ammo.current--;
          if (sound) launchSound();
        }
        prevFire.current = inp.fire;
        if (inp.gun && clock.current - lastGun.current > 0.07) {
          lastGun.current = clock.current;
          rounds.current.push({ p: st.pos.clone().add(fwd.clone().multiplyScalar(f.kind === 'heli' ? 7 : 9)), v: st.vel.clone().add(fwd.clone().multiplyScalar(900)), t: 0 });
          if (rounds.current.length > ROUNDS) rounds.current.shift();
          if (sound && Math.random() < 0.3) cannonSound(1, 0.05);
        }
      }

      const targetPos = (id) => {
        if (id[0] === 'g') {
          const t = GROUND_TARGETS.find((x) => x.id === id);
          return new THREE.Vector3(t.x, t.y + 2, t.z);
        }
        return airTargetPos(AIR_TARGETS.find((x) => x.id === id), clock.current);
      };
      const hitCheck = (p, radius) => {
        if (challenge !== 'targets') return false;
        for (const t of [...GROUND_TARGETS, ...AIR_TARGETS]) {
          if (dead.current[t.id]) continue;
          if (targetPos(t.id).distanceTo(p) < radius) {
            dead.current[t.id] = performance.now() / 1000;
            score.current++;
            boom(p, 22);
            if (sound) impactSound(1.2);
            onEvent?.('hit');
            return true;
          }
        }
        return false;
      };

      missiles.current = missiles.current.filter((m) => {
        m.t += dt;
        if (m.target && !dead.current[m.target] && m.t > 0.4) {
          const want = targetPos(m.target).sub(m.p).normalize().multiplyScalar(Math.max(m.v.length(), 500));
          m.v.lerp(want, Math.min(1, dt * 3));
        } else m.v.addScaledVector(m.v.clone().normalize(), 250 * dt);
        if (m.v.length() > 900) m.v.setLength(900);
        m.p.addScaledVector(m.v, dt);
        if (hitCheck(m.p, 30)) return false;
        if (m.p.y < groundHeight(m.p.x, m.p.z)) {
          boom(m.p, 12);
          return false;
        }
        return m.t < 12;
      });
      rounds.current = rounds.current.filter((r) => {
        r.t += dt;
        r.v.y -= 9.81 * dt;
        r.p.addScaledVector(r.v, dt);
        if (hitCheck(r.p, 16)) return false;
        return r.t < 2.5 && r.p.y > groundHeight(r.p.x, r.p.z);
      });

      // Rings: pass through the next one (within its radius, crossing its plane).
      if (challenge === 'rings' && ring.current < course.length && !st.crashed) {
        const r = course[ring.current];
        const n = course[(ring.current + 1) % course.length];
        const p = course[(ring.current - 1 + course.length) % course.length];
        const dir = new THREE.Vector3(n.x - p.x, 0, n.z - p.z).normalize();
        const rel = st.pos.clone().sub(new THREE.Vector3(r.x, r.y, r.z));
        const side = Math.sign(rel.dot(dir));
        if (prevRingSide.current === -1 && side === 1 && rel.length() < r.r * 1.15) {
          if (ring.current === 0) stats.current.start = clock.current;
          ring.current++;
          onEvent?.('ring');
          if (ring.current === course.length) {
            stats.current.done = true;
            stats.current.time = clock.current - stats.current.start;
            onEvent?.('course');
          }
        }
        prevRingSide.current = side;
      }
    }

    if (plane.current) {
      plane.current.position.copy(st.pos);
      plane.current.quaternion.copy(st.q);
      plane.current.visible = !st.crashed || st.crashTime < 0.1;
    }
    Object.assign(stateRef.current, { gear: st.gear, flaps: st.flaps, n1: 0.2 + st.throttle * 0.8, spoilers: st.onGround && st.throttle < 0.05 && st.vel.length() > 20 ? 1 : 0 });

    missileMeshes.current.forEach((m, i) => {
      const ms = missiles.current[i];
      if (!m) return;
      m.visible = !!ms;
      if (ms) {
        m.position.copy(ms.p);
        m.lookAt(ms.p.clone().add(ms.v));
      }
    });
    roundMeshes.current.forEach((m, i) => {
      const r = rounds.current[i];
      if (!m) return;
      m.visible = !!r;
      if (r) {
        m.position.copy(r.p);
        m.lookAt(r.p.clone().add(r.v));
      }
    });

    tick.current += delta;
    if (tick.current > 0.1) {
      tick.current = 0;
      const att = attitude(st.q);
      const gh = groundHeight(st.pos.x, st.pos.z);
      onHud?.({
        speed: st.vel.length() * 3.6,
        alt: st.pos.y - clearance.current,
        agl: st.pos.y - clearance.current - gh,
        vs: st.vel.y,
        heading: att.heading,
        pitch: att.pitch,
        roll: att.roll,
        throttle: st.throttle,
        g: st.onGround ? 1 : st.g,
        aoa: st.aoa,
        stall: st.stall,
        gear: st.gear,
        flaps: st.flaps,
        onGround: st.onGround,
        crashed: st.crashed,
        out: st.outOfBounds,
        ammo: ammo.current,
        score: score.current,
        targets: GROUND_TARGETS.length + AIR_TARGETS.length,
        ring: ring.current,
        rings: course.length,
        courseTime: stats.current.done ? stats.current.time : ring.current > 0 ? clock.current - stats.current.start : 0,
        courseDone: stats.current.done,
        flightTime: flightTime.current,
      });
    }
  });

  return (
    <>
      <SkyEnv
        count={Math.round(quality.clouds * 0.9)}
        sunElevation={0.3}
        fogNear={1500}
        fogFar={11000}
        cloudY={1600}
        spread={9000}
        cloudScale={9}
        skyDistance={40000}
        env
        precipBox={90}
      />
      <directionalLight position={[-2000, 3000, 1500]} intensity={1.2} castShadow={false} />
      <Airport runwayX={0} />
      {challenge === 'rings' && <Rings course={course} ringRef={ring} />}
      {challenge === 'targets' &&
        GROUND_TARGETS.map((t) => <GroundTarget key={t.id} t={t} deadRef={dead} />)}
      {challenge === 'targets' && AIR_TARGETS.map((t) => <AirTarget key={t.id} t={t} deadRef={dead} clock={clock} />)}
      <group ref={plane}>
        <Suspense fallback={null}>
          <Model f={f} stateRef={stateRef} burner={burner} />
        </Suspense>
      </group>
      {Array.from({ length: MISSILES }, (_, i) => (
        <group key={i} ref={(el) => (missileMeshes.current[i] = el)} visible={false}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 3.6, 8]} />
            <meshStandardMaterial color="#e8e8e0" />
          </mesh>
          <mesh position={[0, 0, -2.6]} rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.35, 2.2, 8]} />
            <meshBasicMaterial color="#ffd27a" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: ROUNDS }, (_, i) => (
        <mesh key={i} ref={(el) => (roundMeshes.current[i] = el)} visible={false}>
          <boxGeometry args={[0.15, 0.15, 6]} />
          <meshBasicMaterial color="#ffe08a" toneMapped={false} />
        </mesh>
      ))}
      <Booms boomsRef={booms} />
      <Rig f={f} s={s} mode={camMode} plane={plane} />
      {camMode === 'orbit' && <OrbitControls makeDefault enablePan={false} minDistance={10} maxDistance={600} />}
    </>
  );
}
