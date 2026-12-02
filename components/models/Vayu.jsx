'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EPart } from './Explode';
import { loft, boxy, plate } from './geometry';
import { Soldier, Stretcher } from './Cargo';

// Vayu-LT light transport helicopter, built in code from the blueprint.
// Nose toward -Z, skids on the ground at y = 0, ~14 m long. 1 unit ≈ 1 m.

const NOSE = [
  [-5.35, 0.08, 1.3, 0, 1.05],
  [-5.1, 0.45, 1.55, 0, 0.9],
  [-4.5, 0.82, 1.95, 0, 0.78],
  [-3.5, 1.06, 2.38, 0, 0.75],
];
const CABIN = [
  [-3.5, 1.06, 2.38, 0, 0.75],
  [1.4, 1.08, 2.45, 0, 0.78],
];
const TAIL = [
  [1.4, 1.08, 2.45, 0, 0.78],
  [2.6, 0.8, 2.3, 0, 1.15],
  [3.6, 0.36, 2.02, 0, 1.55],
  [8.0, 0.22, 1.95, 0, 1.68],
  [8.45, 0.14, 1.92, 0, 1.73],
];
const CANOPY = [
  [-5.18, 0.38, 1.6, 0, 1.2],
  [-4.5, 0.86, 2.02, 0, 1.15],
  [-3.4, 1.09, 2.43, 0, 1.6],
];

const DOOR = { y: 1.56, h: 1.04, z0: -2.0, z1: 0.3 };
export const VAYU_HOOK = [0, 0.6, 0.3];
export const VAYU_DOOR = DOOR;

// Seats along the centreline, troops facing outward through the doors.
export const VAYU_SEATS = Array.from({ length: 12 }, (_, i) => ({
  x: i % 2 ? -0.48 : 0.48,
  z: -2.75 + Math.floor(i / 2) * 0.62,
}));

export function CabinFit({ variant, from = 0, to = 12 }) {
  if (variant === 'troops')
    return VAYU_SEATS.slice(from, to).map((s) => (
      <group key={`${s.x}${s.z}`} position={[s.x, 0.6, s.z]} rotation={[0, s.x > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} scale={[0.85, 0.62, 0.85]}>
        <Soldier />
      </group>
    ));
  if (variant === 'medevac')
    return (
      <>
        {[
          [0.55, 0.95],
          [0.55, 1.6],
          [-0.55, 0.95],
          [-0.55, 1.6],
        ].map(([x, y]) => (
          <group key={`${x}${y}`} position={[x, y, -1.1]}>
            <Stretcher />
          </group>
        ))}
        <group position={[0, 0.78, 0.6]} scale={0.82}>
          <Soldier color="#e7e4dc" />
        </group>
      </>
    );
  if (variant === 'utility')
    return [-2.4, -1.2, 0].map((z, i) => (
      <mesh key={z} position={[0, 1.15, z]} castShadow>
        <boxGeometry args={[1.5, 0.75, 1.0]} />
        <meshStandardMaterial color={i === 1 ? '#6b6a4b' : '#7d6a45'} roughness={1} />
      </mesh>
    ));
  return null;
}

export default function Vayu({ doors = 0, rpm = 1, variant = 'troops', seatFrom = 0, seatTo = 12, highlight = null, lights = true }) {
  const nose = useMemo(() => loft(NOSE, { ring: boxy, caps: false }), []);
  const cabin = useMemo(() => loft(CABIN, { ring: boxy, skip: [2, 7], caps: false }), []);
  const tail = useMemo(() => loft(TAIL, { ring: boxy, caps: false }), []);
  const canopy = useMemo(() => loft(CANOPY, { ring: boxy }), []);
  const fin = useMemo(() => plate([[0, 0], [0.95, 0], [1.45, 1.9], [0.8, 1.95]], 0.1), []);

  const rotor = useRef();
  const disc = useRef();
  const tr = useRef();
  const doorR = useRef();
  const doorL = useRef();
  const beacon = useRef();
  const openRef = useRef(doors);
  const spinRef = useRef(rpm);

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05);
    openRef.current += (doors - openRef.current) * Math.min(1, d * 2.2);
    spinRef.current += (rpm - spinRef.current) * Math.min(1, d * 0.8);
    const s = spinRef.current;
    if (rotor.current) rotor.current.rotation.y -= d * 30 * s;
    if (tr.current) tr.current.rotation.x += d * 70 * s;
    if (disc.current) disc.current.material.opacity = 0.14 * THREE.MathUtils.smoothstep(s, 0.4, 1);
    const o = openRef.current;
    const len = DOOR.z1 - DOOR.z0;
    if (doorR.current) doorR.current.position.set(1.12 + 0.07 * Math.min(1, o * 4), DOOR.y, (DOOR.z0 + DOOR.z1) / 2 + len * o);
    if (doorL.current) doorL.current.position.set(-1.12 - 0.07 * Math.min(1, o * 4), DOOR.y, (DOOR.z0 + DOOR.z1) / 2 + len * o);
    if (beacon.current) beacon.current.visible = lights && state.clock.elapsedTime % 1.1 < 0.1;
  });

  const glow = (id) => (highlight === id ? '#0d2a3a' : '#000000');
  const paint = { color: '#4d554f', roughness: 0.62, metalness: 0.35, flatShading: true };
  const doorLen = DOOR.z1 - DOOR.z0;

  return (
    <group>
      <EPart offset={[0, 0, -1.4]}>
      <mesh geometry={nose} castShadow>
        <meshStandardMaterial {...paint} side={THREE.DoubleSide} />
      </mesh>
      </EPart>
      <mesh geometry={cabin} castShadow>
        <meshStandardMaterial {...paint} emissive={glow('cabin')} side={THREE.DoubleSide} />
      </mesh>
      <EPart offset={[0, 0.4, 2.5]}>
      <mesh geometry={tail} castShadow>
        <meshStandardMaterial {...paint} emissive={glow('protect')} side={THREE.DoubleSide} />
      </mesh>
      </EPart>
      <EPart offset={[0, 0.8, -1.8]} label="Glass cockpit" at={[0, 2.3, -3.9]} size={0.5}>
      <mesh geometry={canopy}>
        <meshPhysicalMaterial color="#0b1015" roughness={0.08} metalness={0.9} clearcoat={1} flatShading emissive={glow('cockpit')} />
      </mesh>
      </EPart>

      {/* cabin interior, fixed side panels and sliding doors */}
      <mesh position={[0, 1.42, -1.05]}>
        <boxGeometry args={[2.1, 1.3, 4.85]} />
        <meshStandardMaterial color="#33383c" side={THREE.BackSide} roughness={0.9} />
      </mesh>
      <group position={[0, 0.02, 0]}>
        <CabinFit variant={variant} from={seatFrom} to={seatTo} />
      </group>
      {[1.085, -1.085].map((x) => (
        <group key={x}>
          <mesh position={[x, DOOR.y, (-3.5 + DOOR.z0) / 2]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[DOOR.z0 + 3.5, 1.12]} />
            <meshStandardMaterial {...paint} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[x, DOOR.y, (DOOR.z1 + 1.4) / 2]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.4 - DOOR.z1, 1.12]} />
            <meshStandardMaterial {...paint} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {[doorR, doorL].map((ref, i) => (
        <EPart key={i} offset={[i ? -1.6 : 1.6, 0, 0]} label={i ? null : 'Sliding doors'} at={[1.15, 2.4, -0.6]} size={0.5}>
        <group ref={ref}>
          <mesh castShadow>
            <boxGeometry args={[0.05, DOOR.h + 0.08, doorLen]} />
            <meshStandardMaterial {...paint} emissive={glow('cabin')} />
          </mesh>
          <mesh position={[i ? -0.03 : 0.03, 0.2, -0.3]} rotation={[0, i ? -Math.PI / 2 : Math.PI / 2, 0]}>
            <planeGeometry args={[0.7, 0.45]} />
            <meshPhysicalMaterial color="#0d1318" roughness={0.1} metalness={0.8} />
          </mesh>
        </group>
        </EPart>
      ))}

      <EPart offset={[0, 1.2, 0.6]} label="Twin turboshafts" at={[0, 3.3, 1.2]} size={0.5}>
{/* engines and rotor */}
      <mesh position={[0, 2.68, 0.9]} castShadow>
        <boxGeometry args={[1.35, 0.5, 3.0]} />
        <meshStandardMaterial {...paint} emissive={glow('engines')} />
      </mesh>
      {[0.55, -0.55].map((x) => (
        <group key={x}>
          <mesh position={[x, 2.72, -0.62]}>
            <boxGeometry args={[0.38, 0.32, 0.06]} />
            <meshStandardMaterial color="#07090b" />
          </mesh>
          <mesh position={[x * 1.15, 2.78, 2.5]} rotation={[0.4, 0, 0]}>
            <cylinderGeometry args={[0.17, 0.2, 0.5, 10]} />
            <meshStandardMaterial color="#2a2522" emissive="#ff6a1a" emissiveIntensity={0.15 * rpm} />
          </mesh>
        </group>
      ))}
      </EPart>
      <EPart offset={[0, 2.4, 0]} label="Main rotor" at={[0, 4.1, 0.3]} size={0.5}>
<mesh position={[0, 3.15, 0.3]}>
        <cylinderGeometry args={[0.13, 0.2, 0.6, 8]} />
        <meshStandardMaterial color="#22272c" metalness={0.6} />
      </mesh>
      <group ref={rotor} position={[0, 3.5, 0.3]}>
        <mesh>
          <cylinderGeometry args={[0.32, 0.26, 0.22, 10]} />
          <meshStandardMaterial color="#262b30" metalness={0.6} flatShading />
        </mesh>
        {[0, 1, 2, 3].map((k) => (
          <group key={k} rotation={[0, (k * Math.PI) / 2, 0]}>
            <mesh position={[3.3, 0, 0]} rotation={[0.06, 0, -0.02]} castShadow>
              <boxGeometry args={[6.0, 0.06, 0.42]} />
              <meshStandardMaterial color="#20252a" emissive={glow('rotor')} />
            </mesh>
            <mesh position={[6.2, -0.02, 0]}>
              <boxGeometry args={[0.3, 0.065, 0.43]} />
              <meshStandardMaterial color="#d6b02a" />
            </mesh>
          </group>
        ))}
      </group>
      <mesh ref={disc} position={[0, 3.5, 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[6.3, 48]} />
        <meshBasicMaterial color="#9fb3c8" transparent opacity={0.1} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      </EPart>
      <EPart offset={[0, 0.4, 2.5]} label="Tail rotor & fin" at={[0.3, 4.6, 8.0]} size={0.5}>
{/* tail */}
      <mesh geometry={fin} position={[0, 1.88, 7.3]} rotation={[0, -Math.PI / 2, 0]} castShadow>
        <meshStandardMaterial {...paint} emissive={glow('tail')} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.85, 6.5]} castShadow>
        <boxGeometry args={[2.3, 0.06, 0.6]} />
        <meshStandardMaterial {...paint} />
      </mesh>
      <group position={[0.2, 3.25, 8.2]}>
        <group ref={tr}>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} rotation={[(k * Math.PI) / 2, 0, 0]} position={[0, 0, 0]}>
              <boxGeometry args={[0.04, 2.2, 0.16]} />
              <meshStandardMaterial color="#2a2f34" emissive={glow('tail')} />
            </mesh>
          ))}
        </group>
      </group>
      {['#f28c28', '#ffffff', '#138808'].map((c, i) =>
        [1, -1].map((s) => (
          <mesh key={`${c}${s}`} position={[0.056 * s, 3.1 - i * 0.15, 8.1]} rotation={[0, (s * Math.PI) / 2, 0]}>
            <planeGeometry args={[0.55, 0.15]} />
            <meshStandardMaterial color={c} side={THREE.DoubleSide} />
          </mesh>
        )),
      )}

      </EPart>
      {/* roundels */}
      {[1.095, -1.095].map((x) => (
        <group key={x} position={[x, 1.55, 0.85]} rotation={[0, 0, Math.PI / 2]}>
          {[
            [0.4, '#f28c28'],
            [0.26, '#ffffff'],
            [0.13, '#138808'],
          ].map(([r, c], i) => (
            <mesh key={c} position={[0, (x > 0 ? -1 : 1) * 0.004 * (i + 1), 0]}>
              <cylinderGeometry args={[r, r, 0.004, 24]} />
              <meshStandardMaterial color={c} />
            </mesh>
          ))}
        </group>
      ))}

      <EPart offset={[0, -1.2, 0]} label="Skids, EO/IR ball & hook" at={[0, -0.5, -1.2]} size={0.5}>
{/* skids, EO/IR ball, hook */}
      {[1.05, -1.05].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.08, -0.3]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 5.4, 8]} />
            <meshStandardMaterial color="#2b2f33" metalness={0.5} />
          </mesh>
          <mesh position={[x, 0.2, -3.1]} rotation={[-0.9, 0, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.45, 8]} />
            <meshStandardMaterial color="#2b2f33" />
          </mesh>
          {[-1.9, 1.4].map((z) => (
            <mesh key={z} position={[x * 0.78, 0.45, z]} rotation={[0, 0, x > 0 ? 0.5 : -0.5]}>
              <cylinderGeometry args={[0.055, 0.055, 0.85, 8]} />
              <meshStandardMaterial color="#2b2f33" />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 0.72, -4.3]}>
        <sphereGeometry args={[0.21, 14, 10]} />
        <meshStandardMaterial color="#1b1f23" metalness={0.5} roughness={0.3} emissive={glow('eoir')} />
      </mesh>
      <mesh position={[VAYU_HOOK[0], 0.7, VAYU_HOOK[2]]}>
        <boxGeometry args={[0.22, 0.14, 0.3]} />
        <meshStandardMaterial color="#202326" emissive={glow('hook')} />
      </mesh>

      </EPart>
      {lights && (
        <>
          <mesh position={[1.16, 1.0, 1.2]}>
            <sphereGeometry args={[0.045, 8, 6]} />
            <meshBasicMaterial color="#29ff6a" />
          </mesh>
          <mesh position={[-1.16, 1.0, 1.2]}>
            <sphereGeometry args={[0.045, 8, 6]} />
            <meshBasicMaterial color="#ff2d2d" />
          </mesh>
          <mesh ref={beacon} position={[0, 0.74, 1.0]}>
            <sphereGeometry args={[0.07, 8, 6]} />
            <meshBasicMaterial color="#ff3b30" />
          </mesh>
        </>
      )}
    </group>
  );
}
