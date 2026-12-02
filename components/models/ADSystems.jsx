'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Air defence hardware built in code: an S-400 battery (launcher, surveillance
// radar, fire-control radar, command post) and the Trishul interceptor
// family. Vehicles face −Z, wheels on the ground at y = 0. 1 unit ≈ 1 m.

const OLIVE = '#4e5a3a';
const OLIVE_DARK = '#3b452c';
const glowOf = (on) => (on ? '#1c3a12' : '#000000');

function Wheels({ axles, half = 1.35, r = 0.68 }) {
  return axles.map((z) =>
    [-half, half].map((x) => (
      <mesh key={`${x}${z}`} position={[x, r, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[r, r, 0.5, 16]} />
        <meshStandardMaterial color="#151617" roughness={0.9} />
      </mesh>
    )),
  );
}

// MAZ/BAZ-style 8×8 chassis with a forward cab, ≈ 13 m long.
export function Chassis({ length = 13, glow = false, children }) {
  const half = length / 2;
  const axles = [-half + 2.2, -half + 3.9, half - 3.6, half - 1.9];
  return (
    <group>
      <mesh position={[0, 1.45, 0.3]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.7, length - 1.2]} />
        <meshStandardMaterial color={OLIVE} roughness={0.8} emissive={glowOf(glow)} />
      </mesh>
      <mesh position={[0, 2.35, -half + 1.2]} castShadow>
        <boxGeometry args={[3.0, 1.9, 2.4]} />
        <meshStandardMaterial color={OLIVE} roughness={0.75} emissive={glowOf(glow)} />
      </mesh>
      <mesh position={[0, 2.85, -half - 0.01]}>
        <boxGeometry args={[2.5, 0.75, 0.05]} />
        <meshStandardMaterial color="#1a2430" metalness={0.6} roughness={0.2} />
      </mesh>
      <Wheels axles={axles} />
      {children}
    </group>
  );
}

// 5P85-style launcher: four canisters on an erector that rises to vertical.
export function S400Launcher({ elevation = 0, elevationRef = null, glow = false, spent = 0 }) {
  const arm = useRef();
  useFrame(() => {
    const e = elevationRef ? elevationRef.current : elevation;
    if (arm.current) arm.current.rotation.x = e * (Math.PI / 2) * 0.98;
  });
  return (
    <Chassis length={13.5} glow={glow}>
      {/* erector pivots at the rear */}
      <group ref={arm} position={[0, 2.2, 6.4]}>
        <group position={[0, 0.9, -5.6]}>
          {[
            [-0.65, 0],
            [0.65, 0],
            [-0.65, 1.3],
            [0.65, 1.3],
          ].map(([x, y], i) => (
            <group key={i} position={[x, y, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.6, 0.6, 8.6, 18]} />
                <meshStandardMaterial color={OLIVE_DARK} roughness={0.7} emissive={glowOf(glow)} />
              </mesh>
              <mesh position={[0, 0, -4.32]} rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.58, 18]} />
                <meshStandardMaterial color={i < spent ? '#1a1a1a' : '#6f7863'} side={THREE.DoubleSide} />
              </mesh>
              {[-2.6, 0, 2.6].map((z) => (
                <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.61, 0.05, 6, 18]} />
                  <meshStandardMaterial color="#2e3622" />
                </mesh>
              ))}
            </group>
          ))}
          <mesh position={[0, -0.75, 0]}>
            <boxGeometry args={[2.4, 0.25, 9]} />
            <meshStandardMaterial color="#353d29" />
          </mesh>
        </group>
      </group>
      {/* outriggers */}
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, 0.6, 6.2]}>
          <boxGeometry args={[0.3, 1.2, 0.3]} />
          <meshStandardMaterial color="#2b3020" />
        </mesh>
      ))}
    </Chassis>
  );
}

// 91N6E-style panoramic surveillance radar on a short mast.
export function SurveillanceRadar({ spin = 1, glow = false }) {
  const head = useRef();
  useFrame((_, dt) => {
    if (head.current) head.current.rotation.y += Math.min(dt, 0.05) * 1.2 * spin;
  });
  return (
    <Chassis length={12} glow={glow}>
      <mesh position={[0, 3.0, 2.2]} castShadow>
        <boxGeometry args={[2.4, 2.4, 4.6]} />
        <meshStandardMaterial color={OLIVE} roughness={0.8} />
      </mesh>
      <mesh position={[0, 6.2, 2.2]}>
        <cylinderGeometry args={[0.35, 0.5, 4, 12]} />
        <meshStandardMaterial color="#3a4230" />
      </mesh>
      <group ref={head} position={[0, 8.4, 2.2]}>
        <group rotation={[0.25, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[8.2, 2.9, 0.4]} />
            <meshStandardMaterial color="#56604a" roughness={0.6} emissive={glowOf(glow)} />
          </mesh>
          <mesh position={[0, 0, -0.21]}>
            <planeGeometry args={[7.8, 2.6]} />
            <meshStandardMaterial color="#6f7a5e" roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
          {/* back-to-back IFF panel */}
          <mesh position={[0, 0, 0.35]}>
            <boxGeometry args={[6.4, 0.7, 0.2]} />
            <meshStandardMaterial color="#3a4230" />
          </mesh>
        </group>
      </group>
    </Chassis>
  );
}

// 92N6E-style fire-control radar: a tall flat array that faces the threat.
export function FireControlRadar({ aim = 0, aimRef = null, tilt = 0.25, glow = false }) {
  const head = useRef();
  useFrame((_, dt) => {
    if (!head.current) return;
    const want = aimRef ? aimRef.current : aim;
    head.current.rotation.y += (want - head.current.rotation.y) * Math.min(1, dt * 2.5);
  });
  return (
    <Chassis length={12} glow={glow}>
      <mesh position={[0, 2.9, 1.8]} castShadow>
        <boxGeometry args={[2.5, 2.2, 5]} />
        <meshStandardMaterial color={OLIVE} roughness={0.8} />
      </mesh>
      <group ref={head} position={[0, 4.2, 3.6]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.9, 1.0, 0.6, 14]} />
          <meshStandardMaterial color="#3a4230" />
        </mesh>
        <group position={[0, 3.2, 0]} rotation={[-tilt, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[4.2, 5.4, 0.7]} />
            <meshStandardMaterial color="#59634b" roughness={0.6} emissive={glowOf(glow)} />
          </mesh>
          <mesh position={[0, 0, -0.36]}>
            <circleGeometry args={[1.9, 32]} />
            <meshStandardMaterial color="#76825f" side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>
    </Chassis>
  );
}

// 55K6E-style command post: shelter on a truck with a whip mast.
export function CommandPost({ glow = false }) {
  const lamp = useRef();
  useFrame((state) => {
    if (lamp.current) lamp.current.visible = state.clock.elapsedTime % 1.4 < 0.7;
  });
  return (
    <Chassis length={12} glow={glow}>
      <mesh position={[0, 3.3, 1.4]} castShadow>
        <boxGeometry args={[2.7, 2.9, 8.2]} />
        <meshStandardMaterial color={OLIVE} roughness={0.8} emissive={glowOf(glow)} />
      </mesh>
      {[-1.36, 1.36].map((x) => (
        <mesh key={x} position={[x, 3.4, 0.6]}>
          <boxGeometry args={[0.05, 0.6, 1.4]} />
          <meshStandardMaterial color="#1a2430" metalness={0.5} roughness={0.2} />
        </mesh>
      ))}
      <mesh position={[0.9, 8.2, 4.4]}>
        <cylinderGeometry args={[0.05, 0.08, 8, 6]} />
        <meshStandardMaterial color="#2a2f24" />
      </mesh>
      <mesh ref={lamp} position={[0.9, 12.3, 4.4]}>
        <sphereGeometry args={[0.18, 8, 6]} />
        <meshBasicMaterial color="#ff3a2a" toneMapped={false} />
      </mesh>
      <mesh position={[-0.6, 5.1, 3.6]} rotation={[0.5, 0, 0]}>
        <cylinderGeometry args={[0.7, 0.7, 0.12, 20]} />
        <meshStandardMaterial color="#cfd3c8" />
      </mesh>
    </Chassis>
  );
}

// S-400-style missile in flight (≈ 7.5 m).
export function SAM({ flame = 1 }) {
  return (
    <group rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.26, 0.26, 6.4, 12]} />
        <meshStandardMaterial color="#d8d9d2" roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.6, 0]}>
        <coneGeometry args={[0.26, 1.2, 12]} />
        <meshStandardMaterial color="#2a2c2e" />
      </mesh>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} rotation={[0, (k * Math.PI) / 2, 0]} position={[0, -2.7, 0]}>
          <boxGeometry args={[1.2, 0.8, 0.04]} />
          <meshStandardMaterial color="#c9cbc4" />
        </mesh>
      ))}
      <mesh position={[0, -3.7 - flame, 0]} rotation={[Math.PI, 0, 0]} visible={flame > 0}>
        <coneGeometry args={[0.32, 2.2 * flame + 0.01, 10]} />
        <meshBasicMaterial color="#ffd27a" transparent opacity={0.9} toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------- Trishul interceptor family ----------

function bodyGeo(h, r) {
  const pts = [
    [0.001, h],
    [r * 0.35, h - r * 1.4],
    [r * 0.78, h - r * 3.4],
    [r, h - r * 5.6],
    [r, r * 1.2],
    [r * 1.08, 0.25],
    [r * 0.85, 0],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, 32);
}

function finShape(w, hgt, sweep) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(w, -sweep * 0.4);
  s.lineTo(w, -sweep * 0.4 - hgt * 0.45);
  s.lineTo(0, -hgt);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false });
  g.translate(0, 0, -0.03);
  return g;
}

export function TrishulMissile({ spec, glow = false }) {
  const h = spec.h;
  const r = h * 0.055;
  const geo = useMemo(() => bodyGeo(h, r), [h, r]);
  const tail = useMemo(() => finShape(r * 2.4, h * 0.16, h * 0.08), [h, r]);
  const mid = useMemo(() => finShape(r * 1.4, h * 0.12, h * 0.05), [h, r]);
  const fin4 = (shape, y, key) =>
    [0, 1, 2, 3].map((k) => (
      <group key={`${key}${k}`} rotation={[0, (k * Math.PI) / 2 + Math.PI / 4, 0]} position={[0, y, 0]}>
        <mesh geometry={shape} position={[r * 0.9, 0, 0]} castShadow>
          <meshStandardMaterial color="#c8ccd2" metalness={0.75} roughness={0.25} />
        </mesh>
      </group>
    ));
  const big = spec.id === 't3000' || spec.id === 'tlr';
  return (
    <group>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#e6e9ee" metalness={0.65} roughness={0.22} emissive={glow ? '#24334a' : '#000'} />
      </mesh>
      {[h * 0.72, ...(big ? [h * 0.42] : [])].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[r * 1.01, r * 1.01, h * 0.035, 32]} />
          <meshStandardMaterial color={spec.band} metalness={0.5} roughness={0.35} />
        </mesh>
      ))}
      {spec.id === 'tsr' && (
        <mesh position={[0, h - r * 1.6, 0]}>
          <cylinderGeometry args={[r * 0.36, r * 0.75, r * 2.2, 24]} />
          <meshStandardMaterial color={spec.band} metalness={0.4} roughness={0.35} />
        </mesh>
      )}
      {fin4(tail, h * 0.2, 't')}
      {big && fin4(mid, h * 0.5, 'm')}
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[r * 0.95, r * 0.7, 0.3, 24]} />
        <meshStandardMaterial color="#8a6a3c" metalness={0.8} roughness={0.35} />
      </mesh>
    </group>
  );
}
