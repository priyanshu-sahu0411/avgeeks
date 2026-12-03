'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import { useApp, QUALITY } from '@/lib/store';
import { AURORA, SU57 } from '@/lib/aurora';
import { startJet, stopJet, flyBy } from '@/lib/audio';
import { getSegment } from '@/lib/segments';
import SegmentLoader from '@/components/segment/SegmentLoader';
import AuroraIntroScene from '@/components/scenes/AuroraIntroScene';
import Aurora from '@/components/models/Aurora';
import GltfAircraft from '@/components/models/GltfAircraft';
import SkyEnv from '@/components/scenes/SkyEnv';
import SceneBoundary from '@/components/ui/SceneBoundary';
import ModelCredit from '@/components/ui/ModelCredit';
import { HotspotProjector, HotspotButtons } from '@/components/segment/HotspotLayer';

function AuroraStage({ q, mode, baysOpen, afterburner, autoRotate, spotEls }) {
  const anchor = useRef();
  return (
    <>
      <SkyEnv count={q.clouds} sunElevation={0.22} fogNear={700} fogFar={2600} cloudY={-160} cloudScale={4} spread={1600} env precipBox={220} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[300, 500, 400]} intensity={1.8} />
      <group ref={anchor} rotation={[0, Math.PI * 0.8, 0]}>
        <Aurora mode={mode} baysOpen={baysOpen} afterburner={afterburner} fighterCount={q.clouds <= 4 ? 16 : 32} />
      </group>
      <HotspotProjector anchor={anchor} spots={AURORA.hotspots} els={spotEls} />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={90}
        maxDistance={900}
        autoRotate={autoRotate}
        autoRotateSpeed={0.35}
      />
    </>
  );
}

function Su57Stage({ afterburner, autoRotate }) {
  return (
    <>
      <color attach="background" args={['#070b11']} />
      <fog attach="fog" args={['#070b11', 60, 140]} />
      <hemisphereLight args={['#cfe3ff', '#0b0f14', 0.9]} />
      <directionalLight position={[12, 18, 10]} intensity={2.4} />
      <directionalLight position={[-14, 6, -12]} intensity={0.7} color="#ffb35c" />
      <group rotation={[0, Math.PI * 0.75, 0]}>
        <Suspense fallback={null}>
          <GltfAircraft id="su57" afterburner={afterburner} />
        </Suspense>
      </group>
      <ContactShadows position={[0, -2.6, 0]} opacity={0.5} scale={60} blur={2.4} far={10} />
      <OrbitControls makeDefault enablePan={false} minDistance={12} maxDistance={60} autoRotate={autoRotate} autoRotateSpeed={0.6} />
    </>
  );
}

export default function AuroraViewer() {
  const quality = useApp((s) => s.quality);
  const sound = useApp((s) => s.sound);
  const q = QUALITY[quality];
  const [view, setView] = useState('aurora');
  const [mode, setMode] = useState('cruise');
  const [baysOpen, setBaysOpen] = useState(true);
  const [afterburner, setAfterburner] = useState(0.3);
  const [activeId, setActiveId] = useState(null);
  const [activeStat, setActiveStat] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const spotEls = useRef({});

  const spot = view === 'aurora' ? AURORA.hotspots.find((h) => h.id === activeId) : null;
  const info = view === 'aurora' ? AURORA : SU57;

  useEffect(() => {
    if (!sound) return;
    startJet({ intensity: 0.7 });
    return () => stopJet();
  }, [sound]);

  function selectSpot(id) {
    setActiveId((cur) => (cur === id ? null : id));
    setAutoRotate(false);
  }

  function switchView(v) {
    setView(v);
    setActiveId(null);
    setActiveStat(null);
  }

  return (
    <main className="seg-layout">
      <SegmentLoader
        slug="strategic-heavy-lift"
        title="Strategic Heavy Lift"
        motto={getSegment('strategic-heavy-lift').motto}
        caption="AURORA X-900 · LAUNCHING THE AIR WING"
        Scene={AuroraIntroScene}
        duration={7}
        camera={{ far: 8000, near: 1 }}
        onStart={() => {
          const id = setTimeout(() => flyBy(3), 2000);
          return () => clearTimeout(id);
        }}
      />
      <div className="seg-stage">
        <SceneBoundary>
          <Canvas
            key={view}
            dpr={q.dpr}
            camera={view === 'aurora' ? { position: [330, 170, 360], fov: 42, near: 1, far: 6000 } : { position: [24, 10, 30], fov: 40 }}
            onPointerMissed={() => setActiveId(null)}
          >
            {view === 'aurora' ? (
              <AuroraStage
                q={q}
                mode={mode}
                baysOpen={baysOpen}
                afterburner={afterburner}
                autoRotate={autoRotate}
                spotEls={spotEls}
              />
            ) : (
              <Su57Stage afterburner={afterburner} autoRotate={autoRotate} />
            )}
          </Canvas>
        </SceneBoundary>
        {view === 'aurora' && <HotspotButtons spots={AURORA.hotspots} els={spotEls} activeId={activeId} onSelect={selectSpot} />}

        <div className="stage-tools">
          {view === 'aurora' &&
            AURORA.wingModes.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`chip ${mode === m.id ? 'active' : ''}`}
                onClick={() => setMode(m.id)}
                title={m.text}
              >
                {m.label}
              </button>
            ))}
          {view === 'aurora' && (
            <button type="button" className={`chip ${baysOpen ? 'active' : ''}`} onClick={() => setBaysOpen((v) => !v)}>
              {baysOpen ? '▣ Bays open' : '▢ Bays closed'}
            </button>
          )}
          <button type="button" className={`chip ${autoRotate ? 'active' : ''}`} onClick={() => setAutoRotate((v) => !v)}>
            ↻ Auto-rotate
          </button>
          <label className="chip" title="Afterburner">
            🔥
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={afterburner}
              onChange={(e) => setAfterburner(Number(e.target.value))}
              aria-label="Afterburner"
              style={{ width: 90 }}
            />
          </label>
        </div>
        <div className="stage-hint">
          {view === 'aurora'
            ? AURORA.wingModes.find((m) => m.id === mode).text
            : 'Drag to rotate · scroll or pinch to zoom'}
        </div>

        {spot && (
          <div className="info-card" role="dialog" aria-label={spot.label}>
            <button type="button" className="close" onClick={() => setActiveId(null)} aria-label="Close">
              ×
            </button>
            <div className="kicker">{AURORA.short}</div>
            <h3>{spot.label}</h3>
            <p>{spot.text}</p>
            <ul>
              {spot.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <aside className="seg-side">
        <Link href="/#segments" className="chip" style={{ marginBottom: 16 }}>
          ← Segments
        </Link>
        <div className="kicker head" style={{ color: 'var(--accent)', fontSize: '0.75rem', margin: '14px 0 6px' }}>
          05 · Strategic Heavy Lift
        </div>
        <div className="platform-tabs" role="tablist">
          {[
            ['aurora', 'Aurora X-900'],
            ['su57', 'Su-57 air wing'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={view === id}
              className={`chip ${view === id ? 'active' : ''}`}
              onClick={() => switchView(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <h2>{info.name}</h2>
        <span className={`badge ${view === 'aurora' ? 'concept' : 'real'}`}>
          {view === 'aurora' ? 'Concept' : 'In service'}
        </span>
        <p style={{ marginTop: 10 }}>
          <strong style={{ color: 'var(--text)' }}>{info.role}</strong>
        </p>
        <p>{info.summary}</p>

        <div className="stats">
          {info.stats.map((s) => (
            <button
              key={s.label}
              type="button"
              className={`stat ${activeStat === s.label ? 'active' : ''}`}
              onClick={() => setActiveStat((cur) => (cur === s.label ? null : s.label))}
              aria-expanded={activeStat === s.label}
            >
              <div className="stat-label">{s.label}</div>
              <div className="stat-value">{s.value}</div>
              {activeStat === s.label && (
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 4 }}>{s.detail}</div>
              )}
            </button>
          ))}
        </div>

        {view === 'aurora' ? (
          <>
            <h3>Key systems</h3>
            <div className="platform-tabs">
              {AURORA.hotspots.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  className={`chip ${h.id === activeId ? 'active' : ''}`}
                  onClick={() => selectSpot(h.id)}
                >
                  {h.label}
                </button>
              ))}
            </div>
            <p style={{ fontSize: '0.85rem' }}>{AURORA.airWingNote}</p>
          </>
        ) : (
          <p style={{ fontSize: '0.85rem' }}>{AURORA.airWingNote}</p>
        )}
        <ModelCredit id="su57" />
      </aside>
    </main>
  );
}
