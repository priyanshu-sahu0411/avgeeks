'use client';

import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import GltfAircraft from './GltfAircraft';

// Code-built Aurora X-900 Mk III (concept). Units are metres; nose to -Z.
// Wing: inner panel fixed to ±120 m, middle panel 120–180 m (sweeps or
// telescopes), outer panel 180–240 m (droops or folds).

const deg = THREE.MathUtils.degToRad;

const MODES = {
  cruise: { sweep: 0, tele: 1, fold: 0 },
  dash: { sweep: deg(35), tele: 1, fold: deg(-55) },
  parked: { sweep: 0, tele: 0.02, fold: deg(90) },
};

// Panel planform from x0 to x1 with leading/trailing edge z at each end.
function panel(x0, x1, le0, le1, te0, te1, thick = 3) {
  const s = new THREE.Shape();
  s.moveTo(x0, le0);
  s.lineTo(x1, le1);
  s.lineTo(x1, te1);
  s.lineTo(x0, te0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 1 });
  g.rotateX(Math.PI / 2);
  g.translate(0, thick / 2, 0);
  return g;
}

function lathe(profile, segments = 40) {
  const pts = profile.map(([r, z]) => new THREE.Vector2(Math.max(r, 0.01), z));
  const g = new THREE.LatheGeometry(pts, segments);
  g.rotateX(Math.PI / 2);
  return g;
}

function useParts() {
  return useMemo(() => {
    const fuselage = lathe([
      [0, -95], [3, -93], [7, -88], [10, -78], [12, -60], [12.5, -30], [12.5, 30], [11.5, 60], [9, 80], [5, 92], [1.5, 96], [0, 97],
    ]);
    fuselage.scale(1, 0.72, 1);
    const nose = new THREE.ConeGeometry(7.5, 14, 6, 1);
    nose.rotateX(-Math.PI / 2);
    return {
      fuselage,
      nose,
      inner: panel(10, 120, -40, -30, 9, 6),
      middle: panel(0, 60, -30, -26, 6, 4.5),
      outer: panel(0, 60, -26, -20, 4.5, 2, 2.4),
      tail: panel(8, 60, 66, 80, 88, 90, 2),
      fin: (() => {
        const g = panel(0, 16, 64, 78, 88, 90, 1.6);
        g.rotateZ(Math.PI / 2);
        return g;
      })(),
      door: new THREE.BoxGeometry(13.2, 0.3, 17),
      pod: (() => {
        const g = new THREE.CapsuleGeometry(2.6, 44, 6, 14);
        g.rotateX(Math.PI / 2);
        return g;
      })(),
      exhaust: (() => {
        const g = new THREE.ConeGeometry(1.6, 12, 14, 1, true);
        g.rotateX(Math.PI / 2);
        g.translate(0, 0, 6);
        return g;
      })(),
      diamond: new THREE.OctahedronGeometry(2.2),
      dome: new THREE.CylinderGeometry(10, 10, 1.6, 40),
      turret: new THREE.BoxGeometry(3, 1.6, 3),
      boom: (() => {
        const g = new THREE.CylinderGeometry(0.5, 0.5, 18, 10);
        g.rotateX(Math.PI / 2 - 0.35);
        return g;
      })(),
    };
  }, []);
}

function useMaterials() {
  return useMemo(
    () => ({
      skin: new THREE.MeshStandardMaterial({ color: '#8593a0', metalness: 0.3, roughness: 0.55, flatShading: true, side: THREE.DoubleSide }),
      dark: new THREE.MeshStandardMaterial({ color: '#2a3138', metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#8a6a1c', metalness: 0.9, roughness: 0.12, clearcoat: 1, flatShading: true }),
      green: new THREE.MeshStandardMaterial({ color: '#3ddc97', emissive: '#3ddc97', emissiveIntensity: 0.8 }),
      cyan: new THREE.MeshStandardMaterial({ color: '#4fc3ff', emissive: '#4fc3ff', emissiveIntensity: 0.9 }),
      door: new THREE.MeshStandardMaterial({ color: '#6b7884', metalness: 0.4, roughness: 0.55 }),
      bay: new THREE.MeshStandardMaterial({ color: '#2b333b', metalness: 0.2, roughness: 0.9 }),
      flame: new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }),
    }),
    [],
  );
}

// Fighter slots on the inner wing: 2 rows × 8 per wing (x in metres from centreline).
const ROW_Z = [-24, -4];
const SLOT_X = Array.from({ length: 8 }, (_, i) => 19 + i * 14.15);

function WingBays({ parts, mats, baysOpen, fighterCount, side }) {
  const slots = [];
  ROW_Z.forEach((z, r) => SLOT_X.forEach((x, i) => slots.push({ x, z, k: r * 8 + i })));
  const perWing = Math.ceil(fighterCount / 2);
  return slots.map((s) => {
    const show = baysOpen && s.k < perWing;
    return (
      <group key={s.k} position={[s.x, 1.9, s.z]}>
        {baysOpen ? (
          <mesh geometry={parts.door} material={mats.bay} position={[0, -0.05, 0]} />
        ) : (
          <mesh geometry={parts.door} material={mats.door} position={[0, 0.05, 0]} />
        )}
        {show && (
          // Undo the mirrored wing so the jets aren't flipped inside out.
          <group scale={[side, 1, 1]} position={[0, 1.6, 0]}>
            <Suspense fallback={null}>
              <GltfAircraft id="su57lod" />
            </Suspense>
          </group>
        )}
      </group>
    );
  });
}

function Wing({ side, parts, mats, mode, baysOpen, fighterCount, afterburner }) {
  const mid = useRef();
  const out = useRef();
  const target = MODES[mode] || MODES.cruise;

  useFrame((_, dt) => {
    const k = 1 - Math.pow(0.02, Math.min(dt, 0.1));
    if (mid.current) {
      mid.current.rotation.y += (-target.sweep - mid.current.rotation.y) * k;
      mid.current.scale.x += (target.tele - mid.current.scale.x) * k;
    }
    if (out.current && mid.current) {
      // the outer hinge rides on the end of the (possibly swept/telescoped) middle panel
      const len = 60 * mid.current.scale.x;
      const a = -mid.current.rotation.y;
      out.current.position.set(120 + Math.cos(a) * len, 0, Math.sin(a) * len);
      out.current.rotation.y = mid.current.rotation.y;
      out.current.rotation.z += (target.fold - out.current.rotation.z) * k;
    }
  });

  return (
    <group scale={[side, 1, 1]}>
      <mesh geometry={parts.inner} material={mats.skin} castShadow receiveShadow />
      <WingBays parts={parts} mats={mats} baysOpen={baysOpen} fighterCount={fighterCount} side={side} />
      {/* refuelling stations S1/S2 (±30) and S3/S4 (±90) on the trailing edge */}
      {[30, 90].map((x) => (
        <mesh key={x} geometry={parts.diamond} material={mats.green} position={[x, 0, 8.5]} />
      ))}
      {/* 6 buried engines per side */}
      {[16, 24, 32, 40, 48, 56].map((x) => (
        <group key={x} position={[x, -0.4, 7.5]}>
          <mesh material={mats.dark}>
            <cylinderGeometry args={[1.9, 1.9, 2.5, 14]} />
          </mesh>
          <mesh geometry={parts.exhaust} material={mats.flame} scale={[1, 1, Math.max(0.01, afterburner)]} visible={afterburner > 0.02} />
        </group>
      ))}
      {/* lift-fan pods (stowed) */}
      {[45, 95].map((x) => (
        <mesh key={x} geometry={parts.pod} material={mats.dark} position={[x, -3.6, -14]} />
      ))}
      <group ref={mid} position={[120, 0, 0]}>
        <mesh geometry={parts.middle} material={mats.skin} castShadow receiveShadow />
        <mesh geometry={parts.diamond} material={mats.green} position={[30, 0, 6]} />
      </group>
      <group ref={out} position={[180, 0, 0]}>
        <mesh geometry={parts.outer} material={mats.skin} castShadow receiveShadow />
        <mesh geometry={parts.diamond} material={mats.green} position={[30, 0, 4.5]} />
      </group>
    </group>
  );
}

export default function Aurora({ mode = 'cruise', baysOpen = true, fighterCount = 32, afterburner = 0.3, ...props }) {
  const parts = useParts();
  const mats = useMaterials();
  return (
    <group {...props}>
      <mesh geometry={parts.fuselage} material={mats.skin} castShadow receiveShadow />
      <mesh geometry={parts.nose} material={mats.glass} position={[0, 1.2, -88]} scale={[1, 0.72, 1]} />
      <mesh geometry={parts.turret} material={mats.dark} position={[0, -7.6, -80]} />
      <mesh geometry={parts.dome} material={mats.dark} position={[0, 9.4, -30]} />
      {/* dorsal drone tubes + laser turrets */}
      {[-6, -2, 2, 6].map((x) => (
        <mesh key={x} material={mats.dark} position={[x, 8.8, 45]}>
          <cylinderGeometry args={[1.1, 1.1, 1.2, 12]} />
        </mesh>
      ))}
      {[[0, 9, -50], [0, 9, 20], [0, 7.6, 70]].map((p) => (
        <mesh key={p.join()} material={mats.cyan} position={p}>
          <boxGeometry args={[2.2, 1, 2.2]} />
        </mesh>
      ))}
      <mesh geometry={parts.boom} material={mats.dark} position={[0, -4, 100]} />
      {[1, -1].map((side) => (
        <Wing
          key={side}
          side={side}
          parts={parts}
          mats={mats}
          mode={mode}
          baysOpen={baysOpen}
          fighterCount={fighterCount}
          afterburner={afterburner}
        />
      ))}
      {[1, -1].map((side) => (
        <group key={side} scale={[side, 1, 1]}>
          <mesh geometry={parts.tail} material={mats.skin} castShadow />
          <mesh geometry={parts.fin} material={mats.skin} position={[6, 2, 0]} rotation={[0, 0, -0.35]} castShadow />
        </group>
      ))}
    </group>
  );
}
