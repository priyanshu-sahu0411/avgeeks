'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import GarudLift from '@/components/models/GarudLift';
import Vayu from '@/components/models/Vayu';
import { Vehicle4x4, Howitzer, CargoNet, Soldier } from '@/components/models/Cargo';
import SkyEnv from '@/components/scenes/SkyEnv';
import { Terrain } from '@/components/scenes/MissionScene';
import { LIFT_LENGTH } from '@/lib/helicopters';
import {
  padOf,
  ground,
  heliPose,
  hatchOpen,
  vehicleState,
  troopState,
  troopStart,
  troopCount,
  departedCount,
  slingState,
  phaseIndex,
  HELI_INFO,
  TOUCHDOWN,
  LIFTOFF,
  RELEASE,
} from '@/lib/liftMission';

const smooth = THREE.MathUtils.smoothstep;

function Helipad({ pad, snow }) {
  return (
    <group position={[pad.x, pad.h + 0.03, pad.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[13, 40]} />
        <meshStandardMaterial color={snow ? '#6d7177' : '#5b5444'} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[11.4, 12, 40]} />
        <meshBasicMaterial color="#f2d64b" />
      </mesh>
      {[
        [-2.2, 0, 0.7, 7],
        [2.2, 0, 0.7, 7],
        [0, 0, 3.7, 0.7],
      ].map(([x, z, w, l]) => (
        <mesh key={`${x}${l}`} position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, l]} />
          <meshBasicMaterial color="#f4f4f0" />
        </mesh>
      ))}
      {/* forward post: tents, sandbags, flag */}
      {[
        [-22, 6],
        [-24, -6],
      ].map(([x, z]) => (
        <mesh key={x + z} position={[x, 1.2, z]} rotation={[0, 0.3, 0]} castShadow>
          <coneGeometry args={[3, 2.4, 4]} />
          <meshStandardMaterial color={snow ? '#d9d8cf' : '#5d6340'} flatShading />
        </mesh>
      ))}
      <mesh position={[20, 0.45, -10]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3, 0.5, 6, 14]} />
        <meshStandardMaterial color="#8f8570" flatShading />
      </mesh>
      <mesh position={[-16, 3, -14]}>
        <cylinderGeometry args={[0.06, 0.06, 6, 6]} />
        <meshStandardMaterial color="#888" />
      </mesh>
      {['#f28c28', '#ffffff', '#138808'].map((c, i) => (
        <mesh key={c} position={[-15.2, 5.6 - i * 0.35, -14]}>
          <planeGeometry args={[1.6, 0.35]} />
          <meshStandardMaterial color={c} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function Downwash({ sc, timeRef }) {
  const ring = useRef();
  const size = sc.heli === 'garud' ? 26 : 13;
  useFrame(() => {
    const p = heliPose(sc, timeRef.current);
    const g = ground(sc, p.pos.x, p.pos.z);
    const agl = p.pos.y - g;
    if (!ring.current) return;
    ring.current.position.set(p.pos.x, g + 0.3, p.pos.z);
    const k = 1 - smooth(agl, 2, sc.heli === 'garud' ? 22 : 14);
    ring.current.material.opacity = 0.45 * k;
    ring.current.visible = k > 0.02;
    ring.current.rotation.z += 0.02;
    ring.current.scale.setScalar(0.8 + 0.3 * k);
  });
  return (
    <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[size * 0.35, size, 40, 1]} />
      <meshBasicMaterial color={sc.terrain === 'snow' ? '#ffffff' : '#c8b48a'} transparent depthWrite={false} />
    </mesh>
  );
}

function Trooper({ sc, i, timeRef }) {
  const g = useRef();
  const body = useRef();
  useFrame(() => {
    const t = timeRef.current;
    const s = troopState(sc, t, i);
    if (!g.current) return;
    // Vayu draws seated troops in the cabin until each one leaves.
    g.current.visible = sc.heli === 'garud' || t >= troopStart(sc, i);
    g.current.position.copy(s.pos);
    g.current.rotation.y = s.heading;
    if (body.current) {
      body.current.position.y = s.moving ? Math.abs(Math.sin(t * 9 + i)) * 0.08 : 0;
      body.current.scale.y = s.arrived ? 0.72 : 1;
    }
  });
  return (
    <group ref={g}>
      <group ref={body}>
        <Soldier />
      </group>
    </group>
  );
}

function Vehicle({ sc, timeRef }) {
  const g = useRef();
  useFrame(() => {
    const s = vehicleState(sc, timeRef.current);
    if (!g.current || !s) return;
    g.current.position.copy(s.pos);
    g.current.rotation.y = s.heading;
  });
  return (
    <group ref={g}>
      <Vehicle4x4 />
    </group>
  );
}

function Sling({ sc, timeRef }) {
  const load = useRef();
  const line = useRef();
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
    return g;
  }, []);
  const loadH = sc.load === 'artillery' ? 1.8 : 1.5;
  useFrame(() => {
    const t = timeRef.current;
    const s = slingState(sc, t);
    if (!s) return;
    if (load.current) {
      load.current.position.copy(s.load);
      load.current.rotation.y = s.yaw;
    }
    const a = geo.attributes.position.array;
    a[0] = s.hook.x;
    a[1] = s.hook.y;
    a[2] = s.hook.z;
    if (s.attached) {
      a[3] = s.load.x;
      a[4] = s.load.y + loadH;
      a[5] = s.load.z;
    } else {
      const dangle = 3 * (1 - smooth(t, RELEASE, RELEASE + 3));
      a[3] = s.hook.x;
      a[4] = s.hook.y - dangle;
      a[5] = s.hook.z;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeBoundingSphere();
  });
  return (
    <>
      <group ref={load}>{sc.load === 'artillery' ? <Howitzer /> : <CargoNet />}</group>
      <line geometry={geo}>
        <lineBasicMaterial color="#1a1a1a" />
      </line>
    </>
  );
}

function LiveHeli({ sc, register }) {
  const [s, setS] = useState({ hatch: 0, from: 0 });
  useEffect(() => {
    register((v) => setS((cur) => (cur.hatch === v.hatch && cur.from === v.from ? cur : v)));
  }, [register]);
  if (sc.heli === 'garud') return <GarudLift ramp={s.hatch} rpm={1} cargo={null} />;
  return (
    <Vayu
      doors={s.hatch}
      rpm={1}
      variant={sc.mode === 'sling' ? 'utility' : 'troops'}
      seatFrom={s.from}
      seatTo={sc.troops || 0}
    />
  );
}

function Rig({ sc, timeRef, mode }) {
  const { camera, controls } = useThree();
  const look = useRef(new THREE.Vector3());
  const last = useRef(null);
  const info = HELI_INFO[sc.heli];
  const pad = padOf(sc);
  const holdEnd = sc.mode === 'sling' ? RELEASE + 1.8 : LIFTOFF + 1.2;
  useFrame((_, dt) => {
    const t = timeRef.current;
    const p = heliPose(sc, t);
    if (mode === 'free') {
      if (controls) {
        if (last.current) camera.position.add(p.pos.clone().sub(last.current));
        controls.target.copy(p.pos);
        last.current = p.pos.clone();
      }
      return;
    }
    last.current = null;
    const orbit = mode === 'auto' && t > TOUCHDOWN - 1.6 && t < holdEnd;
    const want = new THREE.Vector3();
    const at = new THREE.Vector3();
    if (orbit) {
      const a = (sc.heli === 'garud' ? 0.25 : 1.15) + (t - TOUCHDOWN) * 0.05;
      const sl = sc.mode === 'sling' ? sc.cable : 0;
      const R = info.orbit * (sl ? 1.35 : 1);
      want.set(pad.x + Math.sin(a) * R, pad.h + info.camH + sl * 0.5, pad.z + Math.cos(a) * R);
      at.set(pad.x, pad.h + 2 + sl * 0.55, pad.z + (sc.heli === 'garud' && !sl ? 6 : 0));
    } else {
      const sl = sc.mode === 'sling' ? sc.cable : 0;
      const off = new THREE.Vector3(info.chase[0], info.chase[1] + sl * 0.3, info.chase[2] + sl * 1.2);
      want.copy(p.pos).add(off.applyAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw));
      at.copy(p.pos).add(new THREE.Vector3(0, sl ? -sl * 0.5 : 1, sl ? -6 : -16).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw));
    }
    const g = ground(sc, want.x, want.z) + 3;
    if (want.y < g) want.y = g;
    const k = 1 - Math.exp(-dt * 2.8);
    const jump = camera.position.distanceTo(want) > 200;
    camera.position.lerp(want, jump ? 1 : k);
    look.current.lerp(at, jump ? 1 : k);
    camera.lookAt(look.current);
  });
  return null;
}

export default function LiftMissionScene({ scenario: sc, timeRef, playing, rate = 1, camMode = 'auto', quality, onTick, onEnd }) {
  const heli = useRef();
  const tick = useRef(0);
  const liveSet = useRef();
  const pad = padOf(sc);
  const troops = useMemo(() => Array.from({ length: troopCount(sc) }, (_, i) => i), [sc]);

  useFrame((_, delta) => {
    if (playing) timeRef.current = Math.min(LIFT_LENGTH, timeRef.current + Math.min(delta, 0.1) * rate);
    const t = timeRef.current;
    const p = heliPose(sc, t);
    if (heli.current) {
      heli.current.position.copy(p.pos);
      heli.current.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ');
    }
    liveSet.current?.({ hatch: hatchOpen(sc, t) > 0.5 ? 1 : 0, from: departedCount(sc, t) });
    tick.current += delta;
    if (tick.current > 0.1 || !playing) {
      tick.current = 0;
      onTick?.({ t, phase: phaseIndex(sc, t), agl: p.pos.y - ground(sc, p.pos.x, p.pos.z), spd: p.speed * 3.6 });
    }
    if (playing && t >= LIFT_LENGTH) onEnd?.();
  });

  const snow = sc.terrain === 'snow';
  return (
    <>
      <SkyEnv
        count={Math.round(quality.clouds * 0.6)}
        sunElevation={snow ? 0.12 : 0.3}
        fogNear={snow ? 140 : 170}
        fogFar={snow ? 760 : 900}
        cloudY={snow ? 120 : 140}
        spread={500}
        cloudScale={2.5}
        env
      />
      <Terrain kind={sc.terrain} segments={quality.shadows ? 180 : 110} pad={pad} />
      <Helipad pad={pad} snow={snow} />
      <group ref={heli}>
        <LiveHeli sc={sc} register={(fn) => (liveSet.current = fn)} />
      </group>
      <Downwash sc={sc} timeRef={timeRef} />
      {sc.cargo === 'vehicle' && <Vehicle sc={sc} timeRef={timeRef} />}
      {troops.map((i) => (
        <Trooper key={i} sc={sc} i={i} timeRef={timeRef} />
      ))}
      {sc.mode === 'sling' && <Sling sc={sc} timeRef={timeRef} />}
      <Rig sc={sc} timeRef={timeRef} mode={camMode} />
      {camMode === 'free' && <OrbitControls makeDefault enablePan={false} minDistance={10} maxDistance={260} />}
    </>
  );
}
