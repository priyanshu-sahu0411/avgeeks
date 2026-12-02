'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Rudra from '@/components/models/Rudra';
import SkyEnv from '@/components/scenes/SkyEnv';
import { Terrain } from '@/components/scenes/MissionScene';
import { terrainHeight } from '@/lib/mission';

const smooth = THREE.MathUtils.smoothstep;

// Segment loader: RudraStealth-X unmasks from behind a Himalayan ridge at
// dusk, dips its nose and sweeps low over the camera.
export default function RudraIntroScene({ quality, duration = 6 }) {
  const heli = useRef();
  const start = useRef(null);
  const { camera } = useThree();
  const crest = terrainHeight(0, -90, 'snow');

  useFrame((state) => {
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    const rise = smooth(t, 0.2, 2.6);
    const dash = smooth(t, 2.4, duration + 0.4);
    const y = crest - 14 + rise * 22 + dash * 4;
    const z = -58 - dash * 170;
    if (heli.current) {
      heli.current.position.set(Math.sin(t * 0.7) * 2, y, z);
      heli.current.rotation.set(-0.22 * smooth(t, 2.2, 3.2), 0, Math.sin(t * 0.9) * 0.05, 'YXZ');
    }
    camera.position.set(12, crest - 2, -195);
    const fixed = new THREE.Vector3(0, crest + 4, -90);
    const follow = heli.current ? heli.current.position : fixed;
    camera.lookAt(fixed.lerp(follow, 0.75));
  });

  return (
    <>
      <SkyEnv count={Math.round(quality.clouds * 0.5)} sunElevation={0.035} fogNear={140} fogFar={760} cloudY={110} spread={500} cloudScale={2.5} />
      <Terrain kind="snow" segments={quality.shadows ? 160 : 100} />
      <group ref={heli}>
        <Rudra rpm={1} lights />
      </group>
    </>
  );
}
