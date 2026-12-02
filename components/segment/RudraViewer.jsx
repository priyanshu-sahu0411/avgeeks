'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { useApp, QUALITY } from '@/lib/store';
import { RUDRA, MISSION_LENGTH } from '@/lib/rudra';
import { getSegment } from '@/lib/segments';
import { startRotor, stopRotor, setRotor } from '@/lib/rotor';
import Rudra from '@/components/models/Rudra';
import MissionScene from '@/components/scenes/MissionScene';
import RudraIntroScene from '@/components/scenes/RudraIntroScene';
import SegmentLoader from '@/components/segment/SegmentLoader';
import { ExplodeProvider } from '@/components/models/Explode';
import SceneBoundary from '@/components/ui/SceneBoundary';

// Projects each hotspot's model-space point to the screen and moves its
// button (rendered outside the canvas) to match.
function HotspotProjector({ anchor, spotEls }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!anchor.current) return;
    anchor.current.updateWorldMatrix(true, false);
    RUDRA.hotspots.forEach((h) => {
      const el = spotEls.current[h.id];
      if (!el) return;
      v.set(...h.pos).applyMatrix4(anchor.current.matrixWorld).project(camera);
      const on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
      el.style.visibility = on ? 'visible' : 'hidden';
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`;
    });
  });
  return null;
}

function InspectStage({ q, bay, gear, edges, rpm, activeId, autoRotate, spotEls, explode }) {
  const anchor = useRef();
  return (
    <>
      <color attach="background" args={['#070b11']} />
      <fog attach="fog" args={['#070b11', 50, 120]} />
      <hemisphereLight args={['#dbe9ff', '#2a3442', 1.4]} />
      <directionalLight position={[12, 18, 10]} intensity={3.2} castShadow={q.shadows} />
      <directionalLight position={[-14, 6, -12]} intensity={1.4} color="#ffb35c" />
      <directionalLight position={[0, -10, 6]} intensity={0.6} color="#9fc4ff" />
      <group ref={anchor} rotation={[0, Math.PI * 0.72, 0]} position={[0, 0.3, 0]}>
        <ExplodeProvider value={explode ? 1 : 0}>
          <Rudra bay={bay ? 1 : 0} gear={gear} edges={edges} rpm={rpm} highlight={activeId} />
        </ExplodeProvider>
      </group>
      <HotspotProjector anchor={anchor} spotEls={spotEls} />
      <ContactShadows position={[0, -2.1, 0]} opacity={0.55} scale={40} blur={2.4} far={8} />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={10}
        maxDistance={55}
        maxPolarAngle={Math.PI * 0.64}
        autoRotate={autoRotate}
        autoRotateSpeed={0.6}
      />
    </>
  );
}

const fmt = (t) => `T+${t.toFixed(1).padStart(4, '0')}s`;

export default function RudraViewer() {
  const segment = getSegment('attack-helicopters');
  const quality = useApp((s) => s.quality);
  const sound = useApp((s) => s.sound);
  const q = QUALITY[quality];

  const [mode, setMode] = useState('inspect');
  const [bay, setBay] = useState(false);
  const [gear, setGear] = useState(false);
  const [edges, setEdges] = useState(false);
  const [rpm, setRpm] = useState(1);
  const [activeId, setActiveId] = useState(null);
  const [activeStat, setActiveStat] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [explode, setExplode] = useState(false);

  const [scenarioId, setScenarioId] = useState(RUDRA.scenarios[0].id);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [camMode, setCamMode] = useState('auto');
  const [hud, setHud] = useState({ t: 0, phase: 0, agl: 0, spd: 0 });
  const timeRef = useRef(0);
  const spotEls = useRef({});

  const scenario = RUDRA.scenarios.find((s) => s.id === scenarioId);
  const spot = RUDRA.hotspots.find((h) => h.id === activeId);
  const phase = scenario.phases[hud.phase];

  useEffect(() => {
    if (!sound) return;
    startRotor({ level: mode === 'mission' ? 1 : Math.max(rpm, 0.05) });
    return () => stopRotor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound, mode]);

  useEffect(() => {
    if (sound && mode === 'inspect') setRotor(Math.max(rpm, 0.05));
  }, [rpm, sound, mode]);

  const onTick = useCallback((h) => setHud(h), []);
  const onEnd = useCallback(() => setPlaying(false), []);

  function selectSpot(id) {
    setActiveId((cur) => (cur === id ? null : id));
    setAutoRotate(false);
    if (id === 'bay') setBay(true);
    if (id === 'skin') setEdges(true);
  }

  function startMission(id = scenarioId) {
    const go = () => {
      setScenarioId(id);
      timeRef.current = 0;
      setHud({ t: 0, phase: 0, agl: 0, spd: 0 });
      setMode('mission');
      setPlaying(true);
    };
    setActiveId(null);
    go();
  }

  function backToInspect() {
    setPlaying(false);
    setMode('inspect');
  }

  function togglePlay() {
    if (timeRef.current >= MISSION_LENGTH) timeRef.current = 0;
    setPlaying((p) => !p);
  }

  return (
    <main className="seg-layout">
      <SegmentLoader
        slug="attack-helicopters"
        title="Attack Helicopters"
        motto={segment.motto}
        caption="RUDRASTEALTH-X · UNMASKING OVER THE LAC"
        Scene={RudraIntroScene}
        duration={6}
        onStart={() => startRotor({ level: 1 })}
        onStop={() => stopRotor()}
      />

      <div className="seg-stage">
        <SceneBoundary>
          {/* The inspect canvas stays mounted (paused while hidden) so its HTML
              hotspots are never torn down mid-frame. */}
          <div className="stage-layer" style={{ display: mode === 'inspect' ? 'block' : 'none' }}>
            <Canvas
              dpr={q.dpr}
              shadows={q.shadows}
              frameloop={mode === 'inspect' ? 'always' : 'never'}
              camera={{ position: [15, 6, 18], fov: 40 }}
              onPointerMissed={() => setActiveId(null)}
            >
              <InspectStage
                q={q}
                bay={bay}
                gear={gear}
                edges={edges}
                rpm={rpm}
                activeId={activeId}
                autoRotate={autoRotate}
                spotEls={spotEls}
                explode={explode}
              />
            </Canvas>
            <div className="spot-layer" style={{ display: explode ? 'none' : undefined }}>
              {RUDRA.hotspots.map((h) => (
                <button
                  key={h.id}
                  ref={(el) => (spotEls.current[h.id] = el)}
                  type="button"
                  className={`hotspot ${h.id === activeId ? 'active' : ''}`}
                  onClick={() => selectSpot(h.id)}
                  aria-label={h.label}
                >
                  <span className="hotspot-label">{h.label}</span>
                </button>
              ))}
            </div>
          </div>
          {mode === 'mission' && (
            <div className="stage-layer">
              <Canvas key={`mission-${scenarioId}`} dpr={q.dpr} camera={{ position: [40, 60, 320], fov: 50, near: 0.5, far: 4000 }}>
                <MissionScene
                  scenario={scenario}
                  timeRef={timeRef}
                  playing={playing}
                  rate={rate}
                  camMode={camMode}
                  quality={q}
                  sound={sound}
                  onTick={onTick}
                  onEnd={onEnd}
                />
              </Canvas>
            </div>
          )}
        </SceneBoundary>

        {mode === 'inspect' ? (
          <>
            <div className="stage-tools">
              <button type="button" className={`chip ${bay ? 'active' : ''}`} onClick={() => setBay((v) => !v)}>
                {bay ? '▣ Bays open' : '▢ Bays closed'}
              </button>
              <button type="button" className={`chip ${gear ? 'active' : ''}`} onClick={() => setGear((v) => !v)}>
                {gear ? '⊥ Gear down' : '⊤ Gear up'}
              </button>
              <button type="button" className={`chip ${edges ? 'active' : ''}`} onClick={() => setEdges((v) => !v)}>
                ◇ Stealth facets
              </button>
              <button
                type="button"
                className={`chip ${explode ? 'active' : ''}`}
                onClick={() => {
                  setExplode((v) => !v);
                  setActiveId(null);
                }}
                aria-pressed={explode}
              >
                ⧉ {explode ? 'Exploded' : 'Explode'}
              </button>
              <button type="button" className={`chip ${autoRotate ? 'active' : ''}`} onClick={() => setAutoRotate((v) => !v)}>
                ↻ Auto-rotate
              </button>
              <label className="chip" title="Rotor speed">
                ⟳
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={rpm}
                  onChange={(e) => setRpm(Number(e.target.value))}
                  aria-label="Rotor speed"
                  style={{ width: 90 }}
                />
              </label>
            </div>
            <div className="stage-hint">Drag to rotate · scroll or pinch to zoom · tap a dot to inspect</div>
          </>
        ) : (
          <>
            <div className="stage-tools">
              <button type="button" className="chip" onClick={backToInspect}>
                ← Inspect
              </button>
              <button type="button" className={`chip ${playing ? 'active' : ''}`} onClick={togglePlay}>
                {playing ? '❚❚ Pause' : '▶ Play'}
              </button>
              <button type="button" className="chip" onClick={() => startMission()}>
                ↺ Restart
              </button>
              <label className="chip" title="Playback speed">
                <select value={rate} onChange={(e) => setRate(Number(e.target.value))} aria-label="Playback speed">
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={2}>2×</option>
                </select>
              </label>
              <label className="chip" title="Camera">
                🎥
                <select value={camMode} onChange={(e) => setCamMode(e.target.value)} aria-label="Camera">
                  <option value="auto">Auto</option>
                  <option value="chase">Chase</option>
                  <option value="free">Free</option>
                </select>
              </label>
            </div>
            <div className="mission-hud" aria-live="polite">
              <div className="hud-row hud">
                <span>{fmt(hud.t)}</span>
                <span>AGL {Math.max(0, hud.agl).toFixed(0)} m</span>
                <span>SPD {hud.spd.toFixed(0)} km/h</span>
              </div>
              <div className="hud-phase">
                <strong className="head">{phase.label}</strong>
                <span>{phase.text}</span>
              </div>
              <div className="hud-timeline">
                <input
                  type="range"
                  min="0"
                  max={MISSION_LENGTH}
                  step="0.05"
                  value={hud.t}
                  onChange={(e) => {
                    timeRef.current = Number(e.target.value);
                    setPlaying(false);
                    setHud((h) => ({ ...h, t: timeRef.current }));
                  }}
                  aria-label="Mission timeline"
                />
                <div className="hud-marks" aria-hidden>
                  {scenario.phases.map((p) => (
                    <span key={p.label} style={{ left: `${(p.t / MISSION_LENGTH) * 100}%` }} title={p.label} />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {mode === 'inspect' && spot && (
          <div className="info-card" role="dialog" aria-label={spot.label}>
            <button type="button" className="close" onClick={() => setActiveId(null)} aria-label="Close">
              ×
            </button>
            <div className="kicker">{RUDRA.short}</div>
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
          02 · Attack Helicopters
        </div>

        <h2>{RUDRA.name}</h2>
        <span className="badge concept">Concept</span>
        <p className="tagline head">“{RUDRA.tagline}”</p>
        <p style={{ marginTop: 6 }}>
          <strong style={{ color: 'var(--text)' }}>{RUDRA.role}</strong> · {RUDRA.operator}
        </p>
        <p>{RUDRA.summary}</p>

        <Link href={`/fly?a=${'rudra'}`} className="chip fly-cta">
          🕹 Fly it yourself
        </Link>
        <h3 style={{ marginTop: 18 }}>Run a mission</h3>
        <div className="mission-list">
          {RUDRA.scenarios.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`mission mission-btn ${mode === 'mission' && s.id === scenarioId ? 'active' : ''}`}
              onClick={() => startMission(s.id)}
            >
              <strong>▶ {s.label}</strong>
              <span>{s.summary}</span>
            </button>
          ))}
        </div>

        <div className="stats">
          {RUDRA.stats.map((s) => (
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

        <h3>Key systems</h3>
        <div className="platform-tabs">
          {RUDRA.hotspots.map((h) => (
            <button
              key={h.id}
              type="button"
              className={`chip ${h.id === activeId ? 'active' : ''}`}
              onClick={() => {
                if (mode !== 'inspect') backToInspect();
                selectSpot(h.id);
              }}
            >
              {h.label}
            </button>
          ))}
        </div>

        <h3 style={{ marginTop: 18 }}>Weapons (internal + external)</h3>
        <div className="mission-list">
          {RUDRA.weapons.map((w) => (
            <div key={w.name} className="mission">
              <strong>{w.name}</strong>
              <span>{w.note}</span>
            </div>
          ))}
        </div>

        <h3 style={{ marginTop: 18 }}>Mission profiles</h3>
        <div className="mission-list">
          {RUDRA.missions.map((m) => (
            <div key={m.name} className="mission">
              <strong>{m.name}</strong>
              <span>{m.text}</span>
            </div>
          ))}
        </div>

        <h3 style={{ marginTop: 18 }}>Key advantages</h3>
        <ul className="adv-list">
          {RUDRA.advantages.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        <p className="model-credit">
          Concept aircraft. The 3D model is built in code from the RudraStealth-X blueprint; figures are design targets,
          not a real aircraft’s performance.
        </p>
      </aside>
    </main>
  );
}
