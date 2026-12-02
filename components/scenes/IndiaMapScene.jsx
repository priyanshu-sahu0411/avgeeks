'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Grid } from '@react-three/drei';
import * as THREE from 'three';
import INDIA from '@/lib/indiaMap.json';
import {
  geo,
  KM,
  LAYERS,
  SYSTEM_BY_ID,
  SITES,
  CITIES,
  REGION_LABELS,
  TRISHUL_LAYERS,
  TRISHUL_SITES,
} from '@/lib/airDefence';
import { MAP_TOP, mapPoint } from '@/lib/adMission';

// Holographic 3D map of India (official boundary, 1 unit ≈ 10 km) with the
// current air defence network or the Trishul-X dome drawn on top.

const LAYER_COLOR = Object.fromEntries(LAYERS.map((l) => [l.id, l.color]));

// ---------------- text sprites ----------------

export function Label({ text, position, size = 4, color = '#d8ecff', opacity = 1, bold = false }) {
  const { tex, aspect } = useMemo(() => {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const font = `${bold ? 700 : 500} 64px "Segoe UI", Arial, sans-serif`;
    g.font = font;
    const w = Math.ceil(g.measureText(text).width) + 24;
    c.width = w;
    c.height = 84;
    g.font = font;
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,0)';
    g.clearRect(0, 0, w, 84);
    g.shadowColor = 'rgba(0,0,0,0.85)';
    g.shadowBlur = 10;
    g.fillStyle = '#ffffff';
    g.fillText(text, 12, 44);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return { tex: t, aspect: w / 84 };
  }, [text, bold]);
  return (
    <sprite position={position} scale={[size * aspect, size, 1]}>
      <spriteMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}

// ---------------- base map ----------------

export function IndiaMap({ dim = 1 }) {
  const { land, outline, states } = useMemo(() => {
    const shapes = INDIA.outline.map((ring) => {
      const s = new THREE.Shape();
      ring.forEach(([lon, lat], i) => {
        const [x, z] = geo(lon, lat);
        if (i === 0) s.moveTo(x, -z);
        else s.lineTo(x, -z);
      });
      return s;
    });
    const landGeo = new THREE.ExtrudeGeometry(shapes, { depth: MAP_TOP, bevelEnabled: false });
    landGeo.rotateX(-Math.PI / 2);
    const line = (pts, y) => {
      const g = new THREE.BufferGeometry();
      const a = [];
      pts.forEach(([lon, lat]) => {
        const [x, z] = geo(lon, lat);
        a.push(x, y, z);
      });
      g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
      return g;
    };
    return {
      land: landGeo,
      outline: INDIA.outline.filter((r) => r.length > 40).map((r) => line(r, MAP_TOP + 0.08)),
      states: INDIA.states.map((l) => line(l, MAP_TOP + 0.05)),
    };
  }, []);
  return (
    <group>
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3000, 3000]} />
        <meshStandardMaterial color="#04101a" roughness={1} />
      </mesh>
      <Grid
        position={[0, 0.01, 0]}
        args={[900, 900]}
        cellSize={11.1}
        cellThickness={0.5}
        cellColor="#0d3348"
        sectionSize={55.5}
        sectionThickness={1}
        sectionColor="#14506e"
        fadeDistance={700}
        fadeStrength={1.4}
        infiniteGrid
      />
      <mesh geometry={land} receiveShadow castShadow>
        <meshStandardMaterial attach="material-0" color="#123a46" emissive="#0a2a36" emissiveIntensity={dim} roughness={0.7} metalness={0.2} />
        <meshStandardMaterial attach="material-1" color="#1d6a80" emissive="#1f9fc4" emissiveIntensity={0.55 * dim} roughness={0.5} />
      </mesh>
      {states.map((g, i) => (
        <line key={`s${i}`} geometry={g}>
          <lineBasicMaterial color="#3d9bbd" transparent opacity={0.45} />
        </line>
      ))}
      {outline.map((g, i) => (
        <line key={`o${i}`} geometry={g}>
          <lineBasicMaterial color="#7fe3ff" />
        </line>
      ))}
      {REGION_LABELS.map((r) => {
        const [x, z] = geo(r.lon, r.lat);
        return <Label key={r.name} text={r.name} position={[x, 1.5, z]} size={r.size * 5.6} color={r.dim ? '#7f93a8' : '#5fb3d9'} opacity={r.dim ? 0.55 : 0.75} />;
      })}
      {CITIES.map((c) => {
        const [x, z] = geo(c.lon, c.lat);
        return (
          <group key={c.name} position={[x, MAP_TOP, z]}>
            <mesh position={[0, 0.15, 0]}>
              <cylinderGeometry args={[c.capital ? 0.9 : 0.6, c.capital ? 0.9 : 0.6, 0.3, 12]} />
              <meshBasicMaterial color={c.capital ? '#ffd76a' : '#e6f4ff'} toneMapped={false} />
            </mesh>
            <Label text={c.name} position={[0, 3.6, 0]} size={c.capital ? 5.6 : 4.6} color={c.capital ? '#ffe39a' : '#e6f4ff'} />
          </group>
        );
      })}
    </group>
  );
}

// ---------------- current network ----------------

function Dome({ radius, color, opacity = 0.14, flatten = 0.35, pending = false, subtle = false }) {
  return (
    <group scale={[1, flatten, 1]}>
      <mesh>
        <sphereGeometry args={[radius, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color={color} transparent opacity={pending ? opacity * 0.5 : opacity} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
      {!subtle && (
        <mesh>
          <sphereGeometry args={[radius, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshBasicMaterial color={color} wireframe transparent opacity={pending ? 0.08 : 0.16} depthWrite={false} />
        </mesh>
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1 / flatten, 0]}>
        <ringGeometry args={[radius * 0.985, radius, 96]} />
        <meshBasicMaterial color={color} transparent opacity={pending ? 0.4 : 0.85} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function SiteMarker({ color, pending, big = false, glow = false }) {
  const s = big ? 1.4 : 1;
  return (
    <group>
      <mesh position={[0, 1.6 * s, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 3.2 * s, 6]} />
        <meshBasicMaterial color={color} transparent opacity={pending ? 0.5 : 1} toneMapped={false} />
      </mesh>
      <mesh position={[0, 3.6 * s, 0]}>
        <octahedronGeometry args={[(glow ? 1.25 : 0.85) * s, 0]} />
        <meshBasicMaterial color={color} wireframe={pending} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function NetworkSites({ layersOn, links = true, highlight = null, labels = true, subtle = false }) {
  const linkGeo = useMemo(() => {
    const hub = mapPoint(77.2, 28.6, 0);
    const a = [];
    SITES.forEach((s) => {
      const p = mapPoint(s.lon, s.lat, 0);
      const mid = p.clone().add(hub).multiplyScalar(0.5);
      mid.y += 4 + p.distanceTo(hub) * 0.12;
      const curve = new THREE.QuadraticBezierCurve3(p.clone().setY(MAP_TOP + 3), mid, hub.clone().setY(MAP_TOP + 3));
      const pts = curve.getPoints(16);
      for (let i = 0; i < pts.length - 1; i++) a.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    return g;
  }, []);
  const linkMat = useRef();
  useFrame((state) => {
    if (linkMat.current) linkMat.current.opacity = 0.25 + 0.15 * Math.sin(state.clock.elapsedTime * 3);
  });
  return (
    <group>
      {SITES.map((s, i) => {
        const sys = SYSTEM_BY_ID[s.sys];
        if (!layersOn[sys.layer]) return null;
        const [x, z] = geo(s.lon, s.lat);
        const c = LAYER_COLOR[sys.layer];
        const hi = highlight === s.sys;
        return (
          <group key={i} position={[x, MAP_TOP, z]}>
            <Dome radius={sys.rangeKm * KM} color={c} pending={s.pending} subtle={subtle} opacity={subtle ? 0.04 : hi ? 0.24 : sys.layer === 'long' ? 0.09 : 0.16} />
            <SiteMarker color={c} pending={s.pending} big={sys.layer === 'long'} glow={hi} />
            {labels && sys.layer === 'long' && <Label text={`S-400 · ${s.label}`} position={[0, 8.6, 0]} size={3.8} color="#ffb4b4" />}
          </group>
        );
      })}
      {links && (
        <lineSegments geometry={linkGeo}>
          <lineBasicMaterial ref={linkMat} color={highlight === 'iaccs' ? '#7fffd4' : '#56d3ff'} transparent opacity={0.3} />
        </lineSegments>
      )}
      {links && (
        <group position={mapPoint(77.2, 28.6, 0).toArray()}>
          <mesh position={[0, 3, 0]}>
            <torusGeometry args={[2.4, 0.25, 8, 32]} />
            <meshBasicMaterial color="#7fffd4" toneMapped={false} />
          </mesh>
          <Label text="IACCS" position={[-7, 9, -3]} size={4.2} color="#9ffff0" bold />
        </group>
      )}
    </group>
  );
}

// ---------------- Trishul-X ----------------

export const DOME_CENTRE = [80.5, 22.5];
export const DOME_R = 185;

const domeVert = /* glsl */ `
varying vec3 vPos;
varying vec3 vNormalW;
varying vec3 vView;
void main() {
  vPos = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vView = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const domeFrag = /* glsl */ `
uniform vec3 uColors[5];
uniform float uOn[5];
uniform float uTime;
uniform float uR;
uniform float uStrength;
varying vec3 vPos;
varying vec3 vNormalW;
varying vec3 vView;
void main() {
  float e = asin(clamp(vPos.y / uR, 0.0, 1.0)) / 1.5708; // 0 at rim, 1 at top
  // layer bands from the ground up: low, mid, upper, high, exo
  float b = e * 5.0;
  int i = int(clamp(floor(b), 0.0, 4.0));
  int k = 4 - i;
  vec3 col = uColors[k];
  float on = uOn[k];
  float edge = abs(fract(b) - 0.5);
  float lines = smoothstep(0.47, 0.5, edge);
  float lon = atan(vPos.z, vPos.x);
  float mer = smoothstep(0.96, 1.0, abs(cos(lon * 12.0)));
  float fres = pow(1.0 - abs(dot(vNormalW, vView)), 2.2);
  float scan = smoothstep(0.0, 0.02, abs(fract(e * 3.0 - uTime * 0.12) - 0.5) - 0.48);
  float a = (0.06 + 0.55 * fres + 0.35 * lines + 0.12 * mer + 0.25 * scan) * on;
  gl_FragColor = vec4(col * (1.2 + lines), a * uStrength);
}`;

export function TrishulDome({ layersOn, pulse = true, strength = 1 }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColors: { value: [...TRISHUL_LAYERS].map((l) => new THREE.Color(l.color)) },
          uOn: { value: [1, 1, 1, 1, 1] },
          uTime: { value: 0 },
          uR: { value: DOME_R },
          uStrength: { value: 1 },
        },
        vertexShader: domeVert,
        fragmentShader: domeFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useFrame((state) => {
    mat.uniforms.uTime.value = pulse ? state.clock.elapsedTime : 0;
    mat.uniforms.uStrength.value = strength;
    TRISHUL_LAYERS.forEach((l, i) => {
      const want = layersOn[l.id] ? 1 : 0;
      mat.uniforms.uOn.value[i] += (want - mat.uniforms.uOn.value[i]) * 0.1;
    });
  });
  const [cx, cz] = geo(...DOME_CENTRE);
  return (
    <group position={[cx, MAP_TOP, cz]}>
      <mesh material={mat}>
        <sphereGeometry args={[DOME_R, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
        <ringGeometry args={[DOME_R - 1.2, DOME_R, 128]} />
        <meshBasicMaterial color="#ff6a4a" transparent opacity={0.7} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Satellite({ glow }) {
  return (
    <group>
      <mesh>
        <boxGeometry args={[3, 3, 4.5]} />
        <meshStandardMaterial color="#d6c48a" metalness={0.8} roughness={0.3} emissive={glow ? '#3a3010' : '#000'} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 6.5, 0, 0]}>
          <boxGeometry args={[9, 0.2, 3.2]} />
          <meshStandardMaterial color="#1c3d8a" metalness={0.5} roughness={0.3} emissive="#0a1a44" />
        </mesh>
      ))}
    </group>
  );
}

export const SAT_ANGLES = [0.4, 1.9, 3.4, 4.9];
export function satPosition(i, t, out = new THREE.Vector3()) {
  const [cx, cz] = geo(...DOME_CENTRE);
  const a = SAT_ANGLES[i] + t * 0.05;
  return out.set(cx + Math.cos(a) * 150, 270 + Math.sin(t * 0.3 + i) * 6, cz + Math.sin(a) * 150);
}

export function Satellites({ timeRef = null, glow = false, beams = true }) {
  const refs = useRef([]);
  const beamRefs = useRef([]);
  const v = useMemo(() => new THREE.Vector3(), []);
  const [cx, cz] = geo(...DOME_CENTRE);
  const centre = useMemo(() => new THREE.Vector3(cx, 0, cz), [cx, cz]);
  useFrame((state) => {
    const t = timeRef ? timeRef.current : state.clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      satPosition(i, t, v);
      g.position.copy(v);
      g.lookAt(centre);
      const b = beamRefs.current[i];
      if (b) {
        const len = v.distanceTo(centre) * 0.92;
        b.scale.set(1, len, 1);
        b.position.set(0, 0, len / 2);
      }
    });
  });
  return SAT_ANGLES.map((_, i) => (
    <group key={i} ref={(el) => (refs.current[i] = el)}>
      <Satellite glow={glow} />
      {beams && (
        <mesh ref={(el) => (beamRefs.current[i] = el)} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[20, 0.6, 1, 24, 1, true]} />
          <meshBasicMaterial color="#7fd8ff" transparent opacity={0.05} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
    </group>
  ));
}

export function TrishulSites({ highlight = null }) {
  return TRISHUL_SITES.map((s, i) => {
    const [x, z] = geo(s.lon, s.lat);
    if (s.kind === 'nadcc')
      return (
        <group key={i} position={[x, MAP_TOP, z]}>
          <mesh position={[0, 2.5, 0]}>
            <cylinderGeometry args={[3.2, 4, 5, 6]} />
            <meshStandardMaterial color="#1b2a3c" emissive={highlight === 'nadcc' ? '#2f8cff' : '#0d3a70'} />
          </mesh>
          <mesh position={[0, 6.2, 0]}>
            <torusGeometry args={[3.5, 0.3, 8, 32]} />
            <meshBasicMaterial color="#ffd76a" toneMapped={false} />
          </mesh>
          <Label text="NADCC" position={[0, 11, 0]} size={5} color="#ffe39a" bold />
        </group>
      );
    return (
      <group key={i} position={[x, MAP_TOP, z]}>
        <mesh position={[0, 1.6, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 3.2, 6]} />
          <meshBasicMaterial color="#ffd76a" toneMapped={false} />
        </mesh>
        <mesh position={[0, 3.8, 0]}>
          <coneGeometry args={[highlight === 'batteries' ? 1.4 : 1, 2.4, 6]} />
          <meshBasicMaterial color="#ffd76a" toneMapped={false} />
        </mesh>
      </group>
    );
  });
}
