'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import * as THREE from 'three';
import { useApp, QUALITY } from '@/lib/store';
import { PLATFORMS, PLATFORM_BY_ID, METRICS, formatValue, barLength } from '@/lib/compare';
import GltfAircraft from '@/components/models/GltfAircraft';
import Aircraft from '@/components/models/Aircraft';
import Rudra from '@/components/models/Rudra';
import GarudLift from '@/components/models/GarudLift';
import Vayu from '@/components/models/Vayu';
import Meridian from '@/components/models/Meridian';
import Aurora from '@/components/models/Aurora';
import { Soldier } from '@/components/models/Cargo';
import { Label } from '@/components/scenes/IndiaMapScene';
import SceneBoundary from '@/components/ui/SceneBoundary';
import Footer from '@/components/ui/Footer';

const COLORS = ['#4fc3ff', '#ffb43c'];

function Model({ id }) {
  switch (id) {
    case 'su30':
      return <GltfAircraft id="su30" />;
    case 'fx31':
      return <Aircraft variant="stealth" weapons={false} afterburner={0} />;
    case 'rudra':
      return <Rudra gear rpm={0.25} />;
    case 'garud':
      return <GarudLift rpm={0.25} />;
    case 'vayu':
      return <Vayu rpm={0.25} variant={null} />;
    case 'meridian':
      return <Meridian gear={1} n1={0.15} lights />;
    case 'aurora':
      return <Aurora mode="cruise" afterburner={0} />;
    default:
      return null;
  }
}

// Puts a model's lowest point on the ground and centres it, then reports
// its measured size so the pair can be laid out at true scale.
function Grounded({ children, onSize }) {
  const inner = useRef();
  const frames = useRef(0);
  const last = useRef('');
  const box = useMemo(() => new THREE.Box3(), []);
  const size = useMemo(() => new THREE.Vector3(), []);
  const centre = useMemo(() => new THREE.Vector3(), []);
  useLayoutEffect(() => {
    frames.current = 0;
  });
  useFrame(() => {
    if (!inner.current || frames.current > 40) return;
    frames.current++;
    inner.current.position.set(0, 0, 0);
    inner.current.updateWorldMatrix(true, true);
    box.setFromObject(inner.current, true);
    if (box.isEmpty()) return;
    box.getSize(size);
    box.getCenter(centre);
    const parent = inner.current.parent;
    const local = parent.worldToLocal(centre.clone());
    const minY = parent.worldToLocal(box.min.clone()).y;
    inner.current.position.set(-local.x, -minY, -local.z);
    const key = size.toArray().map((v) => v.toFixed(1)).join(',');
    if (key !== last.current) {
      last.current = key;
      onSize?.(size.clone());
    }
  });
  return <group ref={inner}>{children}</group>;
}

// X positions of the pair, centred on the origin, with a gap scaled to size.
function layout(sizes) {
  const a = sizes[0]?.x || 20;
  const b = sizes[1]?.x || 20;
  const gap = Math.max(6, 0.08 * Math.max(a, b));
  const shift = (b - a) / 2;
  return [-(a / 2 + gap / 2) - shift, b / 2 + gap / 2 - shift];
}

function CameraFit({ sizes, focus }) {
  const { camera, controls, size: view } = useThree();
  const want = useRef({ pos: new THREE.Vector3(30, 14, 40), target: new THREE.Vector3(0, 3, 0) });
  const moving = useRef(0);
  useEffect(() => {
    const [a, b] = sizes;
    if (!a || !b) return;
    const total = a.x + b.x + Math.max(6, 0.08 * Math.max(a.x, b.x));
    const h = Math.max(a.y, b.y);
    const narrow = view.width / view.height < 1 ? 1.7 : 1;
    let d;
    let x = 0;
    if (focus === null) d = Math.max(total, h * 2.2) * 0.95 * narrow + 8;
    else {
      const s = sizes[focus];
      d = Math.max(s.x, s.z, s.y * 2.2) * 1.25 * narrow + 6;
      x = layout(sizes)[focus];
    }
    want.current.pos.set(x + d * 0.45, d * 0.32, d * 0.95);
    want.current.target.set(x, Math.min(h, d * 0.2) * 0.35, 0);
    moving.current = 1.6;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sizes[0]?.x, sizes[1]?.x, sizes[0]?.y, sizes[1]?.y, focus]);
  useFrame((_, dt) => {
    if (moving.current <= 0 || !controls) return;
    moving.current -= dt;
    const k = 1 - Math.exp(-dt * 4);
    camera.position.lerp(want.current.pos, k);
    controls.target.lerp(want.current.target, k);
    controls.update();
  });
  return null;
}

function Stage({ ids, sizes, setSize, focus, q }) {
  const [a, b] = sizes;
  const big = Math.max(a?.x || 20, b?.x || 20);
  const xs = layout(sizes);
  const cell = big > 150 ? 10 : 1;
  return (
    <>
      <color attach="background" args={['#070b11']} />
      <fog attach="fog" args={['#070b11', big * 3, big * 7]} />
      <hemisphereLight args={['#dbe9ff', '#2a3442', 1.3]} />
      <directionalLight position={[big, big * 1.5, big]} intensity={2.6} castShadow={q.shadows} />
      <directionalLight position={[-big, big * 0.4, -big]} intensity={1} color="#ffb35c" />
      <Grid
        args={[10, 10]}
        cellSize={cell}
        cellThickness={0.6}
        cellColor="#16334a"
        sectionSize={cell * 10}
        sectionThickness={1.2}
        sectionColor="#2a6a8e"
        fadeDistance={big * 6}
        fadeStrength={1.5}
        infiniteGrid
      />
      {ids.map((id, i) => (
        <group key={`${i}-${id}`} position={[xs[i], 0, 0]}>
          <Suspense fallback={null}>
            <group rotation={[0, Math.PI, 0]}>
              <Grounded onSize={(s) => setSize(i, s)}>
                <Model id={id} />
              </Grounded>
            </group>
          </Suspense>
          <group position={[(sizes[i]?.x || 20) / 2 + 1.2, 0, (sizes[i]?.z || 20) / 2 - 1]}>
            <Soldier />
          </group>
          <Label
            text={PLATFORM_BY_ID[id].name}
            position={[0, (sizes[i]?.y || 6) + Math.max(2, big * 0.06), 0]}
            size={Math.max(1.4, big * 0.045)}
            color={COLORS[i]}
            bold
          />
        </group>
      ))}
      <CameraFit sizes={sizes} focus={focus} />
      <OrbitControls makeDefault enablePan={false} minDistance={6} maxDistance={big * 6} maxPolarAngle={Math.PI * 0.49} />
    </>
  );
}

function Picker({ value, other, onChange, color, label }) {
  return (
    <label className="compare-pick" style={{ borderColor: color }}>
      <span className="kicker" style={{ color }}>
        {label}
      </span>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
        {PLATFORMS.map((p) => (
          <option key={p.id} value={p.id} disabled={p.id === other}>
            {p.name} {p.type === 'real' ? '' : '(concept)'}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function CompareClient() {
  const quality = useApp((s) => s.quality);
  const q = QUALITY[quality];
  const [ids, setIds] = useState(['su30', 'fx31']);
  const [sizes, setSizes] = useState([null, null]);
  const [focus, setFocus] = useState(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const a = p.get('a');
    const b = p.get('b');
    if (PLATFORM_BY_ID[a] && PLATFORM_BY_ID[b] && a !== b) setIds([a, b]);
  }, []);

  useEffect(() => {
    const url = `${window.location.pathname}?a=${ids[0]}&b=${ids[1]}`;
    window.history.replaceState(null, '', url);
  }, [ids]);

  function pick(i, id) {
    setIds((cur) => {
      const n = [...cur];
      n[i] = id;
      return n;
    });
    setSizes((cur) => {
      const n = [...cur];
      n[i] = null;
      return n;
    });
    setFocus(null);
  }

  function swap() {
    setIds(([a, b]) => [b, a]);
    setSizes(([a, b]) => [b, a]);
    setFocus(null);
  }

  const setSize = useMemo(
    () => (i, s) =>
      setSizes((cur) => {
        const n = [...cur];
        n[i] = s;
        return n;
      }),
    [],
  );

  const P = ids.map((id) => PLATFORM_BY_ID[id]);
  const smaller = P[0].values.length <= P[1].values.length ? 0 : 1;
  const ratio = Math.max(P[0].values.length, P[1].values.length) / Math.min(P[0].values.length, P[1].values.length);

  return (
    <main>
      <section className="section" style={{ paddingTop: 96, paddingBottom: 24 }}>
        <span className="kicker head" style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>
          Compare mode
        </span>
        <h1>Side by side</h1>
        <p style={{ color: 'var(--muted)', maxWidth: 720 }}>
          Pick any two aircraft from the site. Both are shown at true scale, with a soldier for size, and their figures
          are lined up below. Concept figures are design targets from the blueprints.
        </p>
        <div className="compare-picks">
          <Picker value={ids[0]} other={ids[1]} onChange={(id) => pick(0, id)} color={COLORS[0]} label="Aircraft A" />
          <button type="button" className="chip" onClick={swap} aria-label="Swap A and B">
            ⇄ Swap
          </button>
          <Picker value={ids[1]} other={ids[0]} onChange={(id) => pick(1, id)} color={COLORS[1]} label="Aircraft B" />
        </div>
      </section>

      <div className="compare-stage">
        <SceneBoundary>
          <Canvas dpr={q.dpr} shadows={q.shadows} camera={{ position: [30, 14, 40], fov: 40, near: 0.1, far: 20000 }}>
            <Stage ids={ids} sizes={sizes} setSize={setSize} focus={focus} q={q} />
          </Canvas>
        </SceneBoundary>
        <div className="stage-tools">
          <button type="button" className={`chip ${focus === null ? 'active' : ''}`} onClick={() => setFocus(null)}>
            ⤢ Both
          </button>
          {P.map((p, i) => (
            <button key={p.id} type="button" className={`chip ${focus === i ? 'active' : ''}`} onClick={() => setFocus(i)} style={{ borderColor: COLORS[i] }}>
              ⌕ {p.name}
            </button>
          ))}
        </div>
        <div className="stage-hint">
          {ratio >= 1.5 ? `The ${P[1 - smaller].name} is about ${ratio.toFixed(1)}× longer · ` : ''}Drag to rotate · scroll or
          pinch to zoom
        </div>
      </div>

      <section className="section" style={{ paddingTop: 28 }}>
        <div className="compare-grid">
          {P.map((p, i) => (
            <div key={p.id} className="mission" style={{ borderTop: `3px solid ${COLORS[i]}` }}>
              <strong>{p.name}</strong>
              <span className={`badge ${p.type}`} style={{ margin: '6px 0' }}>
                {p.type === 'real' ? 'In service' : 'Concept'}
              </span>
              <span style={{ display: 'block' }}>{p.role}</span>
              <span style={{ display: 'block' }}>Crew / load: {p.crew}</span>
              <span style={{ display: 'block' }}>Height: {p.height} m</span>
              <Link href={`/${p.segment}`} className="chip" style={{ marginTop: 10 }}>
                Open in its segment →
              </Link>
            </div>
          ))}
        </div>

        <div className="compare-bars">
          {METRICS.map((m) => (
            <div key={m.id} className="compare-row">
              <div className="stat-label">
                {m.label}
                {m.log && <span title="Bars use a log scale so very different sizes stay readable"> · log</span>}
              </div>
              {P.map((p, i) => {
                const v = p.values[m.id];
                const o = P[1 - i].values[m.id];
                const note = p.notes?.[m.id];
                return (
                  <div key={p.id} className="compare-bar">
                    <div className="compare-track">
                      <div style={{ width: `${barLength(m, v, o) * 100}%`, background: COLORS[i] }} />
                    </div>
                    <span className="compare-val">
                      {m.id === 'range' && v == null ? 'Unlimited' : formatValue(m, v)}
                      {note && <em> · {note}</em>}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
