'use client';

import { Sky, Cloud, Clouds } from '@react-three/drei';
import * as THREE from 'three';
import { useMemo } from 'react';

function seeded(n) {
  // deterministic pseudo-random so clouds don't jump between renders
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

export default function SkyEnv({ count = 12, spread = 900, night = false, sunElevation = 0.18, fogNear = 250, fogFar = 1400, cloudY = -60, cloudScale = 1, skyDistance = 4500 }) {
  const clouds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        pos: [
          (seeded(i + 1) - 0.5) * spread,
          cloudY - seeded(i + 7) * 90,
          (seeded(i + 13) - 0.5) * spread * 2.4,
        ],
        scale: (1.6 + seeded(i + 21) * 2.4) * cloudScale,
      })),
    [count, spread, cloudY, cloudScale],
  );

  const sunPos = useMemo(() => {
    const phi = THREE.MathUtils.degToRad(90 - sunElevation * 90);
    const theta = THREE.MathUtils.degToRad(200);
    return new THREE.Vector3().setFromSphericalCoords(1, phi, theta).toArray();
  }, [sunElevation]);

  return (
    <>
      {night ? (
        <color attach="background" args={['#04070d']} />
      ) : (
        <Sky distance={skyDistance} sunPosition={sunPos} turbidity={6} rayleigh={1.4} mieCoefficient={0.005} mieDirectionalG={0.85} />
      )}
      <fog attach="fog" args={[night ? '#04070d' : '#a9c3dc', fogNear, fogFar]} />
      <hemisphereLight args={[night ? '#25324a' : '#d8e8ff', night ? '#05070a' : '#5a6a55', night ? 0.35 : 0.9]} />
      <directionalLight position={[sunPos[0] * 300, Math.max(sunPos[1], 0.2) * 300, sunPos[2] * 300]} intensity={night ? 0.3 : 2.2} />
      {count > 0 && (
        <Clouds material={THREE.MeshLambertMaterial} limit={count * 20} texture="/textures/cloud.png">
          {clouds.map((c, i) => (
            <Cloud
              key={i}
              position={c.pos}
              scale={c.scale}
              bounds={[30, 6, 30]}
              segments={18}
              volume={20}
              opacity={night ? 0.25 : 0.8}
              color={night ? '#2a3344' : '#ffffff'}
              fade={200}
              seed={i + 1}
            />
          ))}
        </Clouds>
      )}
    </>
  );
}
