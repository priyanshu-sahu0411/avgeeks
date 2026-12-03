'use client';

import { Suspense, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import GltfAircraft from '@/components/models/GltfAircraft';
import Aircraft from '@/components/models/Aircraft';
import SkyEnv from '@/components/scenes/SkyEnv';
import { CloudSea } from '@/components/scenes/FlightMissionScene';

const smooth = THREE.MathUtils.smoothstep;
const BREAK_AT = 3.4;

// Segment loader: an Su-30MKI leads the FX-31 Vayu in echelon over a sea of
// cloud at dawn. The camera slides up on the lead's right, then the pair breaks apart,
// lead to the right and wingman to the left, on full afterburner.
function pose(t, side, offset) {
  const dt = Math.max(0, t - BREAK_AT);
  const k = smooth(dt, 0, 0.6);
  const bob = Math.sin(t * 1.4 + side) * 0.3;
  return {
    x: offset[0] + side * dt * dt * 7,
    y: offset[1] + bob + dt * dt * 3.2,
    z: offset[2] - dt * dt * 11,
    yaw: -side * k * 0.45,
    pitch: k * 0.22,
    roll: -side * k * 1.25 + Math.sin(t * 0.8 + side) * 0.03,
    burner: 0.35 + k * 0.65,
  };
}

function Jet({ side, offset, children }) {
  const ref = useRef();
  const t0 = useRef(null);
  useFrame((state) => {
    if (t0.current === null) t0.current = state.clock.elapsedTime;
    const p = pose(state.clock.elapsedTime - t0.current, side, offset);
    if (!ref.current) return;
    ref.current.position.set(p.x, p.y, p.z);
    ref.current.rotation.set(p.pitch, p.yaw, p.roll, 'YXZ');
  });
  return <group ref={ref}>{children}</group>;
}

export default function FighterIntroScene({ quality, duration = 7 }) {
  const start = useRef(null);
  const timeRef = useRef(0);
  const { camera } = useThree();
  const look = useRef(new THREE.Vector3());

  useFrame((state) => {
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    timeRef.current = t;
    // slide from behind-left of the pair to abeam, then hold as they break
    const u = smooth(t, 0, BREAK_AT);
    camera.position.set(24 + u * 20, 6 - u * 3, 52 - u * 40);
    const target = new THREE.Vector3(-6, 0, 4 - smooth(t, BREAK_AT, duration) * 34);
    look.current.lerp(target, t < 0.05 ? 1 : 0.08);
    camera.lookAt(look.current);
  });

  return (
    <>
      <SkyEnv count={0} sunElevation={0.06} fogNear={400} fogFar={2200} />
      <CloudSea count={Math.max(14, quality.clouds * 2)} scroll={220} timeRef={timeRef} />
      <directionalLight position={[-300, 80, 200]} intensity={1.6} color="#ffc48a" />
      <hemisphereLight args={['#cfe3ff', '#2a2018', 0.5]} />
      <Jet side={1} offset={[0, 0, 0]}>
        <Suspense fallback={null}>
          <GltfAircraft id="su30" afterburner={0.6} />
        </Suspense>
      </Jet>
      <Jet side={-1} offset={[-15, -2, 12]}>
        <Aircraft variant="stealth" weapons={false} afterburner={0.6} />
      </Jet>
    </>
  );
}
