'use client';

import { forwardRef } from 'react';

// Simple loads and people for the helicopter scenes. Each sits on y = 0
// with its front toward -Z.

const OLIVE = '#56603b';
const DARK = '#1c1f22';

export function Vehicle4x4({ color = OLIVE }) {
  return (
    <group>
      <mesh position={[0, 1.0, 0.3]} castShadow>
        <boxGeometry args={[2.1, 0.9, 3.4]} />
        <meshStandardMaterial color={color} roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 1.75, -0.2]} castShadow>
        <boxGeometry args={[1.95, 0.7, 1.9]} />
        <meshStandardMaterial color={color} roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 1.75, -1.16]} rotation={[0.25, 0, 0]}>
        <planeGeometry args={[1.8, 0.6]} />
        <meshStandardMaterial color="#1b2733" roughness={0.2} metalness={0.6} side={2} />
      </mesh>
      <mesh position={[0, 0.85, -1.65]}>
        <boxGeometry args={[2.1, 0.6, 0.9]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      {[
        [1.0, -1.25],
        [-1.0, -1.25],
        [1.0, 1.25],
        [-1.0, 1.25],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.42, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.42, 0.42, 0.32, 14]} />
          <meshStandardMaterial color={DARK} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

// 155 mm towed howitzer in travel order.
export function Howitzer() {
  return (
    <group>
      <mesh position={[0, 0.9, 0.4]} castShadow>
        <boxGeometry args={[1.6, 0.6, 2.4]} />
        <meshStandardMaterial color={OLIVE} flatShading />
      </mesh>
      <mesh position={[0, 1.35, -1.6]} rotation={[Math.PI / 2 - 0.05, 0, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 5.2, 10]} />
        <meshStandardMaterial color={OLIVE} />
      </mesh>
      <mesh position={[0, 1.4, -4.1]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.4, 10]} />
        <meshStandardMaterial color={OLIVE} />
      </mesh>
      {[0.55, -0.55].map((x) => (
        <mesh key={x} position={[x, 0.45, 2.6]} rotation={[0, x > 0 ? -0.12 : 0.12, 0]} castShadow>
          <boxGeometry args={[0.2, 0.2, 3.6]} />
          <meshStandardMaterial color={OLIVE} />
        </mesh>
      ))}
      {[0.95, -0.95].map((x) => (
        <mesh key={x} position={[x, 0.5, 0.4]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.5, 0.5, 0.3, 14]} />
          <meshStandardMaterial color={DARK} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

export function Container({ length = 6 }) {
  return (
    <group>
      <mesh position={[0, 1.3, 0]} castShadow>
        <boxGeometry args={[2.4, 2.5, length]} />
        <meshStandardMaterial color="#8a5a2e" roughness={0.8} />
      </mesh>
      {Array.from({ length: Math.round(length * 2) }, (_, i) => (
        <mesh key={i} position={[1.21, 1.3, -length / 2 + 0.25 + i * 0.5]}>
          <boxGeometry args={[0.03, 2.3, 0.12]} />
          <meshStandardMaterial color="#6f4724" />
        </mesh>
      ))}
    </group>
  );
}

export function Bladders({ count = 3 }) {
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} position={[0, 0.55, -3.4 + i * 3.4]} scale={[1.3, 0.55, 1.6]} castShadow>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color="#4e5236" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

export function ReliefPallets({ count = 4 }) {
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <group key={i} position={[0, 0, -4.5 + i * 3]}>
          <mesh position={[0, 0.08, 0]}>
            <boxGeometry args={[1.8, 0.16, 1.8]} />
            <meshStandardMaterial color="#8b6c42" />
          </mesh>
          <mesh position={[0, 0.85, 0]} castShadow>
            <boxGeometry args={[1.6, 1.4, 1.6]} />
            <meshStandardMaterial color={i % 2 ? '#c9b48a' : '#d8d2c4'} roughness={0.9} />
          </mesh>
          <mesh position={[0.81, 0.95, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.6, 0.6]} />
            <meshBasicMaterial color={i % 2 ? '#c62828' : '#ffffff'} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Supplies in a cargo net, slung under a helicopter.
export function CargoNet() {
  return (
    <group>
      <mesh position={[0, 0.7, 0]} castShadow>
        <boxGeometry args={[2.0, 1.4, 2.0]} />
        <meshStandardMaterial color="#6b6a4b" roughness={1} flatShading />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[2.06, 1.46, 2.06]} />
        <meshStandardMaterial color="#2b2a21" wireframe />
      </mesh>
    </group>
  );
}

export const Soldier = forwardRef(function Soldier({ color = '#4b5a37' }, ref) {
  return (
    <group ref={ref}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[0.36, 1.0, 0.26]} />
        <meshStandardMaterial color="#3c4a2e" roughness={1} />
      </mesh>
      <mesh position={[0, 1.25, 0]}>
        <boxGeometry args={[0.46, 0.6, 0.3]} />
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
      <mesh position={[0, 1.27, 0.2]}>
        <boxGeometry args={[0.36, 0.45, 0.16]} />
        <meshStandardMaterial color="#2f3a24" roughness={1} />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <sphereGeometry args={[0.15, 10, 8]} />
        <meshStandardMaterial color="#8a6a4f" />
      </mesh>
      <mesh position={[0, 1.78, 0]}>
        <sphereGeometry args={[0.18, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#3a4529" />
      </mesh>
      <mesh position={[0.2, 1.15, -0.25]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.06, 0.06, 0.8]} />
        <meshStandardMaterial color="#111" />
      </mesh>
    </group>
  );
});

export function Stretcher() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.55, 0.06, 2.0]} />
        <meshStandardMaterial color="#5d6b4e" />
      </mesh>
      <mesh position={[0, 0.12, -0.3]}>
        <boxGeometry args={[0.45, 0.18, 1.3]} />
        <meshStandardMaterial color="#d9d6cc" />
      </mesh>
      <mesh position={[0, 0.16, 0.6]}>
        <sphereGeometry args={[0.12, 8, 6]} />
        <meshStandardMaterial color="#8a6a4f" />
      </mesh>
    </group>
  );
}
