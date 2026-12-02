'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import Rudra from '@/components/models/Rudra';
import SkyEnv from '@/components/scenes/SkyEnv';
import { MISSION_LENGTH } from '@/lib/rudra';
import {
  terrainHeight,
  heloPose,
  targetList,
  targetPosition,
  killTimes,
  missileShots,
  missilePosition,
  muzzleWorld,
  bayOpenAmount,
  spentCount,
  phaseIndex,
  MISSILE_FLIGHT,
  CANNON_ROUNDS,
  CANNON_RATE,
  CANNON_TRAVEL,
} from '@/lib/mission';
import { launchSound, impactSound, cannonSound } from '@/lib/rotor';

const smooth = THREE.MathUtils.smoothstep;

// ---------- terrain ----------

export function Terrain({ kind = 'plains', segments = 160, pad = null }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(620, 820, segments, Math.round(segments * 1.3));
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -60);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, terrainHeight(p.getX(i), p.getZ(i), kind, pad));
    g.computeVertexNormals();
    const nr = g.attributes.normal;
    const colors = [];
    const c = new THREE.Color();
    const low = new THREE.Color(kind === 'snow' ? '#6f7478' : '#8a7a55');
    const mid = new THREE.Color(kind === 'snow' ? '#8d9196' : '#5f6a3c');
    const high = new THREE.Color(kind === 'snow' ? '#f3f6fa' : '#7c6f58');
    const rock = new THREE.Color(kind === 'snow' ? '#5b5f66' : '#6d6150');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const y = p.getY(i);
      const n = Math.sin(x * 0.9) * Math.cos(z * 0.7) * 0.05;
      if (kind === 'snow') {
        c.copy(low).lerp(mid, smooth(y, -4, 6)).lerp(high, smooth(y, 4, 18));
      } else {
        c.copy(low).lerp(mid, smooth(y, 0, 8)).lerp(high, smooth(y, 22, 40));
      }
      c.lerp(rock, smooth(1 - nr.getY(i), 0.18, 0.4) * (kind === 'snow' ? 0.85 : 0.5));
      colors.push(c.r + n, c.g + n, c.b + n);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return g;
  }, [kind, segments, pad]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} flatShading />
    </mesh>
  );
}

// ---------- targets ----------

function Tank({ dead }) {
  const col = dead ? '#1d1b18' : '#5b5f3a';
  return (
    <group rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0.6, 0]} castShadow>
        <boxGeometry args={[3.4, 1.0, 6.8]} />
        <meshStandardMaterial color={col} roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 1.4, 0.4]} castShadow>
        <boxGeometry args={[2.3, 0.7, 2.8]} />
        <meshStandardMaterial color={col} roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 1.45, -2.4]} rotation={[Math.PI / 2 + (dead ? 0.25 : 0), 0, 0]}>
        <cylinderGeometry args={[0.1, 0.12, 4.8, 6]} />
        <meshStandardMaterial color={col} />
      </mesh>
      {[1.75, -1.75].map((x) => (
        <mesh key={x} position={[x, 0.35, 0]}>
          <boxGeometry args={[0.5, 0.7, 6.9]} />
          <meshStandardMaterial color="#222" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Radar({ dead, spin }) {
  const col = dead ? '#1d1b18' : '#55603f';
  return (
    <group>
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[2.6, 1.6, 7]} />
        <meshStandardMaterial color={col} flatShading />
      </mesh>
      <group ref={spin} position={[0, 3.0, 1]}>
        <mesh rotation={[0.35, 0, 0]}>
          <boxGeometry args={[4.5, 1.6, 0.15]} />
          <meshStandardMaterial color={dead ? '#222' : '#9aa39a'} />
        </mesh>
      </group>
    </group>
  );
}

function Launcher({ dead }) {
  const col = dead ? '#1d1b18' : '#55603f';
  return (
    <group>
      <mesh position={[0, 1.0, 0]} castShadow>
        <boxGeometry args={[2.8, 1.3, 7]} />
        <meshStandardMaterial color={col} flatShading />
      </mesh>
      {[-0.6, 0.6].map((x) =>
        [0, 1].map((k) => (
          <mesh key={`${x}${k}`} position={[x, 2.3 + k * 0.7, 0.5]} rotation={[0.7, 0, 0]}>
            <boxGeometry args={[0.55, 0.55, 6]} />
            <meshStandardMaterial color={dead ? '#222' : '#6a7356'} />
          </mesh>
        )),
      )}
    </group>
  );
}

function Bunker({ dead }) {
  return (
    <group>
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[5, 1.6, 4]} />
        <meshStandardMaterial color={dead ? '#1d1b18' : '#7d7668'} flatShading />
      </mesh>
      <mesh position={[0, 0.95, -2.02]}>
        <boxGeometry args={[3, 0.3, 0.05]} />
        <meshStandardMaterial color="#050505" />
      </mesh>
      <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.4, 0.45, 6, 14]} />
        <meshStandardMaterial color="#8f8570" flatShading />
      </mesh>
    </group>
  );
}

function Target({ scenario, index, kills, timeRef }) {
  const g = useRef();
  const alive = useRef();
  const wreck = useRef();
  const spin = useRef();
  const spin2 = useRef();
  const kind = scenario.target === 'sam' ? (index === 0 ? 'radar' : 'launcher') : scenario.target;
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = timeRef.current;
    targetPosition(scenario, index, t, kills, v);
    if (g.current) g.current.position.copy(v);
    const dead = t >= (kills[index] ?? Infinity);
    if (alive.current) alive.current.visible = !dead;
    if (wreck.current) wreck.current.visible = dead;
    if (spin.current && !dead) spin.current.rotation.y = t * 2.2;
  });
  const Comp = { tanks: Tank, radar: Radar, launcher: Launcher, bunkers: Bunker }[kind];
  return (
    <group ref={g}>
      <group ref={alive}>
        <Comp dead={false} spin={spin} />
      </group>
      <group ref={wreck} visible={false}>
        <Comp dead spin={spin2} />
      </group>
    </group>
  );
}

// ---------- effects ----------

const FIRE = Array.from({ length: 7 }, (_, i) => ({
  off: [Math.sin(i * 2.4) * 2.2, 1 + (i % 3) * 1.3, Math.cos(i * 1.9) * 2.2],
  size: 0.7 + ((i * 37) % 10) / 14,
  delay: i * 0.045,
}));

function Explosion({ scenario, index, kills, timeRef, big = true }) {
  const g = useRef();
  const light = useRef();
  const fires = useRef([]);
  const puffs = useRef([]);
  const v = useMemo(() => new THREE.Vector3(), []);
  const tk = kills[index];
  useFrame(() => {
    const t = timeRef.current;
    const dt = t - tk;
    if (!g.current) return;
    g.current.visible = dt >= 0;
    if (dt < 0) return;
    targetPosition(scenario, index, t, kills, v);
    g.current.position.copy(v);
    const s = big ? 1 : 0.55;
    fires.current.forEach((m, i) => {
      if (!m) return;
      const f = FIRE[i];
      const d = dt - f.delay;
      m.visible = d > 0 && d < 1.6;
      if (!m.visible) return;
      m.scale.setScalar((1 + 5.5 * smooth(d, 0, 0.45)) * f.size * s);
      m.position.set(f.off[0] * s, (f.off[1] + d * 2.5) * s, f.off[2] * s);
      m.material.opacity = 0.42 * (1 - smooth(d, 0.15, 1.5));
      m.material.color.setHSL(0.08 - 0.05 * smooth(d, 0, 1), 1, 0.5 - 0.22 * smooth(d, 0.2, 1.2));
    });
    puffs.current.forEach((p, i) => {
      if (!p) return;
      const age = (dt * 0.55 + i * 0.29) % 2.4;
      p.position.set(Math.sin(i * 2.1) * 1.5 * s + age * 1.5, (1.5 + age * 8) * s, Math.cos(i * 1.7) * 1.5 * s);
      p.scale.setScalar((1.6 + age * 3) * s);
      p.material.opacity = 0.38 * (1 - age / 2.4) * smooth(dt, 0.3, 1.2) * (1 - smooth(dt, 14, 20));
    });
    if (light.current) light.current.intensity = 900 * Math.exp(-dt * 3.5);
  });
  return (
    <group ref={g} visible={false}>
      {FIRE.map((_, i) => (
        <mesh key={`f${i}`} ref={(el) => (fires.current[i] = el)}>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={`p${i}`} ref={(el) => (puffs.current[i] = el)}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#3a3836" transparent depthWrite={false} roughness={1} flatShading />
        </mesh>
      ))}
      <pointLight ref={light} color="#ff9a3c" distance={120} decay={1.6} position={[0, 6, 0]} />
    </group>
  );
}

const TRAIL = 26;

function Missile({ scenario, shot, n, kills, timeRef }) {
  const head = useRef();
  const flame = useRef();
  const line = useRef();
  const v = useMemo(() => new THREE.Vector3(), []);
  const w = useMemo(() => new THREE.Vector3(), []);
  const trailGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(TRAIL * 3), 3));
    return g;
  }, []);
  useFrame(() => {
    const t = timeRef.current;
    const p = missilePosition(scenario, shot, n, t, kills, v);
    const vis = Boolean(p);
    if (head.current) head.current.visible = vis;
    if (line.current) line.current.visible = t >= shot.t && t <= shot.t + MISSILE_FLIGHT + 1.2;
    if (vis && head.current) {
      head.current.position.copy(p);
      const ahead = missilePosition(scenario, shot, n, Math.min(t + 0.03, shot.t + MISSILE_FLIGHT), kills, w);
      if (ahead && ahead.distanceToSquared(p) > 1e-6) head.current.lookAt(ahead);
      if (flame.current) flame.current.visible = t - shot.t > 0.12;
    }
    // trail: sample earlier positions along the same path
    const end = shot.t + MISSILE_FLIGHT;
    const arr = trailGeo.attributes.position.array;
    for (let k = 0; k < TRAIL; k++) {
      const tk = Math.min(t, end) - k * 0.07;
      const q = tk >= shot.t ? missilePosition(scenario, shot, n, tk, kills, w) : null;
      if (q) {
        arr[k * 3] = q.x;
        arr[k * 3 + 1] = q.y;
        arr[k * 3 + 2] = q.z;
      } else if (k > 0) {
        arr[k * 3] = arr[k * 3 - 3];
        arr[k * 3 + 1] = arr[k * 3 - 2];
        arr[k * 3 + 2] = arr[k * 3 - 1];
      }
    }
    if (line.current) line.current.material.opacity = 0.7 * (1 - smooth(t, end, end + 1.2));
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.computeBoundingSphere();
  });
  return (
    <>
      <group ref={head} visible={false}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 1.8, 8]} />
          <meshStandardMaterial color="#e2e2dc" />
        </mesh>
        <mesh ref={flame} position={[0, 0, -1.3]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.2, 1.2, 8]} />
          <meshBasicMaterial color="#ffd27a" toneMapped={false} />
        </mesh>
      </group>
      <line ref={line} geometry={trailGeo} visible={false}>
        <lineBasicMaterial color="#e8e4dc" transparent opacity={0.7} />
      </line>
    </>
  );
}

function Tracers({ scenario, shot, kills, timeRef }) {
  const refs = useRef([]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const jitter = useMemo(
    () => Array.from({ length: CANNON_ROUNDS }, (_, i) => new THREE.Vector3(Math.sin(i * 12.9) * 2.5, Math.cos(i * 7.3) * 1.2, Math.sin(i * 3.1) * 2.5)),
    [],
  );
  const muzzles = useMemo(
    () => Array.from({ length: CANNON_ROUNDS }, (_, i) => muzzleWorld(shot.t + i * CANNON_RATE, scenario.terrain)),
    [scenario, shot],
  );
  useFrame(() => {
    const t = timeRef.current;
    targetPosition(scenario, shot.target, t, kills, target);
    refs.current.forEach((m, i) => {
      if (!m) return;
      const s = (t - (shot.t + i * CANNON_RATE)) / CANNON_TRAVEL;
      m.visible = s >= 0 && s <= 1;
      if (!m.visible) return;
      const end = target.clone().add(jitter[i]).setY(target.y + 1 + jitter[i].y);
      m.position.copy(muzzles[i]).lerp(end, s);
      m.lookAt(end);
    });
  });
  return Array.from({ length: CANNON_ROUNDS }, (_, i) => (
    <mesh key={i} ref={(el) => (refs.current[i] = el)} visible={false}>
      <boxGeometry args={[0.12, 0.12, 3]} />
      <meshBasicMaterial color="#ffcf5a" toneMapped={false} />
    </mesh>
  ));
}

// ---------- camera ----------

function CameraRig({ scenario, timeRef, mode, kills }) {
  const { camera, controls } = useThree();
  const look = useRef(new THREE.Vector3(0, 30, 0));
  const lastHelo = useRef(null);
  const centroid = useMemo(() => {
    const list = targetList(scenario);
    const v = new THREE.Vector3();
    list.forEach((tg) => v.add(new THREE.Vector3(tg.x, 0, tg.z)));
    v.multiplyScalar(1 / list.length);
    v.y = terrainHeight(v.x, v.z, scenario.terrain);
    return v;
  }, [scenario]);
  const ms = missileShots(scenario);
  const firstShot = scenario.shots[0].t;
  const lastImpact = Math.max(...Object.values(kills));
  useFrame((_, dt) => {
    const t = timeRef.current;
    const p = heloPose(t, scenario.terrain);
    if (mode === 'free') {
      if (controls) {
        if (lastHelo.current) camera.position.add(p.pos.clone().sub(lastHelo.current));
        controls.target.copy(p.pos);
        lastHelo.current = p.pos.clone();
      }
      return;
    }
    lastHelo.current = null;
    const targetCam = mode === 'auto' && t > firstShot + 0.9 && t < lastImpact + 1.8;
    const want = new THREE.Vector3();
    const at = new THREE.Vector3();
    if (targetCam) {
      want.copy(centroid).add(new THREE.Vector3(58, 20, -62));
      at.copy(centroid).lerp(p.pos, ms.length ? 0.22 : 0.15);
    } else {
      const off = new THREE.Vector3(0, 6.5, 24).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw);
      want.copy(p.pos).add(off);
      at.copy(p.pos).add(new THREE.Vector3(0, 1, -14).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw));
    }
    const k = 1 - Math.exp(-dt * (targetCam ? 2.5 : 3.5));
    const jump = camera.position.distanceTo(want) > 150;
    camera.position.lerp(want, jump ? 1 : k);
    look.current.lerp(at, jump ? 1 : k);
    camera.lookAt(look.current);
  });
  return null;
}

// ---------- scene ----------

export default function MissionScene({ scenario, timeRef, playing, rate = 1, camMode = 'auto', quality, sound, onTick, onEnd }) {
  const heli = useRef();
  const kills = useMemo(() => killTimes(scenario), [scenario]);
  const targets = useMemo(() => targetList(scenario), [scenario]);
  const missiles = useMemo(() => missileShots(scenario), [scenario]);
  const cannon = useMemo(() => scenario.shots.filter((s) => s.kind === 'cannon'), [scenario]);
  const tick = useRef(0);
  const hitTimes = useMemo(() => [...new Set(Object.values(kills))], [kills]);
  const live = useRef({ bay: 0, spent: 0 });
  const rudraState = useRef();

  useFrame((_, delta) => {
    const prev = timeRef.current;
    if (playing) timeRef.current = Math.min(MISSION_LENGTH, prev + Math.min(delta, 0.1) * rate);
    const t = timeRef.current;

    if (playing && sound && t > prev) {
      for (const s of scenario.shots) {
        if (prev < s.t && t >= s.t) {
          if (s.kind === 'cannon') cannonSound(CANNON_ROUNDS, CANNON_RATE);
          else launchSound();
        }
      }
      for (const hit of hitTimes) if (prev < hit && t >= hit) impactSound(1.6);
    }

    const p = heloPose(t, scenario.terrain);
    if (heli.current) {
      heli.current.position.copy(p.pos);
      heli.current.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ');
    }
    live.current.bay = bayOpenAmount(scenario, t);
    live.current.spent = spentCount(scenario, t);
    if (rudraState.current) rudraState.current(live.current);

    tick.current += delta;
    if (tick.current > 0.1 || !playing) {
      tick.current = 0;
      onTick?.({
        t,
        phase: phaseIndex(scenario, t),
        agl: p.pos.y - terrainHeight(p.pos.x, p.pos.z, scenario.terrain),
        spd: p.speed * 3.6,
      });
    }
    if (playing && t >= MISSION_LENGTH) onEnd?.();
  });

  const snow = scenario.terrain === 'snow';
  return (
    <>
      <SkyEnv
        count={Math.round(quality.clouds * 0.6)}
        sunElevation={snow ? 0.1 : 0.3}
        fogNear={snow ? 120 : 160}
        fogFar={snow ? 700 : 900}
        cloudY={snow ? 120 : 140}
        spread={500}
        cloudScale={2.5}
        env
      />
      <Terrain kind={scenario.terrain} segments={quality.shadows ? 180 : 110} />
      {targets.map((tg) => (
        <group key={tg.i}>
          <Target scenario={scenario} index={tg.i} kills={kills} timeRef={timeRef} />
          {kills[tg.i] !== undefined && <Explosion scenario={scenario} index={tg.i} kills={kills} timeRef={timeRef} big={scenario.target !== 'bunkers' || tg.i !== 2} />}
        </group>
      ))}
      <group ref={heli}>
        <LiveRudra register={(fn) => (rudraState.current = fn)} />
      </group>
      {missiles.map((s, n) => (
        <Missile key={n} scenario={scenario} shot={s} n={n} kills={kills} timeRef={timeRef} />
      ))}
      {cannon.map((s, i) => (
        <Tracers key={i} scenario={scenario} shot={s} kills={kills} timeRef={timeRef} />
      ))}
      <CameraRig scenario={scenario} timeRef={timeRef} mode={camMode} kills={kills} />
      {camMode === 'free' && <OrbitControls makeDefault enablePan={false} minDistance={12} maxDistance={220} />}
    </>
  );
}

// Rudra re-rendered only when the bay or missile count actually changes.

function LiveRudra({ register }) {
  const [s, setS] = useState({ bay: 0, spent: 0 });
  useEffect(() => {
    register((v) => {
      const bay = v.bay > 0.5 ? 1 : 0;
      setS((cur) => (cur.bay === bay && cur.spent === v.spent ? cur : { bay, spent: v.spent }));
    });
  }, [register]);
  return <Rudra bay={s.bay} spent={s.spent} rpm={1} lights />;
}
