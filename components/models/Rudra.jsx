'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';
import { EPart } from './Explode';

// RudraStealth-X, built in code from the blueprint: faceted fuselage,
// five-blade main rotor, ducted tail fan, gull-wing weapons bays and a
// nose sensor turret with chain cannon. Nose points to -Z, ~17.5 m long.

// [z, halfWidth, top, chine, bottom] fuselage stations.
const BODY = [
  [-8.05, 0.12, -0.55, -0.72, -0.86],
  [-7.3, 0.55, -0.05, -0.5, -1.08],
  [-5.9, 0.92, 0.55, -0.3, -1.3],
  [-3.5, 1.15, 1.35, -0.18, -1.42],
  [-1.5, 1.45, 1.5, -0.1, -1.45],
  [1.0, 1.4, 1.72, 0.0, -1.3],
  [3.0, 1.0, 1.35, 0.12, -0.9],
  [4.6, 0.55, 0.95, 0.32, -0.2],
  [7.6, 0.38, 0.82, 0.42, 0.02],
  [9.0, 0.26, 0.74, 0.42, 0.14],
];

const CANOPY = [
  [-6.35, 0.4, 0.5, 0.42, 0.35],
  [-5.1, 0.78, 1.35, 0.78, 0.45],
  [-3.6, 0.88, 1.78, 1.0, 0.8],
  [-2.7, 0.55, 1.62, 1.3, 1.25],
];

// Eight-point ring: top, shoulder, chine, lower, bottom, mirrored.
function ring([, w, t, c, b]) {
  const half = [
    [0, t],
    [w * 0.58, t - (t - c) * 0.15],
    [w, c],
    [w * 0.6, b + (c - b) * 0.12],
    [0, b],
  ];
  const full = [...half];
  for (let i = half.length - 2; i > 0; i--) full.push([-half[i][0], half[i][1]]);
  return full;
}

// Lofts the stations into a flat-shaded (faceted) mesh with end caps.
function loft(stations) {
  const rings = stations.map((s) => ring(s).map(([x, y]) => new THREE.Vector3(x, y, s[0])));
  const n = rings[0].length;
  const pos = [];
  const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let r = 0; r < rings.length - 1; r++) {
    const A = rings[r];
    const B = rings[r + 1];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(A[i], A[j], B[i]);
      tri(A[j], B[j], B[i]);
    }
  }
  const capCenter = (R) => R.reduce((v, p) => v.add(p), new THREE.Vector3()).multiplyScalar(1 / n);
  const first = rings[0];
  const last = rings[rings.length - 1];
  const c0 = capCenter(first);
  const c1 = capCenter(last);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(c0, first[j], first[i]);
    tri(c1, last[i], last[j]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  // Winding check: make normals point away from the centreline.
  const p = geo.attributes.position;
  const nrm = geo.attributes.normal;
  let out = 0;
  for (let i = 0; i < p.count; i += 9) out += p.getX(i) * nrm.getX(i) + p.getY(i) * nrm.getY(i);
  if (out < 0) {
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1);
      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, x, y, z);
    }
    geo.computeVertexNormals();
  }
  return geo;
}

function plate(points, depth = 0.08) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

const PAINT = { color: '#3a434e', roughness: 0.62, metalness: 0.45, flatShading: true };

function Missile({ position }) {
  return (
    <group position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 1.6, 10]} />
        <meshStandardMaterial color="#d9dcdf" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0, -0.95]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.085, 0.3, 10]} />
        <meshStandardMaterial color="#e5e1d8" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, -0.72]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.087, 0.087, 0.06, 10]} />
        <meshStandardMaterial color="#c98b2b" />
      </mesh>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[0, 0, 0.66]} rotation={[0, 0, (k * Math.PI) / 2 + Math.PI / 4]}>
          <boxGeometry args={[0.36, 0.012, 0.22]} />
          <meshStandardMaterial color="#9aa0a6" />
        </mesh>
      ))}
    </group>
  );
}

// One side's gull-wing door, cavity and launch rail. Built for the right
// side (+x); the left side is the same group mirrored.
const HINGE = [1.44, -0.12];
const LOWER = [0.86, -1.18];
const DOOR_LEN = Math.hypot(LOWER[0] - HINGE[0], LOWER[1] - HINGE[1]);
const CLOSED = Math.atan2(LOWER[0] - HINGE[0], -(LOWER[1] - HINGE[1])); // ≈ -0.5 rad
const OPEN = 1.75;
const BAY_Z = -0.95;
const BAY_LEN = 3.0;

function Bay({ openRef, side, spent, paint }) {
  const door = useRef();
  const rail = useRef();
  useFrame(() => {
    const o = openRef.current;
    if (door.current) door.current.rotation.z = CLOSED + (OPEN - CLOSED) * o;
    if (rail.current) {
      const e = THREE.MathUtils.smoothstep(o, 0.45, 1);
      rail.current.position.set(0.95 + 0.62 * e, -0.66 - 0.12 * e, BAY_Z);
    }
  });
  const missiles = side === 'R' ? [0, 2] : [1, 3];
  return (
    <group scale={[side === 'R' ? 1 : -1, 1, 1]}>
      {/* dark cavity on the lower facet */}
      <mesh
        position={[(HINGE[0] + LOWER[0]) / 2 + 0.01, (HINGE[1] + LOWER[1]) / 2, BAY_Z]}
        rotation={[0, 0, CLOSED]}
      >
        <boxGeometry args={[0.02, DOOR_LEN * 0.96, BAY_LEN * 0.96]} />
        <meshStandardMaterial color="#07090c" roughness={1} />
      </mesh>
      <group ref={door} position={[HINGE[0], HINGE[1], BAY_Z]} rotation={[0, 0, CLOSED]}>
        <mesh position={[0.03, -DOOR_LEN / 2, 0]}>
          <boxGeometry args={[0.05, DOOR_LEN, BAY_LEN]} />
          <meshStandardMaterial {...paint} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group ref={rail}>
        <mesh>
          <boxGeometry args={[0.06, 0.06, 2.4]} />
          <meshStandardMaterial color="#4a525c" metalness={0.6} roughness={0.4} />
        </mesh>
        {missiles.map((m, k) =>
          spent > m ? null : <Missile key={m} position={[0.02, k === 0 ? 0.13 : -0.13, 0.1]} />,
        )}
      </group>
    </group>
  );
}

function Roundel({ position, rotation, r = 0.32 }) {
  return (
    <group position={position} rotation={rotation}>
      {[
        [r, '#f28c28'],
        [r * 0.66, '#ffffff'],
        [r * 0.33, '#138808'],
      ].map(([rad, col], i) => (
        <mesh key={col} position={[0, 0.004 * (i + 1), 0]}>
          <cylinderGeometry args={[rad, rad, 0.004, 28]} />
          <meshStandardMaterial color={col} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

export default function Rudra({
  bay = 0,
  rpm = 1,
  gear = false,
  edges = false,
  spent = 0,
  highlight = null,
  lights = true,
}) {
  const body = useMemo(() => loft(BODY), []);
  const canopy = useMemo(() => loft(CANOPY), []);
  const fin = useMemo(
    () => plate([[0, 0], [1.4, 0], [1.9, 2.3], [1.0, 2.35]], 0.12),
    [],
  );

  const rotor = useRef();
  const fan = useRef();
  const disc = useRef();
  const turret = useRef();
  const beacon = useRef();
  const gearGroup = useRef();
  const openRef = useRef(bay);
  const gearRef = useRef(gear ? 1 : 0);
  const spinRef = useRef(rpm);

  const paint = useMemo(
    () => ({ ...PAINT, emissive: highlight === 'skin' || highlight === 'bay' ? '#0d2a3a' : '#000000' }),
    [highlight],
  );

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05);
    openRef.current += (bay - openRef.current) * Math.min(1, d * 2.6);
    gearRef.current += ((gear ? 1 : 0) - gearRef.current) * Math.min(1, d * 2);
    spinRef.current += (rpm - spinRef.current) * Math.min(1, d * 0.8);
    const s = spinRef.current;
    if (rotor.current) rotor.current.rotation.y -= d * 26 * s;
    if (fan.current) fan.current.rotation.x += d * 60 * s;
    if (disc.current) disc.current.material.opacity = 0.16 * THREE.MathUtils.smoothstep(s, 0.4, 1);
    if (turret.current) turret.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.6;
    if (beacon.current) beacon.current.visible = lights && state.clock.elapsedTime % 1.2 < 0.12;
    if (gearGroup.current) {
      const g = gearRef.current;
      gearGroup.current.position.y = -0.55 * (1 - g);
      gearGroup.current.visible = g > 0.05;
    }
  });

  const edgeColor = '#4fc3ff';

  return (
    <group>
      {/* fuselage */}
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial {...paint} />
        {edges && <Edges threshold={12} color={edgeColor} />}
      </mesh>

      <EPart offset={[0, 1.4, -1]} label="Tandem cockpit" at={[0, 2.3, -4.2]}>
{/* canopy */}
      <mesh geometry={canopy} castShadow>
        <meshPhysicalMaterial
          color="#0c1116"
          roughness={0.08}
          metalness={0.9}
          clearcoat={1}
          flatShading
          emissive={highlight === 'cockpit' ? '#0d2a3a' : '#000000'}
        />
        {edges && <Edges threshold={12} color={edgeColor} />}
      </mesh>
      {/* canopy frame */}
      <mesh position={[0, 1.45, -4.3]} rotation={[0.42, 0, 0]}>
        <boxGeometry args={[0.04, 0.04, 1.5]} />
        <meshStandardMaterial color="#1b2027" />
      </mesh>

      </EPart>
      {/* engine nacelles, intakes and exhausts */}
      {[1, -1].map((sx) => (
        <EPart key={sx} offset={[sx * 1.3, 1.0, 0]} label={sx > 0 ? 'Engines & IR suppression' : null} at={[0.9, 2.7, 1.6]}>
        <group>
          <mesh position={[0.72 * sx, 1.72, 1.6]} rotation={[0, 0, -0.35 * sx]} castShadow>
            <boxGeometry args={[0.75, 0.55, 2.6]} />
            <meshStandardMaterial {...paint} emissive={highlight === 'engines' ? '#0d2a3a' : '#000000'} />
            {edges && <Edges threshold={12} color={edgeColor} />}
          </mesh>
          <mesh position={[0.95 * sx, 1.72, 0.25]} rotation={[0.35, 0, -0.35 * sx]}>
            <boxGeometry args={[0.5, 0.36, 0.3]} />
            <meshStandardMaterial color="#05070a" roughness={1} />
          </mesh>
          <mesh position={[0.7 * sx, 1.98, 2.85]} rotation={[-0.5, 0, -0.35 * sx]}>
            <boxGeometry args={[0.42, 0.06, 0.5]} />
            <meshStandardMaterial color="#1a0f08" emissive="#ff6a1a" emissiveIntensity={0.35 * rpm} />
          </mesh>
        </group>
        </EPart>
      ))}

      <EPart offset={[0, 0.5, 2.8]} label="EW suite" at={[0, 2.4, 1.2]}>
{/* EW / datalink fairing on the spine */}
      <mesh position={[0, 1.88, 1.2]} castShadow>
        <boxGeometry args={[0.45, 0.22, 1.4]} />
        <meshStandardMaterial {...paint} emissive={highlight === 'ew' ? '#0d2a3a' : '#000000'} />
      </mesh>

      </EPart>
      <EPart offset={[0, 2.6, 0]} label="Low-noise main rotor" at={[0, 3.3, 0.2]}>
{/* rotor mast, hub, blades and blur disc */}
      <mesh position={[0, 2.15, 0.2]}>
        <cylinderGeometry args={[0.16, 0.24, 0.6, 8]} />
        <meshStandardMaterial color="#1d2229" metalness={0.6} roughness={0.4} flatShading />
      </mesh>
      <group ref={rotor} position={[0, 2.5, 0.2]}>
        <mesh>
          <cylinderGeometry args={[0.38, 0.3, 0.22, 10]} />
          <meshStandardMaterial color="#20262e" metalness={0.6} roughness={0.35} flatShading />
        </mesh>
        {[0, 1, 2, 3, 4].map((k) => (
          <group key={k} rotation={[0, (k * Math.PI * 2) / 5, 0]}>
            <mesh position={[3.85, 0.02, 0]} rotation={[0.06, 0, 0]} castShadow>
              <boxGeometry args={[7.1, 0.06, 0.46]} />
              <meshStandardMaterial
                color="#1f252c"
                roughness={0.55}
                metalness={0.35}
                emissive={highlight === 'rotor' ? '#0d2a3a' : '#000000'}
              />
            </mesh>
            {/* swept anhedral tip */}
            <mesh position={[7.55, -0.03, 0.08]} rotation={[0.06, 0.35, -0.12]}>
              <boxGeometry args={[0.5, 0.05, 0.36]} />
              <meshStandardMaterial color="#c9a227" />
            </mesh>
          </group>
        ))}
      </group>
      <mesh ref={disc} position={[0, 2.52, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[7.4, 48]} />
        <meshBasicMaterial color="#9fb3c8" transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      </EPart>
      <EPart offset={[0, -1.2, -2]} label="Sensor turret & cannon" at={[0, -1.9, -6]}>
{/* nose sensor turret and chain cannon */}
      <group ref={turret} position={[0, -1.02, -6.7]}>
        <mesh>
          <sphereGeometry args={[0.33, 14, 10]} />
          <meshStandardMaterial color="#1a1f25" metalness={0.5} roughness={0.4} flatShading />
        </mesh>
        <mesh position={[0, 0, -0.3]}>
          <circleGeometry args={[0.16, 16]} />
          <meshPhysicalMaterial color="#1b3a4a" roughness={0.05} metalness={1} emissive={highlight === 'sensors' ? '#1d5f80' : '#06141c'} />
        </mesh>
      </group>
      <group position={[0, -1.38, -5.25]}>
        <mesh>
          <cylinderGeometry args={[0.2, 0.24, 0.26, 10]} />
          <meshStandardMaterial color="#1a1f25" metalness={0.5} flatShading />
        </mesh>
        <mesh position={[0, -0.06, -0.8]} rotation={[Math.PI / 2 + 0.06, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.06, 1.5, 8]} />
          <meshStandardMaterial
            color="#30353b"
            metalness={0.8}
            roughness={0.3}
            emissive={highlight === 'cannon' ? '#1d5f80' : '#000000'}
          />
        </mesh>
      </group>

      </EPart>
      <EPart offset={[0, -1.5, 0.6]} label="Internal weapons bays" at={[-0.6, -3.1, 2.4]}>
{/* weapons bays */}
      <Bay openRef={openRef} side="R" spent={spent} paint={paint} />
      <Bay openRef={openRef} side="L" spent={spent} paint={paint} />

      </EPart>
      <EPart offset={[0, 0.4, 3]} label="Tail & ducted fan" at={[0, 2.3, 8.3]}>
{/* canted fin, stabilisers and ducted fan */}
      <mesh geometry={fin} position={[0, 0.62, 7.2]} rotation={[0, -Math.PI / 2, 0]} castShadow>
        <meshStandardMaterial {...paint} side={THREE.DoubleSide} />
        {edges && <Edges threshold={12} color={edgeColor} />}
      </mesh>
      {[1, -1].map((sx) => (
        <mesh key={sx} position={[0.75 * sx, 0.62, 6.7]} rotation={[0, -0.25 * sx, 0.14 * sx]} castShadow>
          <boxGeometry args={[1.2, 0.06, 0.75]} />
          <meshStandardMaterial {...paint} />
        </mesh>
      ))}
      <group position={[0.22, 1.02, 8.35]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.72, 0.17, 8, 16]} />
          <meshStandardMaterial {...paint} emissive={highlight === 'tail' ? '#0d2a3a' : '#000000'} />
        </mesh>
        <group ref={fan}>
          {Array.from({ length: 9 }, (_, k) => (
            <mesh key={k} rotation={[(k * Math.PI * 2) / 9, 0, 0]} position={[0, 0, 0]}>
              <boxGeometry args={[0.03, 0.66, 0.12]} />
              <meshStandardMaterial color="#3a424b" metalness={0.5} />
            </mesh>
          ))}
        </group>
      </group>

      </EPart>
      {/* markings: roundels and fin flash */}
      {[1, -1].map((sx) => (
        <Roundel key={sx} position={[1.12 * sx, 0.62, -2.1]} rotation={[0, 0, -1.13 * sx]} r={0.3} />
      ))}
      <EPart offset={[0, 0.4, 3]}>
      {[1, -1].map((sx) =>
        ['#f28c28', '#ffffff', '#138808'].map((col, i) => (
          <mesh key={`${sx}${col}`} position={[0.075 * sx, 2.0 - i * 0.16, 8.3]} rotation={[0, (sx * Math.PI) / 2, 0]}>
            <planeGeometry args={[0.6, 0.16]} />
            <meshStandardMaterial color={col} side={THREE.DoubleSide} />
          </mesh>
        )),
      )}
      </EPart>

      {/* lights */}
      {lights && (
        <>
          <mesh position={[1.46, -0.05, -1.5]}>
            <sphereGeometry args={[0.05, 8, 6]} />
            <meshBasicMaterial color="#29ff6a" />
          </mesh>
          <mesh position={[-1.46, -0.05, -1.5]}>
            <sphereGeometry args={[0.05, 8, 6]} />
            <meshBasicMaterial color="#ff2d2d" />
          </mesh>
          <mesh ref={beacon} position={[0, -1.47, -1.0]}>
            <sphereGeometry args={[0.07, 8, 6]} />
            <meshBasicMaterial color="#ff3b30" />
          </mesh>
        </>
      )}

      {/* retractable wheels */}
      <EPart offset={[0, -1.4, -0.6]} label="Retractable wheels" at={[1.2, -2.0, 0.9]}>
      <group ref={gearGroup}>
        {[
          [1.0, 0.9],
          [-1.0, 0.9],
          [0, -5.4],
        ].map(([x, z]) => (
          <group key={`${x}${z}`} position={[x, -1.55, z]}>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 0.6, 6]} />
              <meshStandardMaterial color="#888" metalness={0.8} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.28, 0.28, 0.2, 14]} />
              <meshStandardMaterial color="#111" roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>
      </EPart>

    </group>
  );
}
