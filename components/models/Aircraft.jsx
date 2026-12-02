'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Built-in-code airframes. Nose points to -Z, tail to +Z, ~22 units long
// (1 unit ≈ 1 m). These stand in until the licensed glTF models and the
// Blender exports for the concepts are added.

// Direction each part moves in exploded view.
export const EXPLODE_OFFSETS = {
  nose: [0, 0, -4],
  cockpit: [0, 2.5, 0],
  canards: [2.5, 0.5, 0],
  intakes: [2.5, -1, 0],
  wings: [3, 0, 0],
  engines: [0, -0.5, 5],
  weapons: [0, -3.5, 0],
  tails: [0, 3, 1],
  fuselage: [0, 0, 0],
};

export function explodedPosition(part, pos, explode) {
  const o = EXPLODE_OFFSETS[part] || [0, 0, 0];
  const sx = part === 'wings' || part === 'canards' || part === 'intakes' ? Math.sign(pos[0]) || 1 : 1;
  return [pos[0] + o[0] * explode * sx, pos[1] + o[1] * explode, pos[2] + o[2] * explode];
}

function planform(points, depth = 0.14) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });
  // shape (x, y) -> world (x, z); extrusion goes down along -y
  geo.rotateX(Math.PI / 2);
  geo.translate(0, depth / 2, 0);
  return geo;
}

function mirrorGeo(geo) {
  const m = geo.clone();
  m.scale(-1, 1, 1);
  // flip winding after negative scale
  const idx = m.index;
  if (idx) {
    const a = idx.array;
    for (let i = 0; i < a.length; i += 3) {
      const t = a[i];
      a[i] = a[i + 2];
      a[i + 2] = t;
    }
  }
  m.computeVertexNormals();
  return m;
}

function lathe(profile, segments = 28) {
  // profile: [radius, z] pairs -> body of revolution around Z
  const pts = profile.map(([r, z]) => new THREE.Vector2(Math.max(r, 0.001), z));
  const geo = new THREE.LatheGeometry(pts, segments);
  // Lathe revolves around Y; rotate so the axis lies along Z
  geo.rotateX(Math.PI / 2);
  return geo;
}

function useGeometries(variant) {
  return useMemo(() => {
    const stealth = variant === 'stealth';
    const g = {};

    g.fuselage = stealth
      ? lathe(
          [
            [0, -11], [0.35, -10.2], [0.75, -8.8], [1.05, -7], [1.25, -4.5], [1.35, -1],
            [1.3, 3], [1.15, 7], [0.9, 9.5], [0.5, 10.4], [0, 10.6],
          ],
          6,
        )
      : lathe([
          [0, -11.2], [0.22, -10.8], [0.5, -10], [0.78, -8.6], [0.95, -7], [1.0, -5],
          [0.95, -2], [0.9, 2], [0.75, 6], [0.5, 9], [0.25, 10.6], [0, 11],
        ]);
    if (stealth) g.fuselage.scale(1.25, 0.55, 1);

    g.canopy = new THREE.SphereGeometry(1, 24, 16);
    g.canopy.scale(0.55, 0.5, stealth ? 1.9 : 2.6);

    g.wing = stealth
      ? planform([[1.0, -6.5], [2.2, -3.5], [6.6, 3.2], [6.6, 4.6], [3.8, 5.2], [3.6, 7.4], [1.2, 7.6]])
      : planform([[0.7, -8.2], [1.6, -4.8], [2.4, -1.4], [7.35, 4.6], [7.35, 5.6], [5.2, 6.0], [1.6, 6.6]]);
    g.wingL = mirrorGeo(g.wing);

    g.stab = stealth
      ? planform([[1.4, 6.6], [4.6, 9.6], [4.6, 10.6], [1.4, 10.4]], 0.1)
      : planform([[1.6, 7.0], [5.0, 9.6], [5.0, 10.6], [1.6, 10.6]], 0.1);
    g.stabL = mirrorGeo(g.stab);

    // vertical fin drawn in the y/z plane: build as x/y shape then rotate
    const finShape = stealth
      ? [[0, 5.6], [2.6, 7.6], [2.6, 8.8], [0, 9.6]]
      : [[0, 5.2], [3.4, 8.0], [3.4, 9.2], [0, 10.0]];
    const fin = planform(finShape, 0.1);
    fin.rotateZ(Math.PI / 2); // lay the planform upright: x -> y
    g.fin = fin;

    g.canard = planform([[0.9, -5.6], [2.7, -4.6], [2.7, -4.1], [0.9, -4.0]], 0.08);
    g.canardL = mirrorGeo(g.canard);

    g.nacelle = new THREE.CylinderGeometry(0.62, 0.7, 11, 20, 1, false);
    g.nacelle.rotateX(Math.PI / 2);

    g.nozzle = new THREE.CylinderGeometry(0.58, 0.48, 1.0, 20, 1, true);
    g.nozzle.rotateX(Math.PI / 2);

    g.flame = new THREE.ConeGeometry(0.42, 3.2, 16, 1, true);
    g.flame.rotateX(Math.PI / 2); // tip points aft (+Z)
    g.flame.translate(0, 0, 1.6); // base sits at the nozzle exit

    g.intake = new THREE.BoxGeometry(1.1, 0.9, 1.8);

    g.missile = new THREE.CylinderGeometry(0.1, 0.1, 3.6, 10);
    g.missile.rotateX(Math.PI / 2);
    g.brahmos = new THREE.CylinderGeometry(0.33, 0.33, 8.3, 16);
    g.brahmos.rotateX(Math.PI / 2);
    g.bay = new THREE.BoxGeometry(1.4, 0.15, 5.2);

    return g;
  }, [variant]);
}

const PALETTE = {
  mki: { body: '#8d9fae', dark: '#56636e', canopy: '#1a2a38' },
  su27: { body: '#a9c0d3', dark: '#6a8297', canopy: '#18324a' },
  stealth: { body: '#3b424a', dark: '#24292f', canopy: '#a8781c' },
};

function Part({ part, explode, children }) {
  const ref = useRef();
  const target = EXPLODE_OFFSETS[part] || [0, 0, 0];
  useFrame(() => {
    if (!ref.current) return;
    const p = ref.current.position;
    p.x += (target[0] * explode * (ref.current.userData.side || 1) - p.x) * 0.12;
    p.y += (target[1] * explode - p.y) * 0.12;
    p.z += (target[2] * explode - p.z) * 0.12;
  });
  return <group ref={ref}>{children}</group>;
}

function SidePart({ part, side, explode, children }) {
  const ref = useRef();
  const target = EXPLODE_OFFSETS[part] || [0, 0, 0];
  useFrame(() => {
    if (!ref.current) return;
    const p = ref.current.position;
    p.x += (target[0] * explode * side - p.x) * 0.12;
    p.y += (target[1] * explode - p.y) * 0.12;
    p.z += (target[2] * explode - p.z) * 0.12;
  });
  return <group ref={ref}>{children}</group>;
}

export default function Aircraft({
  variant = 'mki',
  explode = 0,
  afterburner = 0.4,
  weapons = true,
  highlight = null,
  ...props
}) {
  const g = useGeometries(variant);
  const stealth = variant === 'stealth';
  const colors = PALETTE[variant] || PALETTE.mki;
  const flameRefs = useRef([]);

  const mats = useMemo(() => {
    const body = new THREE.MeshStandardMaterial({
      color: colors.body,
      metalness: stealth ? 0.25 : 0.45,
      roughness: stealth ? 0.75 : 0.5,
      flatShading: stealth,
    });
    const dark = new THREE.MeshStandardMaterial({ color: colors.dark, metalness: 0.6, roughness: 0.45 });
    const canopy = new THREE.MeshPhysicalMaterial({
      color: colors.canopy,
      metalness: 0.9,
      roughness: 0.08,
      clearcoat: 1,
    });
    const nozzle = new THREE.MeshStandardMaterial({ color: '#3a3330', metalness: 0.9, roughness: 0.35, side: THREE.DoubleSide });
    const flame = new THREE.MeshBasicMaterial({
      color: '#ff9a3c',
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const missile = new THREE.MeshStandardMaterial({ color: '#e7e9ea', metalness: 0.3, roughness: 0.5 });
    const glow = new THREE.MeshStandardMaterial({ color: '#4fc3ff', emissive: '#4fc3ff', emissiveIntensity: 0.6 });
    return { body, dark, canopy, nozzle, flame, missile, glow };
  }, [colors.body, colors.dark, colors.canopy, stealth]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    flameRefs.current.forEach((f, i) => {
      if (!f) return;
      const flicker = 0.85 + Math.sin(t * 40 + i * 2) * 0.08 + Math.random() * 0.07;
      const s = Math.max(0.001, afterburner) * flicker;
      f.scale.set(1, 1, s);
      f.visible = afterburner > 0.02;
    });
  });

  const hl = (part) => (highlight === part ? mats.glow : null);
  const engineX = stealth ? 1.0 : 1.05;

  return (
    <group {...props}>
      <Part part="fuselage" explode={explode}>
        <mesh geometry={g.fuselage} material={mats.body} castShadow receiveShadow />
        {/* flat "tunnel" between the engines on the Flanker */}
        {!stealth && (
          <mesh position={[0, -0.25, 2]} material={mats.body} castShadow>
            <boxGeometry args={[2.4, 0.5, 13]} />
          </mesh>
        )}
      </Part>

      <Part part="nose" explode={explode}>
        <mesh position={[0, 0, -10.1]} rotation={[-Math.PI / 2, 0, 0]} material={hl('nose') || mats.dark}>
          <coneGeometry args={[stealth ? 0.42 : 0.28, 1.3, stealth ? 4 : 18]} />
        </mesh>
      </Part>

      <Part part="cockpit" explode={explode}>
        <mesh
          geometry={g.canopy}
          material={hl('cockpit') || mats.canopy}
          position={[0, stealth ? 0.62 : 0.78, stealth ? -5.6 : -6.0]}
        />
      </Part>

      <SidePart part="wings" side={1} explode={explode}>
        <mesh geometry={g.wing} material={mats.body} castShadow receiveShadow />
        <mesh geometry={g.stab} material={mats.body} position={[0, -0.1, 0]} castShadow />
      </SidePart>
      <SidePart part="wings" side={-1} explode={explode}>
        <mesh geometry={g.wingL} material={mats.body} castShadow receiveShadow />
        <mesh geometry={g.stabL} material={mats.body} position={[0, -0.1, 0]} castShadow />
      </SidePart>

      {!stealth && variant === 'mki' && (
        <>
          <SidePart part="canards" side={1} explode={explode}>
            <mesh geometry={g.canard} material={hl('canards') || mats.body} position={[0, 0.15, 0]} castShadow />
          </SidePart>
          <SidePart part="canards" side={-1} explode={explode}>
            <mesh geometry={g.canardL} material={hl('canards') || mats.body} position={[0, 0.15, 0]} castShadow />
          </SidePart>
        </>
      )}

      {stealth && (
        <>
          <SidePart part="intakes" side={1} explode={explode}>
            <mesh geometry={g.intake} material={hl('intakes') || mats.dark} position={[1.55, -0.05, -3]} rotation={[0, 0, 0.35]} />
          </SidePart>
          <SidePart part="intakes" side={-1} explode={explode}>
            <mesh geometry={g.intake} material={hl('intakes') || mats.dark} position={[-1.55, -0.05, -3]} rotation={[0, 0, -0.35]} />
          </SidePart>
        </>
      )}

      <Part part="tails" explode={explode}>
        {[1, -1].map((s) => (
          <mesh
            key={s}
            geometry={g.fin}
            material={hl('tails') || mats.body}
            position={[s * (stealth ? 1.5 : 1.75), stealth ? 0.3 : 0.2, 0]}
            rotation={[0, 0, -s * (stealth ? 0.45 : 0.12)]}
            scale={[s, 1, 1]}
            castShadow
          />
        ))}
      </Part>

      <Part part="engines" explode={explode}>
        {[1, -1].map((s, i) => (
          <group key={s} position={[s * engineX, stealth ? -0.05 : -0.35, 0]}>
            {!stealth && <mesh geometry={g.nacelle} material={hl('engines') || mats.body} position={[0, 0, 4.2]} castShadow />}
            <mesh geometry={g.nozzle} material={hl('engines') || mats.nozzle} position={[0, 0, 10.1]} />
            <mesh
              ref={(el) => (flameRefs.current[i] = el)}
              geometry={g.flame}
              material={mats.flame}
              position={[0, 0, 10.6]}
            />
          </group>
        ))}
      </Part>

      {weapons && (
        <Part part="weapons" explode={explode}>
          {stealth ? (
            <mesh geometry={g.bay} material={hl('weapons') || mats.dark} position={[0, -0.55, 0]} />
          ) : (
            <>
              {variant === 'mki' && (
                <mesh geometry={g.brahmos} material={hl('weapons') || mats.missile} position={[0, -0.95, 0.5]} castShadow />
              )}
              {[2.9, -2.9, 4.6, -4.6].map((x) => (
                <mesh
                  key={x}
                  geometry={g.missile}
                  material={hl('weapons') || mats.missile}
                  position={[x, -0.32, 2.0 + Math.abs(x) * 0.45]}
                  castShadow
                />
              ))}
            </>
          )}
        </Part>
      )}
    </group>
  );
}
