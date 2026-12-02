'use client';

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import SkyEnv from '@/components/scenes/SkyEnv';
import { BatteryLayout, BatteryGround, BatteryMissile, SmokeTrail } from '@/components/scenes/ADMissionScene';
import { BATTERY } from '@/lib/adMission';

// Segment loader: an S-400 battery at dusk. The launcher is already up, the
// surveillance radar sweeps, and two missiles cold-launch into the sky.
export default function ADIntroScene({ quality, duration = 6 }) {
  const start = useRef(null);
  const timeRef = useRef(16);
  const { camera } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  const tel = BATTERY.tel[BATTERY.firing];

  useFrame((state) => {
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    // Story time runs from just before the first launch.
    timeRef.current = 15.6 + t * 1.05;
    const u = Math.min(t / duration, 1);
    camera.position.set(tel[0] + 38 - u * 10, 4 + u * 3, tel[2] + 44 - u * 8);
    look.set(tel[0], 10 + 34 * THREE.MathUtils.smoothstep(t, 1.4, 5.5), tel[2] + 4);
    camera.lookAt(look);
  });

  return (
    <>
      <SkyEnv count={Math.round(quality.clouds * 0.5)} sunElevation={0.025} fogNear={400} fogFar={4000} cloudY={700} spread={3000} cloudScale={7} />
      <directionalLight position={[-300, 120, -200]} intensity={1.3} color="#ffa060" />
      <BatteryGround />
      <BatteryLayout timeRef={timeRef} />
      <BatteryMissile i={0} timeRef={timeRef} />
      <BatteryMissile i={1} timeRef={timeRef} />
      <SmokeTrail i={0} timeRef={timeRef} />
      <SmokeTrail i={1} timeRef={timeRef} />
    </>
  );
}
