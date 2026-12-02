'use client';

import { createContext, forwardRef, useContext, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Exploded views. A viewer wraps a model in <ExplodeProvider value={0..1}>;
// the model wraps each subsystem in <EPart offset={[x,y,z]} label="…">, and
// the parts glide apart with a label each. Outside a provider nothing moves.

const ExplodeContext = createContext({ current: 0 });

export function ExplodeProvider({ value, children }) {
  const ref = useRef(value);
  useFrame((_, dt) => {
    ref.current += (value - ref.current) * Math.min(1, dt * 3.5);
    if (Math.abs(value - ref.current) < 0.001) ref.current = value;
  });
  return <ExplodeContext.Provider value={ref}>{children}</ExplodeContext.Provider>;
}

export function useExplode() {
  return useContext(ExplodeContext);
}

// Pill-shaped text label that always faces the camera.
export const Tag = forwardRef(function Tag({ text, size = 0.6, position = [0, 0, 0] }, ref) {
  const { tex, aspect } = useMemo(() => {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const font = '600 44px "Segoe UI", Arial, sans-serif';
    g.font = font;
    const w = Math.ceil(g.measureText(text).width) + 44;
    c.width = w;
    c.height = 72;
    g.font = font;
    g.fillStyle = 'rgba(6, 12, 20, 0.82)';
    g.strokeStyle = '#4fc3ff';
    g.lineWidth = 3;
    const r = 34;
    g.beginPath();
    g.moveTo(r, 2);
    g.arcTo(w - 2, 2, w - 2, 70, r);
    g.arcTo(w - 2, 70, 2, 70, r);
    g.arcTo(2, 70, 2, 2, r);
    g.arcTo(2, 2, w - 2, 2, r);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#e6f4ff';
    g.textBaseline = 'middle';
    g.fillText(text, 22, 38);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { tex: t, aspect: w / 72 };
  }, [text]);
  return (
    <sprite ref={ref} position={position} scale={[size * aspect, size, 1]} renderOrder={10}>
      <spriteMaterial map={tex} transparent depthTest={false} depthWrite={false} toneMapped={false} opacity={0} />
    </sprite>
  );
});

export function EPart({ offset = [0, 0, 0], label = null, at = [0, 0, 0], size = 0.6, children }) {
  const e = useExplode();
  const g = useRef();
  const tag = useRef();
  useFrame(() => {
    const k = e.current;
    if (g.current) g.current.position.set(offset[0] * k, offset[1] * k, offset[2] * k);
    if (tag.current) {
      const o = THREE.MathUtils.smoothstep(k, 0.4, 0.85);
      tag.current.material.opacity = o;
      tag.current.visible = o > 0.01;
    }
  });
  return (
    <group ref={g}>
      {children}
      {label && <Tag ref={tag} text={label} size={size} position={at} />}
    </group>
  );
}
