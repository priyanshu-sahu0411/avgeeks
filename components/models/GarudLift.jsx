'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EPart } from './Explode';
import { loft, boxy } from './geometry';
import { Vehicle4x4, Howitzer, Container, Bladders, ReliefPallets } from './Cargo';

// GarudLift-X tandem-rotor heavy-lift helicopter, built in code from the
// blueprint. Nose toward -Z, wheels on the ground at y = 0, ~30 m long
// with rotors. 1 unit ≈ 1 m.

const BODY = [
  [-14.75, 0.05, 2.3, 0, 1.6],
  [-14.6, 0.7, 2.55, 0, 1.3],
  [-13.9, 1.4, 3.15, 0, 1.0],
  [-12.6, 1.85, 3.55, 0, 0.9],
  [-11.0, 1.9, 3.65, 0, 0.9],
  [8.5, 1.9, 3.65, 0, 0.9],
];
const AFT = [
  [8.5, 1.9, 3.65, 0, 0.9],
  [12.2, 1.55, 3.75, 0, 2.6],
];
const CANOPY = [
  [-14.7, 0.6, 2.62, 0, 2.05],
  [-13.95, 1.46, 3.22, 0, 2.05],
  [-12.5, 1.9, 3.6, 0, 2.3],
];
const FWD_PYLON = [
  [-13.2, 0.45, 3.7, 0, 3.4],
  [-12.1, 0.85, 5.3, 0, 3.4],
  [-9.6, 0.85, 5.3, 0, 3.4],
  [-8.4, 0.35, 3.9, 0, 3.4],
];
const AFT_PYLON = [
  [4.2, 0.5, 3.8, 0, 3.5],
  [6.8, 0.98, 7.2, 0, 3.5],
  [11.0, 0.9, 7.45, 0, 3.5],
  [12.5, 0.4, 6.5, 0, 3.6],
];

const HINGE = [0.95, 8.5]; // y, z
const RAMP_LEN = 4.05;
const RAMP_CLOSED = -0.42;
const RAMP_OPEN = 0.237;

export const GARUD_HOOK = [0, 0.75, -1.0];
export const GARUD_FWD_HUB = [0, 6.25, -11.0];
export const GARUD_AFT_HUB = [0, 7.95, 9.4];

function Rotor({ position, dir, spinRef, highlight }) {
  const g = useRef();
  const disc = useRef();
  useFrame((_, dt) => {
    const s = spinRef.current;
    if (g.current) g.current.rotation.y += dir * Math.min(dt, 0.05) * 18 * s;
    if (disc.current) disc.current.material.opacity = 0.13 * THREE.MathUtils.smoothstep(s, 0.4, 1);
  });
  return (
    <group position={position}>
      <group ref={g}>
        <mesh>
          <cylinderGeometry args={[0.45, 0.38, 0.35, 10]} />
          <meshStandardMaterial color="#2a2f35" metalness={0.6} roughness={0.4} flatShading />
        </mesh>
        {[0, 1, 2].map((k) => (
          <group key={k} rotation={[0, (k * Math.PI * 2) / 3, 0]}>
            <mesh position={[5.6, 0, 0]} rotation={[0.05, 0, -0.02]} castShadow>
              <boxGeometry args={[10.4, 0.09, 0.85]} />
              <meshStandardMaterial color="#23282e" roughness={0.6} emissive={highlight ? '#0d2a3a' : '#000'} />
            </mesh>
            <mesh position={[10.5, -0.02, 0]}>
              <boxGeometry args={[0.5, 0.095, 0.86]} />
              <meshStandardMaterial color="#d6b02a" />
            </mesh>
          </group>
        ))}
      </group>
      <mesh ref={disc} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[10.65, 56]} />
        <meshBasicMaterial color="#9fb3c8" transparent opacity={0.1} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function CargoLoad({ id }) {
  // Loads face +Z so they drive or roll straight out of the ramp.
  if (id === 'vehicle')
    return (
      <group rotation={[0, Math.PI, 0]}>
        <group position={[0, 0, -2.6]}>
          <Vehicle4x4 />
        </group>
        <group position={[0, 0, 2.6]}>
          <Vehicle4x4 color="#5e6447" />
        </group>
      </group>
    );
  if (id === 'artillery')
    return (
      <group rotation={[0, Math.PI, 0]} position={[0, 0, 0.5]}>
        <Howitzer />
      </group>
    );
  if (id === 'container') return <Container length={6} />;
  if (id === 'bladders') return <Bladders count={3} />;
  if (id === 'relief') return <ReliefPallets count={4} />;
  return null;
}

export default function GarudLift({ ramp = 0, rpm = 1, cargo = null, highlight = null, lights = true, cargoZ = 1.5 }) {
  const body = useMemo(() => loft(BODY, { ring: boxy, caps: false }), []);
  const aft = useMemo(() => loft(AFT, { ring: boxy, skip: [4, 5], caps: false }), []);
  const canopy = useMemo(() => loft(CANOPY, { ring: boxy }), []);
  const fwdPylon = useMemo(() => loft(FWD_PYLON, { ring: boxy }), []);
  const aftPylon = useMemo(() => loft(AFT_PYLON, { ring: boxy }), []);

  const rampRef = useRef();
  const openRef = useRef(ramp);
  const spinRef = useRef(rpm);
  const beacon = useRef();

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05);
    openRef.current += (ramp - openRef.current) * Math.min(1, d * 1.8);
    spinRef.current += (rpm - spinRef.current) * Math.min(1, d * 0.8);
    if (rampRef.current) rampRef.current.rotation.x = RAMP_CLOSED + (RAMP_OPEN - RAMP_CLOSED) * openRef.current;
    if (beacon.current) beacon.current.visible = lights && state.clock.elapsedTime % 1.3 < 0.12;
  });

  const glow = (id) => (highlight === id ? '#0d2a3a' : '#000000');
  const paint = { color: '#4b535b', roughness: 0.66, metalness: 0.35, flatShading: true };

  return (
    <group>
      {/* fuselage and aft section */}
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial {...paint} emissive={glow('cabin')} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={aft} castShadow>
        <meshStandardMaterial {...paint} emissive={glow('ramp')} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 3.18, 12.2]}>
        <planeGeometry args={[3.0, 1.1]} />
        <meshStandardMaterial {...paint} side={THREE.DoubleSide} />
      </mesh>

      {/* cargo hold interior */}
      <mesh position={[0, 2.27, -1.25]}>
        <boxGeometry args={[3.5, 2.55, 19.5]} />
        <meshStandardMaterial color="#3a3f44" side={THREE.BackSide} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.01, -1.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.2, 19.4]} />
        <meshStandardMaterial color="#5a5f62" roughness={0.8} />
      </mesh>
      {[-8, -4, 0, 4, 8].map((z) => (
        <mesh key={z} position={[0, 3.5, z]}>
          <boxGeometry args={[0.8, 0.04, 0.25]} />
          <meshBasicMaterial color="#ffe9b8" />
        </mesh>
      ))}
      {[1.55, -1.55].map((x) =>
        Array.from({ length: 14 }, (_, i) => (
          <mesh key={`${x}${i}`} position={[x, 1.45, -9 + i * 1.2]}>
            <boxGeometry args={[0.35, 0.08, 0.9]} />
            <meshStandardMaterial color="#7a2a24" />
          </mesh>
        )),
      )}
      {cargo && (
        <group position={[0, 1.02, cargoZ]}>
          <CargoLoad id={cargo} />
        </group>
      )}

      <EPart offset={[0, -1.5, 5]} label="Rear loading ramp" at={[0, 1.4, 12.6]} size={0.9}>
{/* rear ramp */}
      <group ref={rampRef} position={[0, HINGE[0], HINGE[1]]} rotation={[RAMP_CLOSED, 0, 0]}>
        <mesh position={[0, 0.06, RAMP_LEN / 2]} castShadow>
          <boxGeometry args={[3.3, 0.12, RAMP_LEN]} />
          <meshStandardMaterial {...paint} emissive={glow('ramp')} />
        </mesh>
        <mesh position={[0, 0.125, RAMP_LEN / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.0, RAMP_LEN - 0.2]} />
          <meshStandardMaterial color="#62676a" roughness={0.7} />
        </mesh>
      </group>

      </EPart>
      <EPart offset={[0, 1.8, -3]} label="Fly-by-wire cockpit" at={[0, 4.4, -13.6]} size={0.9}>
{/* cockpit glass */}
      <mesh geometry={canopy}>
        <meshPhysicalMaterial color="#0b1015" roughness={0.08} metalness={0.9} clearcoat={1} flatShading emissive={glow('cockpit')} />
      </mesh>

      </EPart>
      {/* pylons, engines and rotors */}
      <EPart offset={[0, 2, -3]}>
      <mesh geometry={fwdPylon} castShadow>
        <meshStandardMaterial {...paint} emissive={glow('fwdrotor')} />
      </mesh>
      </EPart>
      <EPart offset={[0, 2, 3]}>
      <mesh geometry={aftPylon} castShadow>
        <meshStandardMaterial {...paint} emissive={glow('aftrotor')} />
      </mesh>
      </EPart>
      <EPart offset={[0, 5, -3]} label="Forward rotor" at={[0, 7.4, -11]} size={0.9}>
      <mesh position={[0, 5.75, -11.0]}>
        <cylinderGeometry args={[0.22, 0.3, 0.9, 8]} />
        <meshStandardMaterial color="#22272c" metalness={0.6} />
      </mesh>
      <Rotor position={GARUD_FWD_HUB} dir={1} spinRef={spinRef} highlight={highlight === 'fwdrotor'} />
      </EPart>
      <EPart offset={[0, 5, 3]} label="Aft rotor" at={[0, 9.2, 9.4]} size={0.9}>
      <mesh position={[0, 7.65, 9.4]}>
        <cylinderGeometry args={[0.22, 0.3, 0.7, 8]} />
        <meshStandardMaterial color="#22272c" metalness={0.6} />
      </mesh>
      <Rotor position={GARUD_AFT_HUB} dir={-1} spinRef={spinRef} highlight={highlight === 'aftrotor'} />
      </EPart>
      {[1.75, -1.75].map((x) => (
        <EPart key={x} offset={[x * 1.4, 2.5, 1.5]} label={x > 0 ? 'Turboshaft engines' : null} at={[x, 6.4, 7.4]} size={0.9}>
        <group position={[x, 5.0, 7.4]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.62, 0.55, 4.2, 14]} />
            <meshStandardMaterial {...paint} flatShading={false} emissive={glow('engines')} />
          </mesh>
          <mesh position={[0, 0, -2.11]}>
            <circleGeometry args={[0.5, 14]} />
            <meshStandardMaterial color="#090b0d" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, 2.12]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.42, 14]} />
            <meshStandardMaterial color="#1a0f08" emissive="#ff6a1a" emissiveIntensity={0.25 * rpm} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-Math.sign(x) * 0.55, 0, 0]}>
            <boxGeometry args={[0.6, 0.25, 2.8]} />
            <meshStandardMaterial {...paint} />
          </mesh>
        </group>
        </EPart>
      ))}

      <EPart offset={[0, -2.5, 0]} label="Sponsons, wheels & cargo hooks" at={[0, -0.4, -2]} size={0.9}>
{/* sponsons, wheels, hook */}
      {[2.05, -2.05].map((x) => (
        <mesh key={x} position={[x, 1.35, -2.0]} castShadow>
          <boxGeometry args={[0.55, 0.8, 14]} />
          <meshStandardMaterial {...paint} emissive={glow('defence')} />
        </mesh>
      ))}
      {[
        [1.55, -9.2],
        [-1.55, -9.2],
        [1.75, 6.0],
        [-1.75, 6.0],
      ].map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0.48, z]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.48, 0.48, 0.34, 16]} />
            <meshStandardMaterial color="#141516" roughness={1} />
          </mesh>
          <mesh position={[-Math.sign(x) * 0.1, 0.45, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.7, 6]} />
            <meshStandardMaterial color="#8a8f94" metalness={0.8} />
          </mesh>
        </group>
      ))}
      <mesh position={[GARUD_HOOK[0], 0.82, GARUD_HOOK[2]]}>
        <boxGeometry args={[0.35, 0.2, 0.5]} />
        <meshStandardMaterial color="#202326" metalness={0.7} emissive={glow('hook')} />
      </mesh>

      </EPart>
      {/* windows and markings */}
      {[1.905, -1.905].map((x) =>
        [-9, -6.5, -4, -1.5, 1, 3.5, 6].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 2.55, z]} rotation={[0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <planeGeometry args={[0.6, 0.6]} />
            <meshPhysicalMaterial color="#0d1318" roughness={0.1} metalness={0.8} />
          </mesh>
        )),
      )}
      {[1.915, -1.915].map((x) => (
        <group key={x} position={[x, 2.35, 4.6]} rotation={[0, 0, Math.PI / 2]}>
          {[
            [0.5, '#f28c28'],
            [0.33, '#ffffff'],
            [0.17, '#138808'],
          ].map(([r, c], i) => (
            <mesh key={c} position={[0, (x > 0 ? -1 : 1) * 0.004 * (i + 1), 0]}>
              <cylinderGeometry args={[r, r, 0.004, 28]} />
              <meshStandardMaterial color={c} />
            </mesh>
          ))}
        </group>
      ))}
      {[0.99, -0.99].map((x) =>
        ['#f28c28', '#ffffff', '#138808'].map((c, i) => (
          <mesh key={`${x}${c}`} position={[x, 6.4 - i * 0.28, 10.2]} rotation={[0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <planeGeometry args={[1.1, 0.28]} />
            <meshStandardMaterial color={c} side={THREE.DoubleSide} />
          </mesh>
        )),
      )}

      {lights && (
        <>
          <mesh position={[2.35, 1.35, -8.9]}>
            <sphereGeometry args={[0.07, 8, 6]} />
            <meshBasicMaterial color="#29ff6a" />
          </mesh>
          <mesh position={[-2.35, 1.35, -8.9]}>
            <sphereGeometry args={[0.07, 8, 6]} />
            <meshBasicMaterial color="#ff2d2d" />
          </mesh>
          <mesh ref={beacon} position={[0, 0.88, 2]}>
            <sphereGeometry args={[0.1, 8, 6]} />
            <meshBasicMaterial color="#ff3b30" />
          </mesh>
        </>
      )}
    </group>
  );
}
