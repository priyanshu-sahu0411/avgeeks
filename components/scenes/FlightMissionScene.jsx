'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Cloud, Clouds } from '@react-three/drei';
import * as THREE from 'three';
import Meridian, { ULD } from '@/components/models/Meridian';
import SkyEnv from '@/components/scenes/SkyEnv';
import { FLIGHT_LENGTH } from '@/lib/meridian';
import {
  flightState,
  phaseIndex,
  hudStats,
  RUNWAY,
  CRUISE_SCROLL,
  DOOR_Z,
  LOADER_X,
  ULD_COUNT,
  dollyX,
  platformHeight,
  uldPosition,
} from '@/lib/flight';

const UP = new THREE.Vector3(0, 1, 0);

// ---------------- airport ----------------

function Instanced({ items, size, color, emissive = false, rotY = 0 }) {
  const ref = useRef();
  useEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromAxisAngle(UP, rotY);
    items.forEach((p, i) => {
      m.compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1));
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [items, rotY]);
  return (
    <instancedMesh ref={ref} args={[null, null, items.length]} frustumCulled={false}>
      <boxGeometry args={size} />
      {emissive ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshStandardMaterial color={color} roughness={0.8} />}
    </instancedMesh>
  );
}

function Runway({ x = 0 }) {
  const m = useMemo(() => {
    const len = RUNWAY.threshold - RUNWAY.end;
    const dashes = [];
    for (let z = RUNWAY.threshold - 60; z > RUNWAY.end + 60; z -= 50) dashes.push([x, 0.05, z]);
    const keys = [];
    [RUNWAY.threshold - 18, RUNWAY.end + 18].forEach((z) =>
      [-1, 1].forEach((s) => [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => keys.push([x + s * (4.5 + i * 3.1), 0.05, z]))),
    );
    const tdz = [];
    [RUNWAY.threshold - 150, RUNWAY.threshold - 300, RUNWAY.threshold - 600, RUNWAY.threshold - 750].forEach((z) =>
      [-1, 1].forEach((s) => [0, 1, 2].forEach((i) => tdz.push([x + s * (7 + i * 2.6), 0.05, z]))),
    );
    const aim = [-1, 1].map((s) => [x + s * 11, 0.05, RUNWAY.threshold - 400]);
    const edge = [];
    for (let z = RUNWAY.threshold; z > RUNWAY.end; z -= 60) [-1, 1].forEach((s) => edge.push([x + s * 31.5, 0.35, z]));
    const centre = [];
    for (let z = RUNWAY.threshold - 15; z > RUNWAY.end; z -= 30) centre.push([x, 0.07, z]);
    const approach = [];
    for (let z = RUNWAY.threshold + 30; z < RUNWAY.threshold + 900; z += 30) {
      approach.push([x, 0.6, z]);
      if (z % 150 < 30) [-6, -3, 3, 6].forEach((d) => approach.push([x + d, 0.6, z]));
    }
    const thr = [];
    for (let d = -30; d <= 30; d += 4) thr.push([x + d, 0.4, RUNWAY.threshold + 2]);
    return { len, dashes, keys, tdz, aim, edge, centre, approach, thr };
  }, [x]);
  const mid = (RUNWAY.threshold + RUNWAY.end) / 2;
  return (
    <group>
      <mesh position={[x, 0.02, mid]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[RUNWAY.width, m.len]} />
        <meshStandardMaterial color="#34373a" roughness={0.95} />
      </mesh>
      <mesh position={[x, 0.015, mid]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[RUNWAY.width + 16, m.len + 60]} />
        <meshStandardMaterial color="#5d5f57" roughness={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[x + s * 29, 0.04, mid]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.9, m.len - 10]} />
          <meshBasicMaterial color="#d8d8d2" />
        </mesh>
      ))}
      <Instanced items={m.dashes} size={[0.9, 0.02, 30]} color="#e4e4de" />
      <Instanced items={m.keys} size={[1.8, 0.02, 30]} color="#e4e4de" />
      <Instanced items={m.tdz} size={[1.8, 0.02, 22]} color="#e4e4de" />
      <Instanced items={m.aim} size={[10, 0.02, 60]} color="#e4e4de" />
      <Instanced items={m.edge} size={[0.35, 0.35, 0.35]} color="#fff4d6" emissive />
      <Instanced items={m.centre} size={[0.25, 0.06, 0.25]} color="#ffffff" emissive />
      <Instanced items={m.approach} size={[0.5, 0.5, 0.5]} color="#fff2c0" emissive />
      <Instanced items={m.thr} size={[0.5, 0.4, 0.5]} color="#3dff6a" emissive />
    </group>
  );
}

function Buildings({ x = -300, z = -500 }) {
  const glass = { color: '#24425e', metalness: 0.7, roughness: 0.2 };
  return (
    <group position={[x, 0, z]}>
      <mesh position={[-120, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[260, 900]} />
        <meshStandardMaterial color="#77797a" roughness={0.95} />
      </mesh>
      <mesh position={[-210, 11, 0]} castShadow>
        <boxGeometry args={[40, 22, 620]} />
        <meshStandardMaterial color="#c9ccd0" roughness={0.6} />
      </mesh>
      <mesh position={[-189.8, 12, 0]}>
        <boxGeometry args={[0.4, 9, 600]} />
        <meshStandardMaterial {...glass} />
      </mesh>
      <mesh position={[-210, 23, 0]} scale={[1, 0.25, 1]}>
        <cylinderGeometry args={[24, 24, 620, 24, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#e3e6ea" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* control tower */}
      <group position={[-40, 0, 380]}>
        <mesh position={[0, 30, 0]} castShadow>
          <cylinderGeometry args={[3.2, 4.2, 60, 16]} />
          <meshStandardMaterial color="#d6d9dd" />
        </mesh>
        <mesh position={[0, 63, 0]}>
          <cylinderGeometry args={[7.5, 6, 7, 12]} />
          <meshStandardMaterial {...glass} />
        </mesh>
        <mesh position={[0, 67.5, 0]}>
          <cylinderGeometry args={[8.2, 8.2, 1.4, 12]} />
          <meshStandardMaterial color="#e8ebee" />
        </mesh>
      </group>
      {/* hangars */}
      {[560, 680].map((hz) => (
        <group key={hz} position={[-150, 0, hz]}>
          <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1]}>
            <cylinderGeometry args={[28, 28, 90, 24, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#9aa1a8" side={THREE.DoubleSide} metalness={0.4} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Hills() {
  const hills = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2 + 0.3;
        const r = 3200 + ((i * 937) % 900);
        return { p: [Math.cos(a) * r, 0, Math.sin(a) * r - 1000], h: 120 + ((i * 53) % 160), w: 500 + ((i * 211) % 500) };
      }),
    [],
  );
  return hills.map((h, i) => (
    <mesh key={i} position={[h.p[0], h.h / 2 - 2, h.p[2]]}>
      <coneGeometry args={[h.w, h.h, 7]} />
      <meshStandardMaterial color="#71817a" roughness={1} flatShading />
    </mesh>
  ));
}

export function Airport({ runwayX = 0, stand = false }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[16000, 16000]} />
        <meshStandardMaterial color="#56653f" roughness={1} />
      </mesh>
      <Runway x={runwayX} />
      {/* parallel taxiway with connectors */}
      <mesh position={[runwayX - 190, 0.025, -1500]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[23, 3800]} />
        <meshStandardMaterial color="#45484b" roughness={0.95} />
      </mesh>
      <mesh position={[runwayX - 190, 0.04, -1500]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.3, 3800]} />
        <meshBasicMaterial color="#d8b630" />
      </mesh>
      {[250, -2600].map((z) => (
        <mesh key={z} position={[runwayX - 110, 0.026, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[160, 23]} />
          <meshStandardMaterial color="#45484b" roughness={0.95} />
        </mesh>
      ))}
      {!stand && <Buildings x={runwayX - 260} />}
      {stand && <CargoStand />}
      <Hills />
    </group>
  );
}

// ---------------- freighter stand ----------------

function CargoStand() {
  const masts = [
    [-48, -60],
    [-48, 60],
    [40, -70],
  ];
  return (
    <group>
      <mesh position={[-20, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[220, 240]} />
        <meshStandardMaterial color="#7c7e80" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.05, -20]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.4, 150]} />
        <meshBasicMaterial color="#e2bd2c" />
      </mesh>
      <mesh position={[0, 0.05, -38]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8, 0.5]} />
        <meshBasicMaterial color="#e2bd2c" />
      </mesh>
      {/* cargo terminal with roller doors */}
      <mesh position={[-92, 10, 0]} castShadow receiveShadow>
        <boxGeometry args={[36, 20, 170]} />
        <meshStandardMaterial color="#b9bec4" roughness={0.6} />
      </mesh>
      {[-60, -30, 0, 30, 60].map((z) => (
        <mesh key={z} position={[-73.9, 4, z]}>
          <boxGeometry args={[0.3, 8, 12]} />
          <meshStandardMaterial color="#6f7780" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[-73.9, 15.5, 0]}>
        <boxGeometry args={[0.3, 2.2, 120]} />
        <meshStandardMaterial color="#123a6a" />
      </mesh>
      {masts.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh position={[0, 15, 0]}>
            <cylinderGeometry args={[0.35, 0.5, 30, 8]} />
            <meshStandardMaterial color="#8d949b" />
          </mesh>
          <mesh position={[0, 30, 0]}>
            <boxGeometry args={[4, 1.2, 1.5]} />
            <meshBasicMaterial color="#fff6dc" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* ground power unit and chocks */}
      <mesh position={[-4, 0.9, -30]} castShadow>
        <boxGeometry args={[2, 1.6, 3.6]} />
        <meshStandardMaterial color="#d8b630" />
      </mesh>
      {[-5.2, 6.4, 5.2].map((x, i) => (
        <mesh key={i} position={[i === 0 ? 0 : x, 0.2, i === 0 ? -32.8 : 6.1]}>
          <boxGeometry args={[0.6, 0.35, 0.4]} />
          <meshStandardMaterial color="#e0a62a" />
        </mesh>
      ))}
    </group>
  );
}

function Wheels({ pts, r = 0.4 }) {
  return pts.map(([x, z], i) => (
    <mesh key={i} position={[x, r, z]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[r, r, 0.3, 12]} />
      <meshStandardMaterial color="#141517" />
    </mesh>
  ));
}

function KLoader({ timeRef }) {
  const plat = useRef();
  const bars = useRef([]);
  const S = 3.6;
  useFrame(() => {
    const h = platformHeight(timeRef.current);
    if (plat.current) plat.current.position.y = h - 0.15;
    const H = Math.max(0.3, h - 0.3 - 1.0);
    const len = Math.hypot(S, H);
    const a = Math.atan2(H, S);
    bars.current.forEach((b, i) => {
      if (!b) return;
      b.position.y = 1.0 + H / 2;
      b.rotation.x = i % 2 ? a : -a;
      b.scale.z = len;
    });
  });
  const yellow = { color: '#e0b52a', roughness: 0.6 };
  return (
    <group position={[LOADER_X, 0, DOOR_Z]}>
      <mesh position={[-1.2, 0.75, 0]} castShadow>
        <boxGeometry args={[6.6, 0.5, 4.2]} />
        <meshStandardMaterial {...yellow} />
      </mesh>
      <Wheels pts={[[-3.6, -1.8], [-3.6, 1.8], [1.4, -1.8], [1.4, 1.8]].map(([x, z]) => [x - 0.6, z])} r={0.5} />
      {/* rear bed and driver cab */}
      <mesh position={[-4.2, 1.25, 0]}>
        <boxGeometry args={[3.2, 0.25, 3.4]} />
        <meshStandardMaterial color="#5b6066" />
      </mesh>
      <mesh position={[-4.4, 2.1, 2.5]} castShadow>
        <boxGeometry args={[2.2, 1.8, 1.0]} />
        <meshStandardMaterial {...yellow} />
      </mesh>
      <mesh position={[-3.28, 2.4, 2.5]}>
        <boxGeometry args={[0.05, 0.9, 0.8]} />
        <meshStandardMaterial color="#1a2a3a" metalness={0.6} roughness={0.2} />
      </mesh>
      {/* scissor lift */}
      {[-1.4, 1.4].map((x) =>
        [0, 1].map((k) => (
          <mesh key={`${x}${k}`} ref={(el) => (bars.current[(x > 0 ? 2 : 0) + k] = el)} position={[x * 0.5, 2, 0]}>
            <boxGeometry args={[0.18, 0.18, 1]} />
            <meshStandardMaterial color="#454a50" metalness={0.6} />
          </mesh>
        )),
      )}
      <group ref={plat}>
        <mesh castShadow>
          <boxGeometry args={[3.4, 0.3, 4.0]} />
          <meshStandardMaterial {...yellow} />
        </mesh>
        <mesh position={[2.0, 0.1, 0]}>
          <boxGeometry args={[0.8, 0.1, 3.6]} />
          <meshStandardMaterial color="#5b6066" />
        </mesh>
        {[-1.6, 1.6].map((x) => (
          <mesh key={x} position={[x, 0.55, 1.95]}>
            <boxGeometry args={[0.06, 1.0, 0.06]} />
            <meshStandardMaterial color="#e0b52a" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Dollies() {
  return (
    <group>
      {Array.from({ length: ULD_COUNT }, (_, k) => (
        <group key={k} position={[dollyX(k), 0, DOOR_Z]}>
          <mesh position={[0, 0.85, 0]} castShadow>
            <boxGeometry args={[2.8, 0.25, 3.5]} />
            <meshStandardMaterial color="#626a72" metalness={0.4} />
          </mesh>
          <Wheels pts={[[-1.1, -1.3], [1.1, -1.3], [-1.1, 1.3], [1.1, 1.3]]} r={0.35} />
          <mesh position={[1.7, 0.5, 0]}>
            <boxGeometry args={[0.7, 0.08, 0.1]} />
            <meshStandardMaterial color="#2b2f33" />
          </mesh>
        </group>
      ))}
      <group position={[dollyX(ULD_COUNT) + 0.8, 0, DOOR_Z]}>
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[3, 1.2, 2.2]} />
          <meshStandardMaterial color="#c0392b" />
        </mesh>
        <mesh position={[-0.7, 2.0, 0]}>
          <boxGeometry args={[1.2, 1.0, 1.9]} />
          <meshStandardMaterial color="#1a2a3a" transparent opacity={0.7} />
        </mesh>
        <Wheels pts={[[-1, -1], [1, -1], [-1, 1], [1, 1]]} r={0.45} />
      </group>
    </group>
  );
}

function Pallets({ timeRef }) {
  const refs = useRef([]);
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    refs.current.forEach((g, k) => {
      if (g) g.position.copy(uldPosition(k, timeRef.current, v));
    });
  });
  return Array.from({ length: ULD_COUNT }, (_, k) => (
    <group key={k} ref={(el) => (refs.current[k] = el)}>
      <ULD color={k % 2 ? '#8a939b' : '#a8a08c'} />
    </group>
  ));
}

// ---------------- cruise ----------------

export function CloudSea({ count = 24, scroll = 0, timeRef = null, storm = false, y = -70 }) {
  const refs = useRef([]);
  const LEN = 3000;
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (n) => {
          const x = Math.sin((i + 1) * n * 12.9898) * 43758.5453;
          return x - Math.floor(x);
        };
        return { x: (r(1) - 0.5) * 1600, z: -r(2) * LEN, y: y - r(3) * 25, s: 4 + r(4) * 3.5 };
      }),
    [count, y],
  );
  const stormItems = useMemo(
    () => (storm ? [0, 1, 2, 3, 4].map((i) => ({ x: -190 + i * 18, y: -60 + i * 22, z: -3150 + (i % 2) * 40, s: 5 + (i % 3) })) : []),
    [storm],
  );
  useFrame(() => {
    const t = timeRef ? timeRef.current : 0;
    const off = t * scroll;
    items.forEach((c, i) => {
      const g = refs.current[i];
      if (!g) return;
      let z = c.z + off;
      z = ((z + LEN * 0.8) % LEN + LEN) % LEN - LEN * 0.8;
      g.position.set(c.x, c.y, z);
    });
    stormItems.forEach((c, i) => {
      const g = refs.current[count + i];
      if (g) g.position.set(c.x, c.y, c.z + off);
    });
  });
  return (
    <Clouds material={THREE.MeshLambertMaterial} limit={(count + stormItems.length) * 22} texture="/textures/cloud.png">
      {items.map((c, i) => (
        <Cloud
          key={i}
          ref={(el) => (refs.current[i] = el)}
          position={[c.x, c.y, c.z]}
          scale={c.s}
          bounds={[60, 5, 60]}
          segments={14}
          volume={30}
          opacity={0.85}
          color="#fff1e6"
          fade={300}
          seed={i + 3}
        />
      ))}
      {stormItems.map((c, i) => (
        <Cloud
          key={`s${i}`}
          ref={(el) => (refs.current[count + i] = el)}
          position={[c.x, c.y, c.z]}
          scale={c.s}
          bounds={[30, 20, 30]}
          segments={20}
          volume={30}
          opacity={0.9}
          color="#7c8796"
          fade={400}
          seed={40 + i}
        />
      ))}
    </Clouds>
  );
}

const trailVert = /* glsl */ `
varying vec2 vUv;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const trailFrag = /* glsl */ `
uniform float uOpacity;
varying vec2 vUv;
#include <fog_pars_fragment>
void main() {
  float a = (1.0 - smoothstep(0.9, 0.975, vUv.y)) * smoothstep(0.0, 0.75, vUv.y) * uOpacity;
  gl_FragColor = vec4(vec3(1.0, 0.97, 0.93), a);
  #include <fog_fragment>
}`;

// Contrails from both engines, in aircraft space (they trail toward +Z).
export function Contrails({ opacity = 0.5, length = 520 }) {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.4, 9, length, 16, 1, true);
    g.translate(0, -length / 2, 0);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [length]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uOpacity: { value: opacity }, ...THREE.UniformsLib.fog },
        vertexShader: trailVert,
        fragmentShader: trailFrag,
        transparent: true,
        depthWrite: false,
        fog: true,
        side: THREE.DoubleSide,
      }),
    [opacity],
  );
  return [-11.8, 11.8].map((x) => <mesh key={x} geometry={geo} material={mat} position={[x, 2.9, 2.2]} />);
}

// ---------------- camera ----------------

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

function shot(sc, t, s) {
  const p = s.pos;
  const rel = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(UP, s.yaw).add(p);
  if (sc.id === 'departure') {
    if (t < 6) return { pos: new THREE.Vector3(-42, 3.5, 230), at: p.clone().add(new THREE.Vector3(0, 6, 0)) };
    if (t < 13) return { pos: rel(-48, 11, 100), at: rel(0, 6, -12) };
    if (t < 21) return { pos: new THREE.Vector3(-115, 6, -330), at: p.clone().add(new THREE.Vector3(0, 6, 0)) };
    return { pos: rel(-70, 14, 50), at: rel(0, 6, -10) };
  }
  if (sc.id === 'arrival') {
    if (t < 9) return { pos: rel(-48, -4, -100), at: rel(0, 6, 0) };
    if (t < 17) return { pos: new THREE.Vector3(-62, 4, -120), at: p.clone().add(new THREE.Vector3(0, 6, 0)) };
    return { pos: rel(-22, 8, 70), at: rel(0, 6, -10) };
  }
  if (sc.id === 'cruise') {
    if (t < 10) {
      const a = -0.6 + t * 0.12;
      return { pos: rel(Math.sin(a) * 95, 16, -Math.cos(a) * 95), at: rel(0, 6, 4) };
    }
    if (t < 20) {
      const a = (t - 10) * 0.05;
      return { pos: rel(-150 + a * 40, 4 - a * 10, 30 - a * 120), at: rel(0, 5, 0) };
    }
    return { pos: rel(16, 34, 135), at: rel(0, 6, -10) };
  }
  // freight
  if (t < 4) return { pos: new THREE.Vector3(-52, 16, 52), at: new THREE.Vector3(-4, 6, 10) };
  if (t < 25) return { pos: new THREE.Vector3(-26, 10, 34), at: new THREE.Vector3(-6, 5, 14) };
  return { pos: new THREE.Vector3(-44, 9, -62), at: new THREE.Vector3(0, 7, -6) };
}

function Rig({ sc, timeRef, mode }) {
  const { camera, controls } = useThree();
  const look = useRef(new THREE.Vector3());
  const last = useRef(null);
  useFrame((_, dt) => {
    const t = timeRef.current;
    const s = flightState(sc, t);
    const p = s.pos;
    if (mode === 'free') {
      if (controls) {
        if (last.current) camera.position.add(p.clone().sub(last.current));
        controls.target.copy(p).add(new THREE.Vector3(0, 6, 0));
        last.current = p.clone();
      }
      return;
    }
    last.current = null;
    let want;
    let at;
    if (mode === 'chase') {
      want = new THREE.Vector3(0, 16, 110).applyAxisAngle(UP, s.yaw).add(p);
      at = new THREE.Vector3(0, 7, -20).applyAxisAngle(UP, s.yaw).add(p);
    } else {
      const sh = shot(sc, t, s);
      want = sh.pos;
      at = sh.at;
    }
    if (sc.id !== 'cruise' && want.y < 1.5) want.y = 1.5;
    const k = 1 - Math.exp(-dt * 3.2);
    const jump = camera.position.distanceTo(want) > 60;
    camera.position.lerp(want, jump ? 1 : k);
    look.current.lerp(at, jump ? 1 : Math.min(1, k * 1.6));
    camera.lookAt(look.current);
  });
  return null;
}

// ---------------- scene ----------------

export default function FlightMissionScene({ scenario: sc, timeRef, playing, rate = 1, camMode = 'auto', quality, onTick, onEnd }) {
  const plane = useRef();
  const stateRef = useRef(flightState(sc, timeRef.current));
  const tick = useRef(0);

  useFrame((_, delta) => {
    if (playing) timeRef.current = Math.min(FLIGHT_LENGTH, timeRef.current + Math.min(delta, 0.1) * rate);
    const t = timeRef.current;
    const s = flightState(sc, t);
    stateRef.current = s;
    if (plane.current) {
      plane.current.position.copy(s.pos);
      _e.set(s.pitch, s.yaw, s.roll, 'YXZ');
      plane.current.quaternion.copy(_q.setFromEuler(_e));
    }
    tick.current += delta;
    if (tick.current > 0.1 || !playing) {
      tick.current = 0;
      onTick?.({ t, phase: phaseIndex(sc, t), stats: hudStats(sc, s), n1: s.n1, reverse: s.reverse });
    }
    if (playing && t >= FLIGHT_LENGTH) onEnd?.();
  });

  const cruise = sc.id === 'cruise';
  const freight = sc.id === 'freight';
  return (
    <>
      {cruise ? (
        <>
          <SkyEnv count={0} sunElevation={0.05} fogNear={600} fogFar={2600} env precipBox={140} />
          <CloudSea count={Math.max(14, quality.clouds * 2)} scroll={CRUISE_SCROLL} timeRef={timeRef} storm />
        </>
      ) : (
        <>
          <SkyEnv
            count={Math.round(quality.clouds * 0.7)}
            sunElevation={freight ? 0.1 : 0.22}
            fogNear={400}
            fogFar={freight ? 2200 : 3200}
            cloudY={sc.id === 'departure' ? 175 : 260}
            spread={1400}
            cloudScale={3.2}
            env
            precipBox={120}
          />
          <directionalLight position={[-120, 160, 60]} intensity={1.2} castShadow={quality.shadows} />
          <Airport runwayX={freight ? 260 : 0} stand={freight} />
        </>
      )}
      <group ref={plane}>
        <Meridian variant={sc.variant} stateRef={stateRef} lights />
        {cruise && <Contrails opacity={0.55} />}
      </group>
      {freight && (
        <>
          <KLoader timeRef={timeRef} />
          <Dollies />
          <Pallets timeRef={timeRef} />
        </>
      )}
      <Rig sc={sc} timeRef={timeRef} mode={camMode} />
      {camMode === 'free' && <OrbitControls makeDefault enablePan={false} minDistance={30} maxDistance={400} />}
    </>
  );
}
