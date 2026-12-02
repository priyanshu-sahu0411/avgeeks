'use client';

import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Stars } from '@react-three/drei';
import { useApp, QUALITY } from '@/lib/store';
import Aircraft from '@/components/models/Aircraft';

function Orbiting() {
  const ref = useRef();
  useFrame(({ clock, pointer }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.rotation.y = -0.6 + Math.sin(t * 0.15) * 0.35 + pointer.x * 0.25;
    ref.current.rotation.x = 0.12 + pointer.y * -0.08;
  });
  return (
    <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.6}>
      <group ref={ref}>
        <Aircraft variant="stealth" afterburner={0.7} />
      </group>
    </Float>
  );
}

export default function HeroCanvas() {
  const quality = useApp((s) => s.quality);
  const q = QUALITY[quality];
  return (
    <Canvas dpr={q.dpr} camera={{ position: [0, 6, 34], fov: 38 }} gl={{ antialias: true }}>
      <color attach="background" args={['#05080d']} />
      <fog attach="fog" args={['#05080d', 40, 120]} />
      <hemisphereLight args={['#9fc7ff', '#0a0f16', 0.6]} />
      <directionalLight position={[10, 14, 8]} intensity={2.2} />
      <directionalLight position={[-12, -4, -10]} intensity={0.8} color="#ff9f1c" />
      <Stars radius={120} depth={60} count={quality === 'low' ? 1500 : 4000} factor={3} fade speed={0.5} />
      <Suspense fallback={null}>
        <group position={[0, -1, 0]}>
          <Orbiting />
        </group>
      </Suspense>
    </Canvas>
  );
}
