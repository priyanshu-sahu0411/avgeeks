'use client';

import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// Hotspots drawn as normal page buttons over the canvas. The projector runs
// inside the canvas and moves each button to its 3D point every frame, so no
// DOM is created or torn down inside the 3D scene.

export function HotspotProjector({ anchor, spots, els, posOf = null }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!anchor.current) return;
    anchor.current.updateWorldMatrix(true, false);
    spots.forEach((h) => {
      const el = els.current[h.id];
      if (!el) return;
      v.set(...(posOf ? posOf(h) : h.pos)).applyMatrix4(anchor.current.matrixWorld).project(camera);
      const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      el.style.visibility = on ? 'visible' : 'hidden';
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`;
    });
  });
  return null;
}

export function HotspotButtons({ spots, els, activeId, onSelect }) {
  return (
    <div className="spot-layer">
      {spots.map((h) => (
        <button
          key={h.id}
          ref={(el) => (els.current[h.id] = el)}
          type="button"
          className={`hotspot ${h.id === activeId ? 'active' : ''}`}
          onClick={() => onSelect(h.id)}
          aria-label={h.label}
        >
          <span className="hotspot-label">{h.label}</span>
        </button>
      ))}
    </div>
  );
}
