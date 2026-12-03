'use client';

import { useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// Hotspots drawn as normal page buttons over the canvas. The projector runs
// inside the canvas and moves each button to its 3D point every frame, so no
// DOM is created or torn down inside the 3D scene.

// Minimum gap between hotspot centres in CSS pixels. When parts sit close
// together on screen (small phones, zoomed-out views) the dots are pushed
// apart so each one stays easy to tap; they stay near their anchors.
const MIN_GAP = 32;

export function HotspotProjector({ anchor, spots, els, posOf = null }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  const pts = useMemo(() => [], []);
  useFrame(() => {
    if (!anchor.current) return;
    anchor.current.updateWorldMatrix(true, false);
    pts.length = 0;
    spots.forEach((h) => {
      const el = els.current[h.id];
      if (!el) return;
      v.set(...(posOf ? posOf(h) : h.pos)).applyMatrix4(anchor.current.matrixWorld).project(camera);
      const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      el.style.visibility = on ? 'visible' : 'hidden';
      if (on) pts.push({ el, x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height });
    });
    for (let pass = 0; pass < 6; pass++) {
      let moved = false;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i], b = pts[j];
          let dx = b.x - a.x, dy = b.y - a.y;
          let d = Math.hypot(dx, dy);
          if (d >= MIN_GAP) continue;
          if (d < 0.01) { dx = 1; dy = 0; d = 1; }
          const push = (MIN_GAP - d) / 2 + 0.5;
          a.x -= (dx / d) * push; a.y -= (dy / d) * push;
          b.x += (dx / d) * push; b.y += (dy / d) * push;
          moved = true;
        }
      }
      if (!moved) break;
    }
    pts.forEach((p) => {
      p.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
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
