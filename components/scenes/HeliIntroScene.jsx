'use client';

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import GarudLift from '@/components/models/GarudLift';
import Vayu from '@/components/models/Vayu';
import { Howitzer } from '@/components/models/Cargo';
import SkyEnv from '@/components/scenes/SkyEnv';
import { Terrain } from '@/components/scenes/MissionScene';
import { terrainHeight } from '@/lib/mission';

// Segment loader: at sunrise a GarudLift-X carries an M777 howitzer across a
// Himalayan pass, with a Vayu-LT escorting behind.
export default function HeliIntroScene({ quality, duration = 6 }) {
  const garud = useRef();
  const gun = useRef();
  const vayu = useRef();
  const start = useRef(null);
  const { camera } = useThree();
  const crest = terrainHeight(0, -90, 'snow');
  const cable = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3));
    return g;
  }, []);

  useFrame((state) => {
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = state.clock.elapsedTime - start.current;
    const u = t / duration;
    const gx = -160 + 250 * u;
    const gy = crest + 26;
    if (garud.current) {
      garud.current.position.set(gx, gy, -150);
      garud.current.rotation.set(-0.06, -Math.PI / 2, Math.sin(t * 0.6) * 0.02, 'YXZ');
    }
    const hook = new THREE.Vector3(gx + 1.0, gy + 0.75, -150);
    const swing = Math.sin(t * 1.4) * 0.8;
    const gp = new THREE.Vector3(hook.x - 1.5 + swing, hook.y - 12 - 1.8, -150 + swing * 0.3);
    if (gun.current) {
      gun.current.position.copy(gp);
      gun.current.rotation.y = -Math.PI / 2;
    }
    const a = cable.attributes.position.array;
    a.set([hook.x, hook.y, hook.z, gp.x, gp.y + 1.8, gp.z]);
    cable.attributes.position.needsUpdate = true;
    if (vayu.current) {
      vayu.current.position.set(gx - 55 + Math.sin(t) * 3, gy + 14 + Math.sin(t * 0.8) * 2, -118);
      vayu.current.rotation.set(-0.12, -Math.PI / 2, Math.sin(t * 0.7) * 0.06, 'YXZ');
    }
    camera.position.set(-20, crest + 9, -82);
    const look = new THREE.Vector3(gx * 0.55, gy - 4, -150);
    camera.lookAt(look);
  });

  return (
    <>
      <SkyEnv count={Math.round(quality.clouds * 0.5)} sunElevation={0.06} fogNear={160} fogFar={800} cloudY={110} spread={500} cloudScale={2.5} />
      <Terrain kind="snow" segments={quality.shadows ? 160 : 100} />
      <group ref={garud}>
        <GarudLift rpm={1} lights />
      </group>
      <group ref={gun}>
        <Howitzer />
      </group>
      <line geometry={cable}>
        <lineBasicMaterial color="#111" />
      </line>
      <group ref={vayu}>
        <Vayu rpm={1} variant={null} lights />
      </group>
    </>
  );
}
