'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// Licensed glTF models (CC-BY-4.0, see lib/credits.js). Each source file has
// its nose along +X; we turn it to -Z and scale it to real length in metres,
// so it lines up with the code-built airframes (1 unit = 1 m).
export const MODELS = {
  su27: {
    url: '/models/su27.glb',
    length: 21.9,
    nozzles: { x: 1.27, y: -1.55, z: 9.1, r: 0.5 },
  },
  su30: {
    url: '/models/su30.glb',
    length: 21.9,
    nozzles: { x: 1.27, y: -1.45, z: 9.8, r: 0.5 },
  },
  su57: {
    url: '/models/su57.glb',
    length: 20.1,
    yaw: -Math.PI / 2, // this source file faces the other way
    nozzles: { x: 1.33, y: -0.55, z: 8.0, r: 0.45 },
  },
  // Lighter copy (~12k triangles, 512 px textures) for the 32 jets on the Aurora.
  su57lod: {
    url: '/models/su57-lod.glb',
    length: 20.1,
    yaw: -Math.PI / 2,
  },
};

function useNormalised(id) {
  const cfg = MODELS[id];
  const { scene } = useGLTF(cfg.url);
  return useMemo(() => {
    const model = scene.clone(true);
    model.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const pivot = new THREE.Group();
    pivot.rotation.y = cfg.yaw ?? Math.PI / 2; // +X nose -> -Z nose
    pivot.add(model);
    pivot.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(pivot);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = cfg.length / size.z;

    const outer = new THREE.Group();
    pivot.position.set(-center.x, -center.y, -center.z);
    outer.add(pivot);
    outer.scale.setScalar(scale);
    return outer;
  }, [scene, cfg.length, cfg.yaw]);
}

function Flames({ cfg, afterburner }) {
  const refs = useRef([]);
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(cfg.r, 3.2, 16, 1, true);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, 1.6);
    return g;
  }, [cfg.r]);
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ff9a3c',
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [],
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    refs.current.forEach((f, i) => {
      if (!f) return;
      const flicker = 0.85 + Math.sin(t * 40 + i * 2) * 0.08 + Math.random() * 0.07;
      f.scale.set(1, 1, Math.max(0.001, afterburner) * flicker);
      f.visible = afterburner > 0.02;
    });
  });
  return [1, -1].map((s, i) => (
    <mesh
      key={s}
      ref={(el) => (refs.current[i] = el)}
      geometry={geo}
      material={mat}
      position={[s * cfg.x, cfg.y, cfg.z]}
    />
  ));
}

export default function GltfAircraft({ id, afterburner = 0, ...props }) {
  const obj = useNormalised(id);
  const cfg = MODELS[id];
  return (
    <group {...props}>
      <primitive object={obj} />
      {cfg.nozzles && <Flames cfg={cfg.nozzles} afterburner={afterburner} />}
    </group>
  );
}

export function preloadModel(id) {
  useGLTF.preload(MODELS[id].url);
}
