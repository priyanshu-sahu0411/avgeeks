'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { EPart } from './Explode';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { VARIANT_TITLE } from '@/lib/meridian';

// Meridian NX-750 widebody twinjet, built in code from the Revision F
// blueprint. Nose toward -Z, wheels on the ground at y = 0, 83.6 m long,
// 68.4 m span, 22.1 m tall. 1 unit ≈ 1 m.

const NAVY = '#0c1a3c';
const GOLD = '#d39a2c';
const WHITE = '#eef0f3';

// ---------------- fuselage ----------------

const L = 83.6;
const Z0 = -L / 2;
const RX = 3.91;
const RY = 4.25;
const YC = 7.0;

function profile(z) {
  const s = (z - Z0) / L;
  if (s < 0.105) {
    const u = Math.max(s, 0) / 0.105;
    return { r: Math.max(0.02, Math.sqrt(Math.max(0, 1 - (1 - u) ** 2))), yc: YC - 1.0 * (1 - u) ** 2 };
  }
  if (s < 0.7) return { r: 1, yc: YC };
  const u = Math.min(1, (s - 0.7) / 0.3);
  return { r: 1 - 0.86 * u ** 1.5, yc: YC + 2.6 * u ** 1.6 };
}

// Point on the skin at station z and angle θ (0 = top, +π/2 = right side).
export function skinPoint(z, theta, off = 0) {
  const { r, yc } = profile(z);
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  const n = new THREE.Vector2(s / RX, c / RY).normalize();
  return new THREE.Vector3(RX * r * s + n.x * off, yc + RY * r * c + n.y * off, z);
}

function fuselageGeo() {
  const NZ = 220;
  const NT = 96;
  const pos = [];
  const band = [];
  const ang = [];
  for (let i = 0; i < NZ; i++) {
    const z = Z0 + L * (0.5 - 0.5 * Math.cos((Math.PI * i) / (NZ - 1)));
    for (let j = 0; j <= NT; j++) {
      const th = -Math.PI + (2 * Math.PI * j) / NT;
      const p = skinPoint(z, th);
      pos.push(p.x, p.y, p.z);
      band.push(Math.cos(th));
      ang.push(th);
    }
  }
  const idx = [];
  const W = NT + 1;
  for (let i = 0; i < NZ - 1; i++)
    for (let j = 0; j < NT; j++) {
      const a = i * W + j;
      const b = a + W;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aBand', new THREE.Float32BufferAttribute(band, 1));
  g.setAttribute('aTheta', new THREE.Float32BufferAttribute(ang, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Weld the seam normals along the belly.
  const n = g.attributes.normal;
  for (let i = 0; i < NZ; i++) {
    const a = i * W;
    const b = a + NT;
    const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z);
    n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

// Livery, windows, doors and windscreen painted in the fragment shader from
// the skin coordinates, so lines stay sharp at any zoom.
const LIVERY = /* glsl */ `
uniform float uWindows;
uniform float uXray;
uniform float uGlow;
varying float vBand;
varying float vTheta;
varying float vZ;
float winMask = 0.0;
bool inDoor(float z) {
  return abs(z + 32.6) < 0.62 || abs(z + 11.6) < 0.62 || abs(z - 4.0) < 0.62 || abs(z - 16.2) < 0.62;
}
vec3 livery(vec3 base) {
  vec3 white = vec3(0.86, 0.88, 0.9);
  vec3 navy = vec3(0.016, 0.04, 0.12);
  vec3 gold = vec3(0.66, 0.38, 0.06);
  vec3 c = white;
  float b = vBand;
  float at = abs(vTheta);
  // belly and cheatline
  if (b < -0.37) c = navy;
  else if (b < -0.31) c = gold;
  // tail-cone sweep in navy below the fin
  if (vZ > 26.0 && b > 0.55 - (vZ - 26.0) * 0.06) c = navy;
  // passenger windows
  if (uWindows > 0.5 && b > 0.12 && b < 0.27 && vZ > -31.2 && vZ < 21.0 && !inDoor(vZ)) {
    float f = fract((vZ + 0.3) / 1.02);
    float e = smoothstep(0.26, 0.3, f) * (1.0 - smoothstep(0.7, 0.74, f));
    float r = smoothstep(0.12, 0.14, b) * (1.0 - smoothstep(0.25, 0.27, b));
    winMask = e * r;
  }
  // door outlines
  float dz = 10.0;
  dz = min(dz, abs(vZ + 32.6));
  dz = min(dz, abs(vZ + 11.6));
  if (uWindows > 0.5) {
    dz = min(dz, abs(vZ - 4.0));
    dz = min(dz, abs(vZ - 16.2));
  }
  if (dz < 0.6 && b > -0.1 && b < 0.46) {
    float edge = step(0.55, dz) + step(b, -0.085) + step(0.445, b);
    if (edge > 0.0) c = vec3(0.45, 0.48, 0.52);
  }
  // lower-deck cargo doors (right side)
  if (vTheta > 0.0) {
    float cz = min(abs(vZ + 22.0), abs(vZ - 13.0));
    if (cz < 1.95 && b > -0.86 && b < -0.18) {
      float edge = step(1.9, cz) + step(b, -0.845) + step(-0.195, b);
      if (edge > 0.0) c = vec3(0.45, 0.48, 0.52);
    }
  }
  // flight-deck windscreen
  float zLo = at < 0.92 ? -39.75 : -39.0;
  float zHi = at < 0.92 ? -38.35 : -37.65 - (at - 0.92) * 0.8;
  bool pillar = at < 0.06 || abs(at - 0.52) < 0.035 || abs(at - 0.92) < 0.035;
  if (at < 1.32 && vZ > zLo && vZ < zHi && !pillar) c = vec3(0.03, 0.05, 0.08);
  c = mix(c, vec3(0.02, 0.035, 0.06), winMask);
  if (uXray > 0.5) c = mix(c, vec3(0.45, 0.7, 1.0), 0.65);
  return c;
}
`;

function fuselageMaterial(uniforms) {
  const m = new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.38, metalness: 0.15, side: THREE.DoubleSide });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aBand;\nattribute float aTheta;\nvarying float vBand;\nvarying float vTheta;\nvarying float vZ;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBand = aBand;\nvTheta = aTheta;\nvZ = position.z;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${LIVERY}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = livery(diffuseColor.rgb);')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += winMask * uGlow * vec3(1.0, 0.72, 0.38);',
      );
  };
  m.customProgramCacheKey = () => 'meridian-fuselage-v1';
  return m;
}

// ---------------- lifting surfaces ----------------

const foil = (f) => (f <= 0 || f >= 1 ? 0 : (Math.sqrt(f) * (1 - f)) / 0.3849);

function sectionAt(st, x) {
  let i = 0;
  while (i < st.length - 2 && x > st[i + 1].x) i++;
  const a = st[i];
  const b = st[i + 1];
  const u = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x)));
  const lerp = (k) => a[k] + (b[k] - a[k]) * u;
  return { y: lerp('y'), z: lerp('z'), c: lerp('c'), t: lerp('t') };
}

function surfPoint(st, x, f, side, camber, off = 0) {
  const s = sectionAt(st, x);
  const th = s.t * s.c * foil(f);
  const y = side > 0 ? s.y + th * camber + off : s.y - th * (1 - camber) - off;
  return new THREE.Vector3(x, y, s.z + f * s.c);
}

function spanStations(st, x0, x1, n) {
  const xs = new Set();
  for (let i = 0; i <= n; i++) xs.add(+(x0 + ((x1 - x0) * i) / n).toFixed(4));
  st.forEach((s) => s.x > x0 && s.x < x1 && xs.add(s.x));
  return [...xs].sort((a, b) => a - b);
}

// Closed surface between span stations x0..x1 and chord fractions f0..f1.
function surfaceGeo(st, x0, x1, f0, f1, { n = 8, nf = 12, camber = 0.62, origin = null } = {}) {
  const xs = spanStations(st, x0, x1, n);
  const fs = Array.from({ length: nf + 1 }, (_, k) => f0 + (f1 - f0) * (0.5 - 0.5 * Math.cos((Math.PI * k) / nf)));
  const ringOf = (x) => [...fs.map((f) => surfPoint(st, x, f, 1, camber)), ...[...fs].reverse().map((f) => surfPoint(st, x, f, -1, camber))];
  const rings = xs.map(ringOf);
  const R = rings[0].length;
  const pos = [];
  rings.forEach((ring) => ring.forEach((p) => pos.push(p.x, p.y, p.z)));
  const idx = [];
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < R; j++) {
      const a = i * R + j;
      const b = i * R + ((j + 1) % R);
      idx.push(a, b, a + R, b, b + R, a + R);
    }
  // end caps
  [0, rings.length - 1].forEach((i) => {
    const c = rings[i].reduce((v, p) => v.add(p), new THREE.Vector3()).multiplyScalar(1 / R);
    const ci = pos.length / 3;
    pos.push(c.x, c.y, c.z);
    for (let j = 0; j < R; j++) idx.push(ci, i * R + j, i * R + ((j + 1) % R));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  if (origin) g.translate(-origin.x, -origin.y, -origin.z);
  g.computeVertexNormals();
  return g;
}

// Thin patch lying on a surface: fn(u, v) → point. Used for decals and panels.
function patchGeo(fn, nu = 24, nv = 6) {
  const pos = [];
  const uv = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = fn(i / nu, j / nv);
      pos.push(p.x, p.y, p.z);
      uv.push(i / nu, j / nv);
    }
  const idx = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Right wing; the left is a mirror image.
const WING = [
  { x: 2.4, y: 4.33, z: -8.6, c: 14.6, t: 0.14 },
  { x: 3.9, y: 4.47, z: -7.3, c: 13.3, t: 0.13 },
  { x: 11.5, y: 5.2, z: -2.75, c: 8.75, t: 0.115 },
  { x: 31.6, y: 7.13, z: 9.3, c: 3.1, t: 0.095 },
  { x: 33.3, y: 7.6, z: 10.7, c: 2.3, t: 0.09 },
  { x: 34.2, y: 8.5, z: 11.9, c: 1.5, t: 0.085 },
];
const FLAPS = [
  { x0: 4.0, x1: 11.0, cut: 0.72 },
  { x0: 12.6, x1: 24.0, cut: 0.74 },
];
const SPOILERS = [12.8, 15.6, 18.4, 21.2].map((x0) => ({ x0, x1: x0 + 2.7, f0: 0.56, f1: 0.73 }));
const STAB = [
  { x: 0, y: 8.5, z: 30.8, c: 8.4, t: 0.1 },
  { x: 2.6, y: 8.75, z: 32.3, c: 7.3, t: 0.1 },
  { x: 11.7, y: 9.6, z: 38.0, c: 2.7, t: 0.09 },
];
// Fin built with span along local X; the group turns it upright.
const FIN = [
  { x: 9.4, y: 0, z: 22.0, c: 18.5, t: 0.1 },
  { x: 10.6, y: 0, z: 24.6, c: 14.6, t: 0.11 },
  { x: 13.0, y: 0, z: 27.4, c: 11.6, t: 0.11 },
  { x: 22.1, y: 0, z: 36.6, c: 4.6, t: 0.09 },
];

function hingeOf(st, x, f) {
  return surfPoint(st, x, f, 1, 0.62).add(surfPoint(st, x, f, -1, 0.62)).multiplyScalar(0.5);
}

// ---------------- decals ----------------

function useCanvasTexture(draw, deps) {
  const tex = useMemo(() => {
    // Draw once before upload so the canvas size never changes afterwards.
    const c = document.createElement('canvas');
    draw(c);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    let live = true;
    const paint = () => {
      if (!live) return;
      draw(tex.image);
      tex.needsUpdate = true;
    };
    paint();
    document.fonts?.load('64px ROG').then(paint).catch(() => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function drawTitle(c, variant) {
  c.width = 2048;
  c.height = 170;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.textBaseline = 'middle';
  g.font = '700 128px ROG, "Arial Black", sans-serif';
  const a = 'MERIDIAN ';
  const b = VARIANT_TITLE[variant];
  const wa = g.measureText(a).width;
  const wb = g.measureText(b).width;
  const scale = Math.min(1, 1980 / (wa + wb));
  g.save();
  g.translate(c.width / 2, c.height / 2 + 6);
  g.scale(scale, 1);
  g.fillStyle = NAVY;
  g.fillText(a, -(wa + wb) / 2, 0);
  g.fillStyle = '#b07a18';
  g.fillText(b, -(wa + wb) / 2 + wa, 0);
  g.restore();
}

function drawLogo(c) {
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 512);
  const grad = g.createLinearGradient(0, 120, 0, 420);
  grad.addColorStop(0, '#f3c55a');
  grad.addColorStop(1, '#b57d1c');
  g.fillStyle = grad;
  // Two swept wings meeting in a chevron, with a diamond at the heart.
  const wing = (s) => {
    g.beginPath();
    g.moveTo(256, 380);
    g.lineTo(256 + s * 230, 150);
    g.lineTo(256 + s * 196, 146);
    g.lineTo(256 + s * 40, 300);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(256 + s * 60, 300);
    g.lineTo(256 + s * 196, 176);
    g.lineTo(256 + s * 168, 176);
    g.lineTo(256 + s * 76, 268);
    g.closePath();
    g.fill();
  };
  wing(1);
  wing(-1);
  g.beginPath();
  g.moveTo(256, 236);
  g.lineTo(286, 290);
  g.lineTo(256, 344);
  g.lineTo(226, 290);
  g.closePath();
  g.fill();
}

function drawFlag(c) {
  c.width = 300;
  c.height = 200;
  const g = c.getContext('2d');
  g.fillStyle = '#ff9933';
  g.fillRect(0, 0, 300, 67);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 67, 300, 66);
  g.fillStyle = '#138808';
  g.fillRect(0, 133, 300, 67);
  g.strokeStyle = '#000080';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(150, 100, 26, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    g.beginPath();
    g.moveTo(150, 100);
    g.lineTo(150 + Math.cos(a) * 26, 100 + Math.sin(a) * 26);
    g.lineWidth = 1.5;
    g.stroke();
  }
}

function drawDoor(c) {
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = WHITE;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#7b828a';
  g.lineWidth = 6;
  g.strokeRect(4, 4, 248, 248);
  g.fillStyle = '#9aa1a8';
  [64, 128, 192].forEach((x) => g.fillRect(x - 10, 228, 20, 10));
}

const decalProps = { transparent: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide, roughness: 0.4 };

// ---------------- sub-assemblies ----------------

const NAC = { x: 11.8, y: 2.9, z: -7.2 };

function Engine({ n1Ref, reverseRef, glow }) {
  const fan = useRef();
  const sleeve = useRef();
  const geos = useMemo(() => {
    const lathe = (pts) => {
      const g = new THREE.LatheGeometry(
        pts.map(([r, z]) => new THREE.Vector2(r, z)),
        48,
      );
      g.rotateX(Math.PI / 2);
      return g;
    };
    return {
      cowl: lathe([
        [1.78, 0],
        [1.98, 0.18],
        [2.06, 0.7],
        [2.07, 2.4],
        [1.98, 4.0],
      ]),
      sleeve: lathe([
        [1.98, 4.0],
        [1.86, 5.3],
        [1.62, 6.5],
      ]),
      inner: lathe([
        [1.76, 0],
        [1.76, 1.1],
      ]),
      core: lathe([
        [1.12, 5.6],
        [1.06, 6.9],
        [0.78, 7.9],
      ]),
      plug: lathe([
        [0.6, 7.7],
        [0.42, 8.5],
        [0.02, 9.1],
      ]),
      spinner: lathe([
        [0.02, 0.35],
        [0.36, 0.75],
        [0.56, 1.1],
      ]),
      cascade: lathe([
        [1.93, 4.0],
        [1.88, 5.2],
      ]),
    };
  }, []);

  useFrame((_, dt) => {
    if (fan.current) fan.current.rotation.z += Math.min(dt, 0.05) * (0.6 + 38 * n1Ref.current) * n1Ref.current;
    if (sleeve.current) sleeve.current.position.z = 1.2 * reverseRef.current;
  });

  const navy = { color: NAVY, roughness: 0.35, metalness: 0.4, side: THREE.DoubleSide, emissive: glow };
  return (
    <group position={[NAC.x, NAC.y, NAC.z]}>
      <mesh geometry={geos.cowl} castShadow>
        <meshStandardMaterial {...navy} />
      </mesh>
      <mesh position={[0, 0, 0.12]} rotation={[0, 0, 0]}>
        <torusGeometry args={[1.9, 0.12, 10, 48]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh geometry={geos.inner}>
        <meshStandardMaterial color="#9aa3ad" metalness={0.7} roughness={0.3} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 0, 1.12]}>
        <circleGeometry args={[1.76, 40]} />
        <meshStandardMaterial color="#0a0c10" side={THREE.DoubleSide} />
      </mesh>
      <group ref={fan} position={[0, 0, 1.0]}>
        {Array.from({ length: 20 }, (_, i) => (
          <group key={i} rotation={[0, 0, (i / 20) * Math.PI * 2]}>
            <mesh position={[0, 1.12, 0]} rotation={[0, 0.55, 0]}>
              <boxGeometry args={[0.2, 1.22, 0.04]} />
              <meshStandardMaterial color="#5c6670" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh geometry={geos.spinner}>
        <meshStandardMaterial color="#c9ced4" metalness={0.6} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.cascade}>
        <meshStandardMaterial color="#1b1f24" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <group ref={sleeve}>
        <mesh geometry={geos.sleeve} castShadow>
          <meshStandardMaterial {...navy} />
        </mesh>
      </group>
      <mesh geometry={geos.core}>
        <meshStandardMaterial color="#8c939b" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geos.plug}>
        <meshStandardMaterial color="#5a4a3c" metalness={0.6} roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      {/* pylon */}
      <mesh position={[0, 2.05, 3.9]} castShadow>
        <boxGeometry args={[0.5, 0.9, 8.2]} />
        <meshStandardMaterial color={WHITE} roughness={0.45} />
      </mesh>
    </group>
  );
}

function Wheel({ r = 0.68, w = 0.45 }) {
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow>
        <cylinderGeometry args={[r, r, w, 20]} />
        <meshStandardMaterial color="#16181b" roughness={0.9} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[r * 0.55, r * 0.55, w + 0.02, 16]} />
        <meshStandardMaterial color="#9ea5ad" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

const strutMat = { color: '#b8bec5', metalness: 0.75, roughness: 0.3 };

function MainGear({ gearRef, glow }) {
  const g = useRef();
  useFrame(() => {
    const d = gearRef.current;
    if (!g.current) return;
    g.current.rotation.z = -(1 - d) * 1.55;
    g.current.visible = d > 0.02;
  });
  return (
    <group ref={g} position={[5.8, 3.9, 6.1]}>
      <mesh position={[0, -1.45, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 2.9, 12]} />
        <meshStandardMaterial {...strutMat} emissive={glow} />
      </mesh>
      <mesh position={[0, -1.6, -0.7]} rotation={[0.5, 0, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 2.4, 8]} />
        <meshStandardMaterial {...strutMat} />
      </mesh>
      <mesh position={[0, -2.95, 0]}>
        <boxGeometry args={[0.3, 0.3, 3.4]} />
        <meshStandardMaterial {...strutMat} />
      </mesh>
      {[-1.4, 0, 1.4].map((z) =>
        [-0.62, 0.62].map((x) => (
          <group key={`${x}${z}`} position={[x, -3.22, z]}>
            <Wheel />
          </group>
        )),
      )}
    </group>
  );
}

function NoseGear({ gearRef }) {
  const g = useRef();
  useFrame(() => {
    const d = gearRef.current;
    if (!g.current) return;
    g.current.rotation.x = (1 - d) * 1.6;
    g.current.visible = d > 0.02;
  });
  return (
    <group ref={g} position={[0, 2.95, -33.6]}>
      <mesh position={[0, -1.1, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 2.2, 10]} />
        <meshStandardMaterial {...strutMat} />
      </mesh>
      {[-0.33, 0.33].map((x) => (
        <group key={x} position={[x, -2.33, 0.05]}>
          <Wheel r={0.6} w={0.36} />
        </group>
      ))}
    </group>
  );
}

function Wing({ flapsRef, spoilersRef, glow, side }) {
  const geos = useMemo(() => {
    const strips = [
      [WING[0].x, 4.0, 0, 1],
      [4.0, 11.0, 0, 0.72],
      [11.0, 12.6, 0, 1],
      [12.6, 24.0, 0, 0.74],
      [24.0, 34.2, 0, 1],
    ].map(([a, b, f0, f1]) => surfaceGeo(WING, a, b, f0, f1, { n: Math.max(2, Math.round((b - a) / 1.2)) }));
    const flaps = FLAPS.map((f) => {
      const A = hingeOf(WING, f.x0, f.cut);
      const B = hingeOf(WING, f.x1, f.cut);
      return {
        geo: surfaceGeo(WING, f.x0, f.x1, f.cut, 1, { n: 6, nf: 8, origin: A }),
        origin: A,
        axis: B.clone().sub(A).normalize(),
      };
    });
    const spoilers = SPOILERS.map((s) => {
      const A = surfPoint(WING, s.x0, s.f0, 1, 0.62, 0.03);
      const B = surfPoint(WING, s.x1, s.f0, 1, 0.62, 0.03);
      const geo = patchGeo((u, v) => surfPoint(WING, s.x0 + (s.x1 - s.x0) * u, s.f0 + (s.f1 - s.f0) * v, 1, 0.62, 0.04).sub(A), 6, 3);
      return { geo, origin: A, axis: B.clone().sub(A).normalize() };
    });
    const fairings = [6.5, 15.5, 21.5].map((x) => {
      const p = surfPoint(WING, x, 0.82, -1, 0.62);
      return { x, y: p.y - 0.25, z: p.z + 0.6 };
    });
    return { strips, flaps, spoilers, fairings };
  }, []);

  const flapRefs = useRef([]);
  const spoilerRefs = useRef([]);
  const lamp = useRef();
  useFrame((state) => {
    const f = flapsRef.current;
    geos.flaps.forEach((fl, i) => {
      const g = flapRefs.current[i];
      if (!g) return;
      g.quaternion.setFromAxisAngle(fl.axis, 0.62 * f);
      g.position.set(fl.origin.x, fl.origin.y - 0.15 * f, fl.origin.z + 1.3 * f);
    });
    const s = spoilersRef.current;
    geos.spoilers.forEach((sp, i) => {
      const g = spoilerRefs.current[i];
      if (g) g.quaternion.setFromAxisAngle(sp.axis, -0.9 * s);
    });
    if (lamp.current) lamp.current.visible = state.clock.elapsedTime % 1.2 < 0.08;
  });

  const skin = { color: '#d9dde2', roughness: 0.42, metalness: 0.25, side: THREE.DoubleSide, emissive: glow };
  return (
    <group>
      {geos.strips.map((g, i) => (
        <mesh key={i} geometry={g} castShadow receiveShadow>
          <meshStandardMaterial {...skin} />
        </mesh>
      ))}
      {geos.flaps.map((fl, i) => (
        <group key={`f${i}`} ref={(el) => (flapRefs.current[i] = el)} position={fl.origin}>
          <mesh geometry={fl.geo} castShadow>
            <meshStandardMaterial {...skin} color="#c9ced4" />
          </mesh>
        </group>
      ))}
      {geos.spoilers.map((sp, i) => (
        <group key={`s${i}`} ref={(el) => (spoilerRefs.current[i] = el)} position={sp.origin}>
          <mesh geometry={sp.geo}>
            <meshStandardMaterial color="#c3c8ce" roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {geos.fairings.map((f) => (
        <mesh key={f.x} position={[f.x, f.y, f.z]} rotation={[Math.PI / 2, 0, 0]} scale={[0.35, 2.4, 0.45]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#d2d6db" roughness={0.45} />
        </mesh>
      ))}
      {/* nav light: green on the right tip, red on the left (mirrored group) */}
      <mesh position={[34.25, 8.55, 12.6]}>
        <sphereGeometry args={[0.16, 10, 8]} />
        <meshBasicMaterial color={side > 0 ? '#3dff6a' : '#ff3030'} toneMapped={false} />
      </mesh>
      <mesh ref={lamp} position={[34.25, 8.6, 13.2]}>
        <sphereGeometry args={[0.2, 10, 8]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Stabiliser() {
  const geo = useMemo(() => surfaceGeo(STAB, 0, 11.7, 0, 1, { n: 8, camber: 0.5 }), []);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color="#d9dde2" roughness={0.42} metalness={0.25} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Fin({ glow }) {
  const logo = useCanvasTexture(drawLogo, []);
  const flag = useCanvasTexture(drawFlag, []);
  const geos = useMemo(() => {
    const fin = surfaceGeo(FIN, 9.4, 22.1, 0, 1, { n: 10, camber: 0.5 });
    const patch = (x0, x1, f0, f1, side) =>
      patchGeo((u, v) => surfPoint(FIN, x0 + (x1 - x0) * v, f0 + (f1 - f0) * (side > 0 ? u : 1 - u), side, 0.5, 0.025), 12, 8);
    return {
      fin,
      logo: [patch(13.6, 19.4, 0.18, 0.78, 1), patch(13.6, 19.4, 0.18, 0.78, -1)],
      flag: [patch(20.2, 21.4, 0.34, 0.78, 1), patch(20.2, 21.4, 0.34, 0.78, -1)],
    };
  }, []);
  return (
    <group rotation={[0, 0, Math.PI / 2]}>
      <mesh geometry={geos.fin} castShadow>
        <meshStandardMaterial color={NAVY} roughness={0.35} metalness={0.3} side={THREE.DoubleSide} emissive={glow} />
      </mesh>
      {geos.logo.map((g, i) => (
        <mesh key={`l${i}`} geometry={g}>
          <meshStandardMaterial map={logo} metalness={0.6} {...decalProps} />
        </mesh>
      ))}
      {geos.flag.map((g, i) => (
        <mesh key={`f${i}`} geometry={g}>
          <meshStandardMaterial map={flag} {...decalProps} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------- interior (X-ray) ----------------

function seatGeo() {
  const cushion = new THREE.BoxGeometry(0.46, 0.14, 0.5);
  cushion.translate(0, 0.45, 0);
  const back = new THREE.BoxGeometry(0.46, 0.72, 0.1);
  back.translate(0, 0.82, 0.24);
  const arm = new THREE.BoxGeometry(0.05, 0.2, 0.45);
  arm.translate(0.23, 0.6, 0);
  const g = mergeGeometries([cushion, back, arm]);
  return g;
}

function Seats({ rows, z0, pitch, cols, scale, color }) {
  const ref = useRef();
  const geo = useMemo(seatGeo, []);
  const count = rows * cols.length;
  useEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(...scale);
    let k = 0;
    for (let r = 0; r < rows; r++)
      cols.forEach((x) => {
        m.compose(new THREE.Vector3(x, 6.4, z0 + r * pitch), q, s);
        ref.current.setMatrixAt(k++, m);
      });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [rows, z0, pitch, cols, scale]);
  return (
    <instancedMesh ref={ref} args={[geo, null, count]}>
      <meshStandardMaterial color={color} roughness={0.7} emissive={color} emissiveIntensity={0.25} />
    </instancedMesh>
  );
}

const ECO_COLS = [-2.525, -2.055, -1.585, -0.705, -0.235, 0.235, 0.705, 1.585, 2.055, 2.525];
const PREM_COLS = [-2.43, -1.88, -0.825, -0.275, 0.275, 0.825, 1.88, 2.43];
const BIZ_COLS = [-2.45, -0.5, 0.5, 2.45];

function Boxes({ items, size, color, opacity = 1, emissive }) {
  const ref = useRef();
  useEffect(() => {
    const m = new THREE.Matrix4();
    items.forEach((p, i) => {
      m.makeTranslation(p[0], p[1], p[2]);
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[null, null, items.length]}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.6} transparent={opacity < 1} opacity={opacity} emissive={emissive || '#000'} emissiveIntensity={emissive ? 0.5 : 0} />
    </instancedMesh>
  );
}

export function ULD({ color = '#9aa3ab' }) {
  // PMC pallet with a contoured main-deck load under a cargo net.
  const [w, h, d] = [2.44, 2.4, 3.18];
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h * 0.62);
    s.lineTo(w / 2 - 0.55, h);
    s.lineTo(-w / 2 + 0.55, h);
    s.lineTo(-w / 2, h * 0.62);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.1, bevelEnabled: false });
    g.translate(0, 0.08, -(d - 0.1) / 2);
    return g;
  }, [w, h, d]);
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[w, 0.08, d]} />
        <meshStandardMaterial color="#c0c5ca" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh geometry={shape} castShadow>
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 1.25, 0]}>
          <boxGeometry args={[0.05, 2.36, d - 0.06]} />
          <meshStandardMaterial color="#2c2f2a" />
        </mesh>
      ))}
    </group>
  );
}

function Interior({ variant, highlight }) {
  const hold = useMemo(() => {
    const fwd = [];
    for (let z = -28.2; z <= -10; z += 1.62) [-0.85, 0.85].forEach((x) => fwd.push([x, 4.42, z]));
    const aftStart = variant === 'lr' ? 15.2 : 9.4;
    const aft = [];
    for (let z = aftStart; z <= 20.6; z += 1.62) [-0.85, 0.85].forEach((x) => aft.push([x, 4.42, z]));
    const bunks = [];
    [-1.45, 1.45].forEach((x) => [4.1, 4.85, 5.6].forEach((y) => [-6.6, -4.4, -2.2].forEach((z) => bunks.push([x, y, z]))));
    const racks = [];
    [-1.4, -0.45, 0.45, 1.4].forEach((x) => [3.6, 5.0, 6.4].forEach((z) => racks.push([x, 4.75, z])));
    const pallets = [];
    for (let z = -30.5; z <= 17; z += 3.3) [-1.35, 1.35].forEach((x) => pallets.push([x, z]));
    return { fwd, aft, bunks, racks, pallets };
  }, [variant]);
  const hi = (id) => (highlight === id ? 1 : 0);
  return (
    <group>
      {/* decks */}
      <mesh position={[0, 6.38, -5]}>
        <boxGeometry args={[6.4, 0.06, 59]} />
        <meshStandardMaterial color="#2a3545" emissive={hi('cabin') ? '#12304a' : '#000'} />
      </mesh>
      <mesh position={[0, 3.58, -4]}>
        <boxGeometry args={[4.4, 0.06, 53]} />
        <meshStandardMaterial color="#2a3545" emissive={hi('cargo') ? '#12304a' : '#000'} />
      </mesh>

      {variant === 'f' ? (
        hold.pallets.map(([x, z]) => (
          <group key={`${x}${z}`} position={[x, 6.42, z]} scale={[0.95, 0.95, 0.95]}>
            <ULD color={(Math.round(z) + (x > 0 ? 1 : 0)) % 2 ? '#8a939b' : '#a8a08c'} />
          </group>
        ))
      ) : (
        <>
          <Seats rows={11} z0={-30.4} pitch={1.9} cols={BIZ_COLS} scale={[1.6, 1.15, 1.9]} color="#3d6fe0" />
          <Seats rows={7} z0={-8.2} pitch={1.0} cols={PREM_COLS} scale={[1.15, 1.05, 1.2]} color="#a35ad8" />
          <Seats rows={25} z0={0.2} pitch={0.81} cols={ECO_COLS} scale={[1, 1, 1]} color="#e8c071" />
          <Boxes items={[[-2.3, 7.4, -33.6], [2.3, 7.4, -33.6], [-2.2, 7.4, -9.5], [2.2, 7.4, -9.5], [0, 7.4, -0.9], [-2.4, 7.4, 21.4], [2.4, 7.4, 21.4]]} size={[1.4, 2.0, 1.2]} color="#7d8896" />
        </>
      )}

      <Boxes items={hold.fwd} size={[1.56, 1.62, 1.5]} color="#9ba4ad" emissive={hi('cargo') ? '#2a5a80' : null} />
      <Boxes items={hold.aft} size={[1.56, 1.62, 1.5]} color="#9ba4ad" emissive={hi('cargo') ? '#2a5a80' : null} />
      {variant === 'lr' && (
        <mesh position={[0, 4.6, 12]} rotation={[Math.PI / 2, 0, 0]}>
          <capsuleGeometry args={[1.0, 3.6, 6, 16]} />
          <meshStandardMaterial color="#c9a23a" metalness={0.6} roughness={0.35} />
        </mesh>
      )}

      {/* crew rest module */}
      <mesh position={[0, 4.8, -4.4]}>
        <boxGeometry args={[4.2, 2.3, 6.8]} />
        <meshStandardMaterial color="#7a4fc4" transparent opacity={0.35} emissive="#5b2fa8" emissiveIntensity={hi('crewrest') ? 0.9 : 0.25} />
      </mesh>
      <Boxes items={hold.bunks} size={[0.95, 0.12, 2.0]} color="#e9e4f5" />

      {/* systems & avionics */}
      <Boxes items={hold.racks} size={[0.7, 2.1, 1.1]} color="#1f2833" emissive={hi('avionics') ? '#2f8cff' : '#0a3a70'} />
    </group>
  );
}

// ---------------- aircraft ----------------

export default function Meridian({
  variant = 'pax',
  gear = 1,
  flaps = 0,
  spoilers = 0,
  reverse = 0,
  n1 = 0.3,
  door = 0,
  xray = false,
  highlight = null,
  lights = true,
  windowGlow = 0,
  stateRef = null,
}) {
  const uniforms = useMemo(() => ({ uWindows: { value: 1 }, uXray: { value: 0 }, uGlow: { value: 0 } }), []);
  const fuselage = useMemo(fuselageGeo, []);
  const skin = useMemo(() => fuselageMaterial(uniforms), [uniforms]);
  const title = useCanvasTexture((c) => drawTitle(c, variant), [variant]);
  const doorTex = useCanvasTexture(drawDoor, []);

  const decals = useMemo(() => {
    const title = (side) =>
      patchGeo((u, v) => {
        const z = side > 0 ? -14.2 - 16.8 * u : -31.0 + 16.8 * u;
        const b = 0.38 + 0.36 * v;
        return skinPoint(z, side * Math.acos(b), 0.02);
      }, 40, 4);
    const cargoDoor = (off) =>
      patchGeo((u, v) => {
        const z = 13.6 + 4.2 * u;
        const b = -0.14 + 0.73 * v;
        return skinPoint(z, -Math.acos(b), off);
      }, 10, 10);
    const hinge = skinPoint(15.7, -Math.acos(0.59), 0.03);
    const door = cargoDoor(0.035);
    door.translate(-hinge.x, -hinge.y, 0);
    return { titleR: title(1), titleL: title(-1), door, opening: cargoDoor(0.012), hinge };
  }, []);

  useEffect(() => {
    uniforms.uWindows.value = variant === 'f' ? 0 : 1;
    uniforms.uXray.value = xray ? 1 : 0;
    uniforms.uGlow.value = windowGlow;
    skin.transparent = xray;
    skin.opacity = xray ? 0.17 : 1;
    skin.depthWrite = !xray;
    skin.needsUpdate = true;
  }, [variant, xray, windowGlow, uniforms, skin]);

  // Smoothed control state so prop changes animate in the inspect view.
  const gearRef = useRef(gear);
  const flapsRef = useRef(flaps);
  const spoilersRef = useRef(spoilers);
  const reverseRef = useRef(reverse);
  const n1Ref = useRef(n1);
  const doorRef = useRef(door);
  const doorGroup = useRef();
  const beacon = useRef();
  const [doorShown, setDoorShown] = useState(door > 0.01);

  useFrame((state, dt) => {
    const S = stateRef?.current;
    if (S) {
      // Mission playback: values come straight from the timeline.
      gearRef.current = S.gear;
      flapsRef.current = S.flaps;
      spoilersRef.current = S.spoilers;
      reverseRef.current = S.reverse;
      n1Ref.current = S.n1;
      doorRef.current = S.door || 0;
    } else {
      const d = Math.min(dt, 0.05);
      const k = Math.min(1, d * 1.6);
      gearRef.current += (gear - gearRef.current) * k;
      flapsRef.current += (flaps - flapsRef.current) * k;
      spoilersRef.current += (spoilers - spoilersRef.current) * Math.min(1, d * 4);
      reverseRef.current += (reverse - reverseRef.current) * Math.min(1, d * 3);
      n1Ref.current += (n1 - n1Ref.current) * Math.min(1, d * 0.9);
      doorRef.current += (door - doorRef.current) * k;
    }
    if (doorGroup.current) doorGroup.current.rotation.z = -1.9 * doorRef.current;
    const open = doorRef.current > 0.01;
    if (open !== doorShown) setDoorShown(open);
    if (beacon.current) beacon.current.visible = lights && state.clock.elapsedTime % 1.1 < 0.15;
  });

  const glow = (id) => (highlight === id ? '#0d2a3a' : '#000000');

  return (
    <group>
      {/* fuselage */}
      <mesh geometry={fuselage} material={skin} castShadow receiveShadow renderOrder={xray ? 2 : 0} />
      <mesh position={[0, 9.62, 41.79]} scale={[1, RY / RX, 1]}>
        <circleGeometry args={[RX * 0.14, 20]} />
        <meshStandardMaterial color="#2a2d31" side={THREE.DoubleSide} />
      </mesh>
      {!xray && (
        <>
          <mesh geometry={decals.titleR}>
            <meshStandardMaterial map={title} {...decalProps} />
          </mesh>
          <mesh geometry={decals.titleL}>
            <meshStandardMaterial map={title} {...decalProps} />
          </mesh>
          {/* wing-to-body fairing */}
          <EPart offset={[0, -6, 0]} label="Wing-to-body fairing" at={[0, 1.4, -1.8]} size={2.2}>
            <mesh position={[0, 3.75, -1.8]} scale={[4.25, 1.25, 15.5]}>
              <sphereGeometry args={[1, 32, 16]} />
              <meshStandardMaterial color="#0f1d40" roughness={0.4} metalness={0.2} />
            </mesh>
          </EPart>
        </>
      )}

      {/* main-deck cargo door (freighter) */}
      {variant === 'f' && (
        <>
          {doorShown && (
            <mesh geometry={decals.opening}>
              <meshStandardMaterial color="#0d0f12" polygonOffset polygonOffsetFactor={-1} side={THREE.DoubleSide} />
            </mesh>
          )}
          <group ref={doorGroup} position={[decals.hinge.x, decals.hinge.y, 0]}>
            <mesh geometry={decals.door} castShadow>
              <meshStandardMaterial map={doorTex} roughness={0.4} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} />
            </mesh>
          </group>
        </>
      )}

      {xray && <Interior variant={variant} highlight={highlight} />}

      {/* wings, engines, gear: right side, then mirrored */}
      {[1, -1].map((s) => (
        <group key={s} scale={[s, 1, 1]}>
          <EPart offset={[9, 1.5, 2]} label={s > 0 ? 'Wing, flaps & spoilers' : null} at={[22, 10, 8]} size={2.2}>
            <Wing flapsRef={flapsRef} spoilersRef={spoilersRef} glow={glow('wing')} side={s} />
          </EPart>
          <EPart offset={[5, -5, -7]} label={s > 0 ? 'AE-900 engines' : null} at={[11.8, 6.5, -5]} size={2.2}>
            <Engine n1Ref={n1Ref} reverseRef={reverseRef} glow={glow('engine')} />
          </EPart>
          <EPart offset={[2, -4, 0]} label={s > 0 ? 'Main gear (6-wheel)' : null} at={[5.8, -1, 6]} size={2.2}>
            <MainGear gearRef={gearRef} glow={glow('gear')} />
          </EPart>
          <EPart offset={[6, 1, 6]} label={s > 0 ? 'Horizontal stabiliser' : null} at={[8, 11.5, 36]} size={2.2}>
            <Stabiliser />
          </EPart>
        </group>
      ))}
      <EPart offset={[0, -3, -4]} label="Nose gear" at={[0, -1, -33.6]} size={2.2}>
        <NoseGear gearRef={gearRef} />
      </EPart>
      <EPart offset={[0, 8, 5]} label="Fin, chevron & tricolour" at={[0, 24, 37]} size={2.2}>
        <Fin glow={glow('tail')} />
      </EPart>

      {/* beacons */}
      <mesh ref={beacon} position={[0, 11.28, -6]}>
        <sphereGeometry args={[0.22, 10, 8]} />
        <meshBasicMaterial color="#ff2020" toneMapped={false} />
      </mesh>
    </group>
  );
}
