'use client';

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import SkyEnv from '@/components/scenes/SkyEnv';
import { IndiaMap, NetworkSites, TrishulDome, Satellites, TrishulSites, satPosition } from '@/components/scenes/IndiaMapScene';
import { S400Launcher, SurveillanceRadar, FireControlRadar, CommandPost, SAM } from '@/components/models/ADSystems';
import { AD_LENGTH } from '@/lib/airDefence';
import {
  threatPosition,
  threatAlive,
  threatHeading,
  shotPosition,
  shotKill,
  layerColor,
  phaseIndex,
  mapStats,
  mapCamera,
  BATTERY,
  batteryTarget,
  batteryMissile,
  telElevation,
  batteryStats,
} from '@/lib/adMission';
import { launchSound, impactSound } from '@/lib/rotor';

const smooth = THREE.MathUtils.smoothstep;
const ALL_CURRENT = { long: true, medium: true, short: true, cuas: true };
const ALL_TRISHUL = { exo: true, high: true, upper: true, mid: true, low: true };

// ---------------- shared effects ----------------

const TRAIL_N = 48;

function useTrail() {
  return useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(TRAIL_N * 3), 3));
    g.setDrawRange(0, 0);
    return g;
  }, []);
}

function fillTrail(geo, sample, from, to) {
  const a = geo.attributes.position.array;
  const v = new THREE.Vector3();
  if (to <= from) {
    geo.setDrawRange(0, 0);
    return;
  }
  for (let i = 0; i < TRAIL_N; i++) {
    sample(from + ((to - from) * i) / (TRAIL_N - 1), v);
    a[i * 3] = v.x;
    a[i * 3 + 1] = v.y;
    a[i * 3 + 2] = v.z;
  }
  geo.attributes.position.needsUpdate = true;
  geo.setDrawRange(0, TRAIL_N);
  geo.computeBoundingSphere();
}

// Flash, fireball and shock ring at an intercept point.
const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const a = i * 2.39996;
  const y = 1 - (i / 13) * 2;
  const r = Math.sqrt(1 - y * y);
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
});

function Blast({ at, timeRef, t0, size = 1, color = '#ff8a2a', smoke = false }) {
  const g = useRef();
  const ball = useRef();
  const core = useRef();
  const ring = useRef();
  const puffs = useRef([]);
  const sparks = useRef([]);
  const tex = useTexture('/textures/cloud.png');
  useFrame(() => {
    const dt = timeRef.current - t0;
    if (!g.current) return;
    g.current.visible = dt >= 0 && dt < (smoke ? 6 : 3.5);
    if (!g.current.visible) return;
    g.current.position.copy(at);
    const s = size * (1.2 + 7 * smooth(dt, 0, 0.6));
    ball.current.scale.setScalar(s);
    ball.current.material.opacity = 1 - smooth(dt, 0.3, 2.4);
    core.current.scale.setScalar(size * (0.3 + 1.1 * smooth(dt, 0, 0.25)));
    core.current.material.opacity = 1 - smooth(dt, 0.1, 0.8);
    ring.current.scale.setScalar(size * (1 + dt * 6));
    ring.current.material.opacity = 0.7 * (1 - smooth(dt, 0, 1.8));
    sparks.current.forEach((m, i) => {
      if (!m) return;
      m.position.copy(SPARKS[i]).multiplyScalar(size * (1 + dt * 9));
      m.position.y -= dt * dt * size * 1.2;
      m.material.opacity = 1 - smooth(dt, 0.4, 2.4);
    });
    puffs.current.forEach((p, i) => {
      if (!p) return;
      const d = SPARKS[i * 2];
      const grow = smooth(dt, 0.2, 5);
      p.position.set(d.x * size * 1.6 * grow, d.y * size * grow + dt * size * 0.3, d.z * size * 1.6 * grow);
      p.scale.setScalar(size * (2.5 + 4 * grow));
      p.material.opacity = 0.55 * smooth(dt, 0.3, 1.0) * (1 - smooth(dt, 3.5, 6));
    });
  });
  return (
    <group ref={g} visible={false}>
      {smoke &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <sprite key={i} ref={(el) => (puffs.current[i] = el)}>
            <spriteMaterial map={tex} color="#4a4541" transparent depthWrite={false} opacity={0} />
          </sprite>
        ))}
      <sprite ref={ball}>
        <spriteMaterial map={tex} color={color} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      <mesh ref={core}>
        <icosahedronGeometry args={[1, 2]} />
        <meshBasicMaterial color="#fff6d8" transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {SPARKS.map((_, i) => (
        <mesh key={i} ref={(el) => (sparks.current[i] = el)}>
          <sphereGeometry args={[size * 0.12, 6, 4]} />
          <meshBasicMaterial color="#ffd27a" transparent toneMapped={false} />
        </mesh>
      ))}
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.85, 1, 48]} />
        <meshBasicMaterial color="#fff2c4" transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------------- map mission ----------------

function ThreatIcon({ kind }) {
  const red = { color: '#ff4040', toneMapped: false };
  if (kind === 'drone')
    return (
      <group>
        {[0, 1].map((k) => (
          <mesh key={k} rotation={[0, Math.PI / 4 + (k * Math.PI) / 2, 0]}>
            <boxGeometry args={[2.2, 0.2, 0.35]} />
            <meshBasicMaterial {...red} />
          </mesh>
        ))}
      </group>
    );
  if (kind === 'cruise')
    return (
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.5, 3, 8]} />
        <meshBasicMaterial {...red} />
      </mesh>
    );
  if (kind === 'ballistic' || kind === 'hgv')
    return (
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[1.2, 5, 10]} />
        <meshBasicMaterial color="#ff6a3a" toneMapped={false} />
      </mesh>
    );
  // aircraft / AEW&C: delta silhouette
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <shapeGeometry args={[new THREE.Shape([new THREE.Vector2(0, 3), new THREE.Vector2(2.6, -2), new THREE.Vector2(0, -1.2), new THREE.Vector2(-2.6, -2)])]} />
        <meshBasicMaterial {...red} side={THREE.DoubleSide} />
      </mesh>
      {kind === 'awacs' && (
        <mesh position={[0, 0.8, -0.3]}>
          <cylinderGeometry args={[1.5, 1.5, 0.3, 20]} />
          <meshBasicMaterial color="#ffb0b0" toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

function Threat({ th, timeRef, icon = 1 }) {
  const g = useRef();
  const trail = useTrail();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = timeRef.current;
    const alive = threatAlive(th, t);
    if (g.current) {
      g.current.visible = alive;
      if (alive) {
        g.current.position.copy(threatPosition(th, t, v));
        g.current.rotation.y = threatHeading(th, t);
      }
    }
    const len = th.kind === 'drone' ? 4 : th.kind === 'awacs' ? 0 : 8;
    fillTrail(trail, (tt, out) => threatPosition(th, tt, out), Math.max(th.t0, Math.min(t, th.kill) - len), Math.min(t, th.kill));
  });
  return (
    <>
      <group ref={g} visible={false} scale={icon}>
        <ThreatIcon kind={th.kind} />
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.6, 3, 24]} />
          <meshBasicMaterial color="#ff4040" transparent opacity={0.6} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      </group>
      <line geometry={trail}>
        <lineBasicMaterial color="#ff7a5a" transparent opacity={0.6} />
      </line>
    </>
  );
}

function Shot({ m, shot, timeRef, icon = 1 }) {
  const head = useRef();
  const trail = useTrail();
  const mat = useRef();
  const kill = shotKill(m, shot);
  const color = layerColor(shot.layer);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = timeRef.current;
    const flying = t >= shot.t && t < kill;
    if (head.current) {
      head.current.visible = flying;
      if (flying) head.current.position.copy(shotPosition(m, shot, t, v));
    }
    fillTrail(trail, (tt, out) => shotPosition(m, shot, tt, out), shot.t, Math.min(t, kill));
    if (mat.current) mat.current.opacity = 0.9 * (1 - smooth(t, kill + 1, kill + 4));
  });
  const at = useMemo(() => shotPosition(m, shot, kill), [m, shot, kill]);
  return (
    <>
      <mesh ref={head} visible={false} scale={icon}>
        <sphereGeometry args={[0.8, 10, 8]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
      <line geometry={trail}>
        <lineBasicMaterial ref={mat} color={color} transparent opacity={0.9} toneMapped={false} />
      </line>
      <Blast at={at} timeRef={timeRef} t0={kill} size={shot.layer === 'exo' || shot.layer === 'high' ? 3 : 1.6} />
    </>
  );
}

function MapRig({ m, timeRef, mode }) {
  const { camera } = useThree();
  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const cur = useRef(null);
  useFrame((_, dt) => {
    if (mode === 'free') return;
    mapCamera(m, timeRef.current, pos, look);
    if (mode === 'top') {
      pos.set(look.x, m.focus.dist * 1.6, look.z + 20);
    }
    const k = 1 - Math.exp(-dt * 2.5);
    if (!cur.current || camera.position.distanceTo(pos) > 400) {
      camera.position.copy(pos);
      cur.current = look.clone();
    }
    camera.position.lerp(pos, k);
    cur.current.lerp(look, k);
    camera.lookAt(cur.current);
  });
  return null;
}

function SpaceWatch({ timeRef }) {
  // Satellite beams flare when they spot the launch.
  const ref = useRef();
  const a = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!ref.current) return;
    const t = timeRef.current;
    ref.current.visible = t > 2 && t < 9;
    satPosition(0, t, a);
    ref.current.position.copy(a);
    ref.current.material.opacity = 0.5 * Math.abs(Math.sin(t * 6));
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[6, 16, 12]} />
      <meshBasicMaterial color="#9ff0ff" transparent toneMapped={false} />
    </mesh>
  );
}

function MapMission({ m, timeRef, camMode }) {
  const trishul = m.tab === 'trishul';
  return (
    <>
      <color attach="background" args={['#020910']} />
      <fog attach="fog" args={['#020910', 500, 1400]} />
      <hemisphereLight args={['#9fd4ff', '#06121c', 0.9]} />
      <directionalLight position={[120, 300, 160]} intensity={1.4} />
      <IndiaMap dim={0.8} />
      {trishul ? (
        <>
          <TrishulDome layersOn={ALL_TRISHUL} strength={0.45} />
          <TrishulSites />
          <Satellites timeRef={timeRef} />
          {m.id === 'hgv' && <SpaceWatch timeRef={timeRef} />}
        </>
      ) : (
        <NetworkSites layersOn={ALL_CURRENT} labels={false} subtle />
      )}
      {m.threats.map((th) => (
        <Threat key={th.id} th={th} timeRef={timeRef} icon={trishul ? 2.2 : 1} />
      ))}
      {m.shots.map((s, i) => (
        <Shot key={i} m={m} shot={s} timeRef={timeRef} icon={trishul ? 2.2 : 1} />
      ))}
      <MapRig m={m} timeRef={timeRef} mode={camMode} />
      {camMode === 'free' && <OrbitControls makeDefault enablePan={false} minDistance={40} maxDistance={700} maxPolarAngle={Math.PI * 0.48} />}
    </>
  );
}

// ---------------- S-400 battery engagement ----------------

function HostileJet() {
  return (
    <group scale={6}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.6, 7, 8]} />
        <meshStandardMaterial color="#5a5e66" />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -1]}>
        <shapeGeometry args={[new THREE.Shape([new THREE.Vector2(0, 2), new THREE.Vector2(4, -2), new THREE.Vector2(-4, -2)])]} />
        <meshStandardMaterial color="#5a5e66" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1, -2.6]}>
        <boxGeometry args={[0.1, 2, 1.4]} />
        <meshStandardMaterial color="#4a4e56" />
      </mesh>
    </group>
  );
}

const PUFFS = 70;

export function SmokeTrail({ i, timeRef }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(PUFFS * 3), 3));
    return g;
  }, []);
  const tex = useTexture('/textures/cloud.png');
  const mat = useRef();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = timeRef.current;
    const t0 = BATTERY.launches[i] + 0.9;
    const end = Math.min(t, BATTERY.hit + (i ? 0.25 : 0));
    const a = geo.attributes.position.array;
    let n = 0;
    for (let k = 0; k < PUFFS; k++) {
      const tk = t0 + k * 0.11;
      if (tk > end) break;
      batteryMissile(i, tk, v);
      a[n * 3] = v.x;
      a[n * 3 + 1] = v.y + (t - tk) * 1.5;
      a[n * 3 + 2] = v.z;
      n++;
    }
    geo.setDrawRange(0, n);
    geo.attributes.position.needsUpdate = true;
    geo.computeBoundingSphere();
    if (mat.current) mat.current.opacity = 0.75 * (1 - smooth(t, 27, 30));
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial ref={mat} map={tex} color="#f4f1ea" size={26} sizeAttenuation transparent depthWrite={false} opacity={0.75} />
    </points>
  );
}

export function BatteryMissile({ i, timeRef }) {
  const g = useRef();
  const v = useMemo(() => new THREE.Vector3(), []);
  const w = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = timeRef.current;
    const hit = BATTERY.hit + (i ? 0.25 : 0);
    const on = t >= BATTERY.launches[i] && t < hit;
    g.current.visible = on;
    if (!on) return;
    batteryMissile(i, t, v);
    batteryMissile(i, t + 0.05, w);
    g.current.position.copy(v);
    g.current.lookAt(w);
  });
  return (
    <group ref={g} visible={false}>
      <group rotation={[0, Math.PI, 0]}>
        <SAM />
      </group>
    </group>
  );
}

export function BatteryLayout({ timeRef = null, highlight = null, spin = 1 }) {
  const elev = useRef(0);
  const aim = useRef(0);
  useFrame(() => {
    if (!timeRef) return;
    const t = timeRef.current;
    elev.current = telElevation(t);
    const tg = batteryTarget(t);
    aim.current = t > 10 ? Math.atan2(-(tg.x - BATTERY.fcr[0]), -(tg.z - BATTERY.fcr[2])) : 0;
  });
  const on = (id) => highlight === id;
  return (
    <group>
      <group position={BATTERY.radar}>
        <SurveillanceRadar spin={spin} glow={on('radar')} />
      </group>
      <group position={BATTERY.command} rotation={[0, 0.4, 0]}>
        <CommandPost glow={on('command')} />
      </group>
      <group position={BATTERY.fcr}>
        <FireControlRadar aimRef={timeRef ? aim : null} aim={-0.5} glow={on('fcr')} />
      </group>
      {BATTERY.tel.map((p, k) => (
        <group key={k} position={p}>
          <S400Launcher
            elevationRef={timeRef && k === BATTERY.firing ? elev : null}
            elevation={timeRef ? 0 : k === BATTERY.firing ? 1 : 0.15}
            glow={on('launcher')}
          />
        </group>
      ))}
    </group>
  );
}

export function BatteryGround({ size = 6000 }) {
  const hills = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const r = 1800 + ((i * 731) % 900);
        return { p: [Math.cos(a) * r, Math.sin(a) * r], h: 140 + ((i * 97) % 220), w: 500 + ((i * 313) % 400) };
      }),
    [],
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color="#6b6a48" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -8]} receiveShadow>
        <circleGeometry args={[85, 48]} />
        <meshStandardMaterial color="#7d7656" roughness={1} />
      </mesh>
      {hills.map((h, i) => (
        <mesh key={i} position={[h.p[0], h.h / 2 - 5, h.p[1]]}>
          <coneGeometry args={[h.w, h.h, 7]} />
          <meshStandardMaterial color="#6e7357" roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function BatteryRig({ timeRef, mode }) {
  const { camera } = useThree();
  const look = useRef(new THREE.Vector3());
  const v = useMemo(() => new THREE.Vector3(), []);
  const w = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    if (mode === 'free') return;
    const t = timeRef.current;
    const want = new THREE.Vector3();
    const at = new THREE.Vector3();
    const tel = BATTERY.tel[BATTERY.firing];
    if (mode === 'chase' || (t >= 19.5 && t < BATTERY.hit)) {
      batteryMissile(0, Math.max(t, 19.5), v);
      batteryMissile(0, Math.max(t, 19.5) - 0.4, w);
      const back = v.clone().sub(w).normalize();
      want.copy(v).addScaledVector(back, -34).add(new THREE.Vector3(7, 5, 0));
      at.copy(batteryTarget(t));
    } else if (t < 5) {
      const a = 1.2 + t * 0.12;
      want.set(Math.sin(a) * 58, 20, Math.cos(a) * 58);
      at.set(0, 6, 0);
    } else if (t < 8) {
      want.set(70, 55, 80);
      at.set(-6, 0, -10);
    } else if (t < 11) {
      want.set(BATTERY.command[0] - 22, 9, BATTERY.command[2] + 18);
      at.set(BATTERY.command[0], 4, BATTERY.command[2]);
    } else if (t < 14) {
      want.set(BATTERY.fcr[0] + 22, 10, BATTERY.fcr[2] + 18);
      at.set(BATTERY.fcr[0], 6, BATTERY.fcr[2]);
    } else if (t < 19.5) {
      want.set(tel[0] + 30, 6, tel[2] + 26);
      at.set(tel[0], 8 + smooth(t, 16.5, 19.5) * 30, tel[2] + 4);
    } else {
      const h = batteryTarget(BATTERY.hit);
      want.copy(h).add(new THREE.Vector3(-260, -60, 320));
      at.copy(h);
    }
    const k = 1 - Math.exp(-dt * 3);
    const jump = camera.position.distanceTo(want) > 500;
    camera.position.lerp(want, jump ? 1 : k);
    look.current.lerp(at, jump ? 1 : k * 1.5);
    camera.lookAt(look.current);
  });
  return null;
}

function BatteryTargetJet({ timeRef }) {
  const g = useRef();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const t = timeRef.current;
    g.current.visible = t >= 4 && t < BATTERY.hit;
    batteryTarget(t, v);
    g.current.position.copy(v);
    const e = batteryTarget(t + 0.5);
    g.current.lookAt(e);
  });
  return (
    <group ref={g} visible={false}>
      <HostileJet />
    </group>
  );
}

function BatteryMission({ timeRef, camMode, quality }) {
  const hit = useMemo(() => batteryTarget(BATTERY.hit), []);
  return (
    <>
      <SkyEnv count={Math.round(quality.clouds * 0.6)} sunElevation={0.1} fogNear={600} fogFar={7000} cloudY={900} spread={4000} cloudScale={8} skyDistance={30000} env precipBox={90} />
      <directionalLight position={[-300, 400, 200]} intensity={1.6} castShadow={quality.shadows} />
      <BatteryGround />
      <BatteryLayout timeRef={timeRef} />
      <BatteryMissile i={0} timeRef={timeRef} />
      <BatteryMissile i={1} timeRef={timeRef} />
      <SmokeTrail i={0} timeRef={timeRef} />
      <SmokeTrail i={1} timeRef={timeRef} />
      <BatteryTargetJet timeRef={timeRef} />
      <Blast at={hit} timeRef={timeRef} t0={BATTERY.hit} size={16} smoke />
      <BatteryRig timeRef={timeRef} mode={camMode} />
      {camMode === 'free' && <OrbitControls makeDefault enablePan={false} minDistance={20} maxDistance={900} target={[0, 6, -10]} />}
    </>
  );
}

// ---------------- scene ----------------

export default function ADMissionScene({ mission: m, timeRef, playing, rate = 1, camMode = 'auto', quality, sound, onTick, onEnd }) {
  const tick = useRef(0);
  const prev = useRef(timeRef.current);
  const events = useMemo(() => {
    if (m.kind === 'battery') return { launches: BATTERY.launches, hits: [BATTERY.hit] };
    return { launches: m.shots.map((s) => s.t), hits: m.threats.map((th) => th.kill) };
  }, [m]);

  useFrame((_, delta) => {
    if (playing) timeRef.current = Math.min(AD_LENGTH, timeRef.current + Math.min(delta, 0.1) * rate);
    const t = timeRef.current;
    if (sound && playing) {
      events.launches.forEach((l) => prev.current < l && t >= l && launchSound());
      events.hits.forEach((h) => prev.current < h && t >= h && impactSound(m.kind === 'battery' ? 1.4 : 2.2));
    }
    prev.current = t;
    tick.current += delta;
    if (tick.current > 0.1 || !playing) {
      tick.current = 0;
      onTick?.({ t, phase: phaseIndex(m, t), stats: m.kind === 'battery' ? batteryStats(t) : mapStats(m, t) });
    }
    if (playing && t >= AD_LENGTH) onEnd?.();
  });

  return m.kind === 'battery' ? (
    <BatteryMission timeRef={timeRef} camMode={camMode} quality={quality} />
  ) : (
    <MapMission m={m} timeRef={timeRef} camMode={camMode} />
  );
}
