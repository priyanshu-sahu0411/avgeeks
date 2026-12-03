'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import { useApp, QUALITY } from '@/lib/store';
import { FIGHTERS } from '@/lib/fighters';
import { startJet, stopJet, flyBy } from '@/lib/audio';
import { getSegment } from '@/lib/segments';
import SegmentLoader from '@/components/segment/SegmentLoader';
import FighterIntroScene from '@/components/scenes/FighterIntroScene';
import Aircraft, { explodedPosition } from '@/components/models/Aircraft';
import { HotspotProjector, HotspotButtons } from '@/components/segment/HotspotLayer';
import GltfAircraft from '@/components/models/GltfAircraft';
import SceneBoundary from '@/components/ui/SceneBoundary';
import ModelCredit from '@/components/ui/ModelCredit';

// Hotspot position for the current view: the glTF model when assembled,
// or the schematic part as it moves apart.
function spotPos(h, explode, real) {
  return real && h.mpos ? h.mpos : explodedPosition(h.part, h.pos, explode);
}

function Stage({ fighter, explode, afterburner, activeId, quality, autoRotate, spotEls }) {
  const anchor = useRef();
  const smooth = useRef(explode);
  useFrame(() => {
    smooth.current += (explode - smooth.current) * 0.12;
  });
  const active = fighter.hotspots.find((h) => h.id === activeId);
  // Real glTF model when assembled; code-built schematic for the exploded view.
  const real = Boolean(fighter.model) && explode === 0;
  const schematic = (
    <Aircraft
      variant={fighter.variant}
      explode={explode}
      afterburner={afterburner}
      highlight={active?.part ?? null}
    />
  );
  return (
    <>
      <color attach="background" args={['#070b11']} />
      <fog attach="fog" args={['#070b11', 60, 140]} />
      <hemisphereLight args={['#cfe3ff', '#0b0f14', 0.7]} />
      <directionalLight position={[12, 18, 10]} intensity={2.4} castShadow={quality.shadows} />
      <directionalLight position={[-14, 6, -12]} intensity={0.7} color="#ffb35c" />
      <group ref={anchor} rotation={[0, Math.PI * 0.75, 0]}>
        {real ? (
          <Suspense fallback={schematic}>
            <GltfAircraft id={fighter.model} afterburner={afterburner} />
          </Suspense>
        ) : (
          schematic
        )}
      </group>
      <HotspotProjector anchor={anchor} spots={fighter.hotspots} els={spotEls} posOf={(h) => spotPos(h, smooth.current, real)} />
      <ContactShadows position={[0, -3.2, 0]} opacity={0.5} scale={60} blur={2.4} far={10} />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={14}
        maxDistance={70}
        maxPolarAngle={Math.PI * 0.62}
        autoRotate={autoRotate}
        autoRotateSpeed={0.6}
      />
    </>
  );
}

export default function FighterViewer() {
  const quality = useApp((s) => s.quality);
  const sound = useApp((s) => s.sound);
  const [fighterId, setFighterId] = useState(FIGHTERS[0].id);
  const [explode, setExplode] = useState(0);
  const spotEls = useRef({});
  const [afterburner, setAfterburner] = useState(0.4);
  const [activeId, setActiveId] = useState(null);
  const [activeStat, setActiveStat] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);

  const fighter = FIGHTERS.find((f) => f.id === fighterId);
  const spot = fighter.hotspots.find((h) => h.id === activeId);
  const q = QUALITY[quality];

  useEffect(() => {
    if (!sound) return;
    startJet({ intensity: 0.5 + afterburner * 0.6 });
    return () => stopJet();
    // restart only when sound is toggled; intensity follows on next toggle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound]);

  function selectFighter(id) {
    setFighterId(id);
    setActiveId(null);
    setActiveStat(null);
    setExplode(0);
  }

  function selectSpot(id) {
    setActiveId((cur) => (cur === id ? null : id));
    setAutoRotate(false);
  }

  return (
    <main className="seg-layout">
      <SegmentLoader
        slug="fighter-aircraft"
        title="Fighter Aircraft"
        motto={getSegment('fighter-aircraft').motto}
        caption="SU-30MKI & FX-31 VAYU · BREAK AT DAWN"
        Scene={FighterIntroScene}
        duration={7}
        camera={{ far: 6000, fov: 40 }}
        onStart={() => {
          const id = setTimeout(() => flyBy(2.4), 3300);
          return () => clearTimeout(id);
        }}
      />
      <div className="seg-stage">
        <SceneBoundary>
        <Canvas
          dpr={q.dpr}
          shadows={q.shadows}
          camera={{ position: [24, 10, 30], fov: 40 }}
          onPointerMissed={() => setActiveId(null)}
        >
          <Stage
            fighter={fighter}
            explode={explode}
            afterburner={afterburner}
            activeId={activeId}
            quality={q}
            autoRotate={autoRotate}
            spotEls={spotEls}
          />
        </Canvas>
        </SceneBoundary>
        <HotspotButtons spots={fighter.hotspots} els={spotEls} activeId={activeId} onSelect={selectSpot} />

        <div className="stage-tools">
          <button type="button" className={`chip ${explode ? 'active' : ''}`} onClick={() => setExplode(explode ? 0 : 1)}>
            {explode ? '⊟ Assemble' : fighter.model ? '⊞ Exploded schematic' : '⊞ Exploded view'}
          </button>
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
        <div className="stage-hint">Drag to rotate · scroll or pinch to zoom · tap a dot to inspect</div>

        {spot && (
          <div className="info-card" role="dialog" aria-label={spot.label}>
            <button type="button" className="close" onClick={() => setActiveId(null)} aria-label="Close">
              ×
            </button>
            <div className="kicker">{fighter.short}</div>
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
          01 · Fighter Aircraft
        </div>
        <div className="platform-tabs" role="tablist">
          {FIGHTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={f.id === fighterId}
              className={`chip ${f.id === fighterId ? 'active' : ''}`}
              onClick={() => selectFighter(f.id)}
            >
              {f.short}
            </button>
          ))}
        </div>

        <h2>{fighter.name}</h2>
        <span className={`badge ${fighter.type}`}>{fighter.type === 'real' ? 'In service' : 'Concept'}</span>
        <p style={{ marginTop: 10 }}>
          <strong style={{ color: 'var(--text)' }}>{fighter.role}</strong> · {fighter.operator}
        </p>
        <p>{fighter.summary}</p>

        <div className="stats">
          {fighter.stats.map((s) => (
            <button
              key={s.label}
              type="button"
              className={`stat ${activeStat === s.label ? 'active' : ''}`}
              onClick={() => setActiveStat((cur) => (cur === s.label ? null : s.label))}
              aria-expanded={activeStat === s.label}
            >
              <div className="stat-label">{s.label}</div>
              <div className="stat-value">{s.value}</div>
              {activeStat === s.label && <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 4 }}>{s.detail}</div>}
            </button>
          ))}
        </div>

        <Link href={`/fly?a=${fighter.id === 'fx31' ? 'fx31' : 'su30'}`} className="chip fly-cta" style={{ marginBottom: 16 }}>
          🕹 Fly it yourself
        </Link>

        <h3>Key parts</h3>
        <div className="platform-tabs">
          {fighter.hotspots.map((h) => (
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

        {fighter.model && (
          <p style={{ fontSize: '0.85rem' }}>
            The 3D model is a Su-30 airframe repainted in Indian Air Force roundels. Use the exploded schematic to see
            the main parts separated.
          </p>
        )}

        <h3 style={{ marginTop: 18 }}>Mission profiles</h3>
        <div className="mission-list">
          {fighter.missions.map((m) => (
            <div key={m.name} className="mission">
              <strong>{m.name}</strong>
              <span>{m.text}</span>
            </div>
          ))}
        </div>
        {fighter.model && <ModelCredit id={fighter.model} />}
      </aside>
    </main>
  );
}
