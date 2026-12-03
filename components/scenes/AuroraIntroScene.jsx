'use client';

import { Suspense, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Aurora from '@/components/models/Aurora';
import GltfAircraft from '@/components/models/GltfAircraft';
import SkyEnv from '@/components/scenes/SkyEnv';
import { CloudSea } from '@/components/scenes/FlightMissionScene';

const smooth = THREE.MathUtils.smoothstep;

// The four outer slots of the aft bay row on each wing (k = 12..15). The
// Aurora is drawn with 24 fighters so those bays are empty, and these eight
// jets lift out of them and accelerate ahead.
const SLOT_X = [4, 5, 6, 7].map((i) => 19 + i * 14.15);
const LAUNCHES = [];
SLOT_X.forEach((x, i) =>
  [1, -1].forEach((side) => LAUNCHES.push({ x: x * side, z: -4, at: 1.6 + i * 0.45 + (side < 0 ? 0.2 : 0) })),
);

function Launcher({ x, z, at }) {
  const ref = useRef();
  const t0 = useRef(null);
  useFrame((state) => {
    if (t0.current === null) t0.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - t0.current;
    const dt = Math.max(0, t - at);
    const lift = smooth(dt, 0, 0.9) * 9;
    const go = Math.max(0, dt - 0.7);
    if (!ref.current) return;
    ref.current.position.set(x, 3.5 + lift + go * 2, z - go * go * 22);
    ref.current.rotation.set(smooth(dt, 0.5, 1.2) * 0.08, 0, Math.sin(t * 1.3 + x) * 0.03);
  });
  return (
    <group ref={ref} position={[x, 3.5, z]}>
      <Suspense fallback={null}>
        <GltfAircraft id="su57lod" afterburner={0.8} />
      </Suspense>
    </group>
  );
}

// Segment loader: the Aurora X-900 at cruise above the cloud deck, launching
// part of its air wing as the camera tracks back along the left wing.
export default function AuroraIntroScene({ quality, duration = 7 }) {
  const start = useRef(null);
  const timeRef = useRef(0);
  const { camera } = useThree();
  const look = new THREE.Vector3();

  useFrame((state) => {
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    timeRef.current = t;
    const u = smooth(t, 0, duration);
    camera.position.set(-150 - u * 120, 34 + u * 36, -250 + u * 120);
    look.set(-40 - u * 30, 2, -30 - u * 30);
    camera.lookAt(look);
  });

  return (
    <>
      <SkyEnv count={0} sunElevation={0.12} fogNear={700} fogFar={3200} />
      <CloudSea count={Math.max(14, quality.clouds * 2)} scroll={120} timeRef={timeRef} y={-140} />
      <directionalLight position={[-400, 260, -200]} intensity={1.5} color="#ffe2b8" />
      <Aurora mode="cruise" baysOpen fighterCount={24} afterburner={0.4} />
      {LAUNCHES.map((l) => (
        <Launcher key={l.x} {...l} />
      ))}
    </>
  );
}
