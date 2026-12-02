'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Meridian from '@/components/models/Meridian';
import SkyEnv from '@/components/scenes/SkyEnv';
import { CloudSea, Contrails } from '@/components/scenes/FlightMissionScene';

// Segment loader: the Meridian NX-750 cruising over a sea of cloud at sunset,
// cabin windows lit, as the camera swings from the nose round to the side.
export default function MeridianIntroScene({ quality, duration = 6 }) {
  const plane = useRef();
  const start = useRef(null);
  const timeRef = useRef(0);
  const { camera } = useThree();
  const look = new THREE.Vector3();

  useFrame((state) => {
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    timeRef.current = t;
    const u = Math.min(t / duration, 1);
    if (plane.current) {
      plane.current.position.set(0, Math.sin(t * 0.8) * 0.4, 0);
      plane.current.rotation.set(0.03, 0, Math.sin(t * 0.5) * 0.02, 'YXZ');
    }
    const a = -0.45 + u * 1.55;
    const r = 120 - u * 20;
    camera.position.set(Math.sin(a) * r - 10, 14 - u * 6, -Math.cos(a) * r);
    look.set(0, 5, 2);
    camera.lookAt(look);
  });

  return (
    <>
      <SkyEnv count={0} sunElevation={0.035} fogNear={500} fogFar={2400} />
      <CloudSea count={Math.max(14, quality.clouds * 2)} scroll={140} timeRef={timeRef} />
      <directionalLight position={[300, 60, 400]} intensity={1.4} color="#ffb070" />
      <group ref={plane}>
        <Meridian variant="pax" gear={0} flaps={0} n1={0.9} windowGlow={1.6} lights />
        <Contrails opacity={0.45} />
      </group>
    </>
  );
}
