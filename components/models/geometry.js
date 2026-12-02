import * as THREE from 'three';

// Shared helpers for the code-built airframes.

// Ring of cross-section points from a station [z, halfWidth, top, chine, bottom].
// `octagon` suits rounded or faceted fuselages; `boxy` gives flat vertical
// sides for cargo airframes.
export function octagon([, w, t, c, b]) {
  const half = [
    [0, t],
    [w * 0.58, t - (t - c) * 0.15],
    [w, c],
    [w * 0.6, b + (c - b) * 0.12],
    [0, b],
  ];
  return mirrorHalf(half);
}

export function boxy([, w, t, , b]) {
  const r = Math.min(0.6, (t - b) * 0.2);
  const half = [
    [0, t],
    [w * 0.74, t - 0.04],
    [w, t - r],
    [w, b + r * 0.8],
    [w * 0.8, b],
    [0, b],
  ];
  return mirrorHalf(half);
}

function mirrorHalf(half) {
  const full = [...half];
  for (let i = half.length - 2; i > 0; i--) full.push([-half[i][0], half[i][1]]);
  return full;
}

// Lofts stations into a flat-shaded mesh. `skip` lists ring segments to leave
// open (segment i joins point i to i+1); `caps` closes the two ends.
export function loft(stations, { ring = octagon, skip = [], caps = true } = {}) {
  const rings = stations.map((s) => ring(s).map(([x, y]) => new THREE.Vector3(x, y, s[0])));
  const n = rings[0].length;
  const pos = [];
  const tri = (a, b, c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let r = 0; r < rings.length - 1; r++) {
    const A = rings[r];
    const B = rings[r + 1];
    for (let i = 0; i < n; i++) {
      if (skip.includes(i)) continue;
      const j = (i + 1) % n;
      tri(A[i], A[j], B[i]);
      tri(A[j], B[j], B[i]);
    }
  }
  if (caps) {
    const centre = (R) => R.reduce((v, p) => v.add(p), new THREE.Vector3()).multiplyScalar(1 / n);
    const first = rings[0];
    const last = rings[rings.length - 1];
    const c0 = centre(first);
    const c1 = centre(last);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri(c0, first[j], first[i]);
      tri(c1, last[i], last[j]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  // Make normals point away from the centreline.
  const p = geo.attributes.position;
  const nrm = geo.attributes.normal;
  let cy = 0;
  for (let i = 0; i < p.count; i++) cy += p.getY(i);
  cy /= p.count;
  let out = 0;
  for (let i = 0; i < p.count; i += 9) out += p.getX(i) * nrm.getX(i) + (p.getY(i) - cy) * nrm.getY(i);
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

export function plate(points, depth = 0.08) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return geo;
}
