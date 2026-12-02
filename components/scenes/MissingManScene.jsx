'use client';

import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Trail } from '@react-three/drei';
import * as THREE from 'three';
import Aircraft from '@/components/models/Aircraft';
import SkyEnv from './SkyEnv';

// Missing man formation: four Su-27SM in "finger four". At the pull-up
// point the No. 3 aircraft climbs vertically out of the formation while the
// other three hold their line, leaving the gap for the fallen pilot.

const SPEED = 70; // units per second
const PULL_UP_AT = 2.6; // seconds
const SLOTS = [
  { id: 1, offset: [0, 0, 0] },
  { id: 2, offset: [-16, 0, 13] },
  { id: 3, offset: [16, 0, 13], missing: true },
  { id: 4, offset: [32, 0, 26] },
];

const smooth = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

function Wingman({ slot, formationZ, trails }) {
  const ref = useRef();
  const tipL = useRef();
  const tipR = useRef();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const g = ref.current;
    if (!g) return;
    const [ox, oy, oz] = slot.offset;
    // small independent bobbing so it doesn't look rigid
    const bob = Math.sin(t * 1.3 + slot.id) * 0.25;
    let x = ox;
    let y = oy + bob;
    let z = formationZ.current + oz;
    let pitch = 0;
    let roll = Math.sin(t * 0.9 + slot.id * 2) * 0.03;

    if (slot.missing && t > PULL_UP_AT) {
      const dt = t - PULL_UP_AT;
      // pitch up through ~80° over 1.6 s, then keep climbing
      const p = Math.min(dt / 1.6, 1);
      pitch = smooth(p) * 1.4;
      // integrate the climb roughly: forward speed turns into vertical
      const climb = dt < 1.6 ? 0.5 * dt * dt * 22 : 0.5 * 1.6 * 1.6 * 22 + (dt - 1.6) * SPEED * 0.95;
      y += climb;
      z += climb * 0.35;
      roll = 0;
    }

    g.position.set(x, y, z);
    g.rotation.set(pitch, 0, roll);
  });

  const plane = <Aircraft variant="su27" afterburner={slot.missing ? 0.9 : 0.35} weapons={false} />;

  return (
    <group ref={ref}>
      {plane}
      {trails && (
        <>
          <Trail width={1.2} length={14} color="#ffffff" attenuation={(w) => w * w} decay={1}>
            <mesh ref={tipL} position={[-7.35, 0, 5.2]}>
              <sphereGeometry args={[0.01]} />
            </mesh>
          </Trail>
          <Trail width={1.2} length={14} color="#ffffff" attenuation={(w) => w * w} decay={1}>
            <mesh ref={tipR} position={[7.35, 0, 5.2]}>
              <sphereGeometry args={[0.01]} />
            </mesh>
          </Trail>
        </>
      )}
    </group>
  );
}

function Rig({ formationZ, duration }) {
  const { camera } = useThree();
  const look = useRef(new THREE.Vector3());

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    formationZ.current -= SPEED * Math.min(delta, 0.05);
    const k = smooth(Math.min(t / duration, 1));
    // start low and ahead of the formation, sweep to behind-left
    const rel = [lerp(-46, -70, k), lerp(-10, 6, k), lerp(-95, 55, k)];
    camera.position.set(rel[0] + 12, rel[1], formationZ.current + rel[2]);
    look.current.set(lerp(10, 14, k), lerp(0, 10, k), formationZ.current + 8);
    camera.lookAt(look.current);
  });
  return null;
}

export default function MissingManScene({ quality, duration = 7 }) {
  const formationZ = useRef(0);
  return (
    <>
      <SkyEnv count={quality.clouds} sunElevation={0.12} />
      <Rig formationZ={formationZ} duration={duration} />
      {SLOTS.map((s) => (
        <Wingman key={s.id} slot={s} formationZ={formationZ} trails={quality.trails} />
      ))}
    </>
  );
}
