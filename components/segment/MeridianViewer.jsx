'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import { useApp, QUALITY } from '@/lib/store';
import { MERIDIAN, FLIGHT_SCENARIOS, FLIGHT_LENGTH } from '@/lib/meridian';
import { getSegment } from '@/lib/segments';
import { startJet, stopJet, setJet } from '@/lib/audio';
import Meridian from '@/components/models/Meridian';
import FlightMissionScene from '@/components/scenes/FlightMissionScene';
import MeridianIntroScene from '@/components/scenes/MeridianIntroScene';
import SegmentLoader from '@/components/segment/SegmentLoader';
import SceneBoundary from '@/components/ui/SceneBoundary';
import { HotspotProjector, HotspotButtons } from '@/components/segment/HotspotLayer';
import { ExplodeProvider } from '@/components/models/Explode';

const FLAP_SETTINGS = [
  { id: 0, label: 'Flaps up' },
  { id: 0.4, label: 'Take-off flaps' },
  { id: 1, label: 'Landing flaps' },
];
const INTERIOR = ['cabin', 'cargo', 'crewrest', 'avionics'];

function InspectStage({ q, variant, xray, gear, flaps, ground, n1, activeId, autoRotate, spotEls, explode }) {
  const anchor = useRef();
  const { camera, size } = useThree();
  useEffect(() => {
    // Pull the camera back on tall, narrow screens so the 84 m airframe fits.
    const aspect = size.width / size.height;
    if (aspect < 1.2) camera.position.multiplyScalar(Math.min(2.2, 1.35 / aspect));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <color attach="background" args={['#070b11']} />
      <fog attach="fog" args={['#070b11', 220, 520]} />
      <hemisphereLight args={['#dbe9ff', '#2a3442', 1.3]} />
      <directionalLight position={[40, 60, 30]} intensity={3.0} castShadow={q.shadows} shadow-mapSize={[2048, 2048]}>
        <orthographicCamera attach="shadow-camera" args={[-60, 60, 60, -60, 1, 200]} />
      </directionalLight>
      <directionalLight position={[-50, 20, -40]} intensity={1.2} color="#ffb35c" />
      <directionalLight position={[0, -30, 20]} intensity={0.4} color="#9fc4ff" />
      <group ref={anchor} rotation={[0, Math.PI * 0.78, 0]} position={[0, -7, 0]}>
        <ExplodeProvider value={explode ? 1 : 0}>
        <Meridian
          variant={variant}
          xray={xray}
          gear={gear ? 1 : 0}
          flaps={flaps}
          spoilers={ground ? 1 : 0}
          reverse={ground ? 1 : 0}
          n1={n1}
          door={variant === 'f' && !xray ? 1 : 0}
          highlight={activeId}
          lights
        />
        </ExplodeProvider>
      </group>
      <HotspotProjector anchor={anchor} spots={MERIDIAN.hotspots} els={spotEls} />
      <ContactShadows position={[0, -6.99, 0]} opacity={0.5} scale={150} blur={2.6} far={20} />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={35}
        maxDistance={230}
        maxPolarAngle={Math.PI * 0.62}
        autoRotate={autoRotate}
        autoRotateSpeed={0.45}
      />
    </>
  );
}

const fmt = (t) => `T+${t.toFixed(1).padStart(4, '0')}s`;

export default function MeridianViewer() {
  const segment = getSegment('passenger-aircraft');
  const quality = useApp((s) => s.quality);
  const sound = useApp((s) => s.sound);
  const q = QUALITY[quality];
  const info = MERIDIAN;

  const [variant, setVariant] = useState('pax');
  const [mode, setMode] = useState('inspect');
  const [xray, setXray] = useState(false);
  const [gear, setGear] = useState(true);
  const [flaps, setFlaps] = useState(0.4);
  const [ground, setGround] = useState(false);
  const [n1, setN1] = useState(0.35);
  const [activeId, setActiveId] = useState(null);
  const [activeStat, setActiveStat] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [explode, setExplode] = useState(false);

  const [scenarioId, setScenarioId] = useState(FLIGHT_SCENARIOS[0].id);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [camMode, setCamMode] = useState('auto');
  const [hud, setHud] = useState({ t: 0, phase: 0, stats: [] });
  const timeRef = useRef(0);
  const spotEls = useRef({});

  const scenario = FLIGHT_SCENARIOS.find((s) => s.id === scenarioId);
  const spot = info.hotspots.find((h) => h.id === activeId);
  const phase = scenario.phases[hud.phase];

  useEffect(() => {
    if (!sound) return;
    startJet({ intensity: 1 });
    setJet(mode === 'inspect' ? n1 : 0.3);
    return () => stopJet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound, mode]);

  useEffect(() => {
    if (sound && mode === 'inspect') setJet(n1 + (ground ? 0.3 : 0));
  }, [n1, ground, sound, mode]);

  const onTick = useCallback(
    (h) => {
      setHud(h);
      if (sound) setJet(h.n1 + h.reverse * 0.25);
    },
    [sound],
  );
  const onEnd = useCallback(() => setPlaying(false), []);

  function selectVariant(id) {
    setVariant(id);
    setActiveStat(null);
    if (mode === 'mission') {
      setPlaying(false);
      setMode('inspect');
    }
  }

  function selectSpot(id) {
    setActiveId((cur) => (cur === id ? null : id));
    setAutoRotate(false);
    if (INTERIOR.includes(id)) setXray(true);
    if (id === 'gear') setGear(true);
    if (id === 'wing') setFlaps(1);
  }

  function startMission(id = scenarioId) {
    const sc = FLIGHT_SCENARIOS.find((s) => s.id === id);
    setVariant(sc.variant);
    setScenarioId(id);
    timeRef.current = 0;
    setHud({ t: 0, phase: 0, stats: [] });
    setActiveId(null);
    setMode('mission');
    setPlaying(true);
    if (window.matchMedia?.('(max-width: 900px)').matches)
      document.querySelector('.seg-stage')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function backToInspect() {
    setPlaying(false);
    setMode('inspect');
  }

  function togglePlay() {
    if (timeRef.current >= FLIGHT_LENGTH) timeRef.current = 0;
    setPlaying((p) => !p);
  }

  const variantInfo = info.variants.find((v) => v.id === variant);

  return (
    <main className="seg-layout">
      <SegmentLoader
        slug="passenger-aircraft"
        title="Passenger Aircraft"
        motto={segment.motto}
        caption="MERIDIAN NX-750 · ABOVE THE CLOUDS AT SUNSET"
        Scene={MeridianIntroScene}
        duration={6}
        camera={{ far: 6000 }}
        onStart={() => {
          startJet({ intensity: 0.8 });
          setJet(0.7);
        }}
        onStop={() => stopJet()}
      />

      <div className="seg-stage">
        <SceneBoundary>
          <div className="stage-layer" style={{ display: mode === 'inspect' ? 'block' : 'none' }}>
            <Canvas
              dpr={q.dpr}
              shadows={q.shadows}
              frameloop={mode === 'inspect' ? 'always' : 'never'}
              camera={{ position: [58, 16, 70], fov: 40, far: 2000 }}
              onPointerMissed={() => setActiveId(null)}
            >
              <InspectStage
                q={q}
                variant={variant}
                xray={xray}
                gear={gear}
                flaps={flaps}
                ground={ground}
                n1={n1}
                activeId={activeId}
                autoRotate={autoRotate}
                spotEls={spotEls}
                explode={explode}
              />
            </Canvas>
            {!explode && <HotspotButtons spots={info.hotspots} els={spotEls} activeId={activeId} onSelect={selectSpot} />}
          </div>
          {mode === 'mission' && (
            <div className="stage-layer">
              <Canvas
                key={`flight-${scenarioId}`}
                dpr={q.dpr}
                shadows={q.shadows}
                camera={{ position: [-60, 20, 300], fov: 45, near: 0.5, far: 9000 }}
              >
                <FlightMissionScene
                  scenario={scenario}
                  timeRef={timeRef}
                  playing={playing}
                  rate={rate}
                  camMode={camMode}
                  quality={q}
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
              <button type="button" className={`chip ${xray ? 'active' : ''}`} onClick={() => setXray((v) => !v)}>
                {xray ? '◫ X-ray cabin' : '◼ Exterior'}
              </button>
              <button type="button" className={`chip ${gear ? 'active' : ''}`} onClick={() => setGear((v) => !v)}>
                {gear ? '▼ Gear down' : '▲ Gear up'}
              </button>
              <label className="chip" title="Flaps">
                <select value={flaps} onChange={(e) => setFlaps(Number(e.target.value))} aria-label="Flap setting">
                  {FLAP_SETTINGS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" className={`chip ${ground ? 'active' : ''}`} onClick={() => setGround((v) => !v)}>
                ⇤ Spoilers & reverse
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
              <label className="chip" title="Engine thrust">
                ✈
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={n1}
                  onChange={(e) => setN1(Number(e.target.value))}
                  aria-label="Engine thrust"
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
                {hud.stats.map((s) => (
                  <span key={s.split(' ')[0]}>{s}</span>
                ))}
              </div>
              <div className="hud-phase">
                <strong className="head">{phase.label}</strong>
                <span>{phase.text}</span>
              </div>
              <div className="hud-timeline">
                <input
                  type="range"
                  min="0"
                  max={FLIGHT_LENGTH}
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
                    <span key={p.label} style={{ left: `${(p.t / FLIGHT_LENGTH) * 100}%` }} title={p.label} />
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
            <div className="kicker">{variantInfo.label}</div>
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
          04 · Passenger Aircraft
        </div>
        <div className="platform-tabs" role="tablist" aria-label="Variant">
          {info.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={variant === v.id}
              className={`chip ${variant === v.id ? 'active' : ''}`}
              onClick={() => selectVariant(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>

        <h2>{info.name}</h2>
        <span className="badge concept">Concept</span>
        <p className="tagline head">“{info.tagline}”</p>
        <p style={{ marginTop: 6 }}>
          <strong style={{ color: 'var(--text)' }}>{info.role}</strong> · {info.operator}
        </p>
        <p>{info.summary}</p>
        <p style={{ fontSize: '0.85rem' }}>
          <strong style={{ color: 'var(--text)' }}>{variantInfo.label}:</strong> {variantInfo.note}
        </p>

        <Link href={`/fly?a=${'meridian'}`} className="chip fly-cta">
          🕹 Fly it yourself
        </Link>
        <h3 style={{ marginTop: 18 }}>Run a mission</h3>
        <div className="mission-list">
          {FLIGHT_SCENARIOS.map((s) => (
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

        <h3>Key systems</h3>
        <div className="platform-tabs">
          {info.hotspots.map((h) => (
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

        <h3 style={{ marginTop: 18 }}>Cabin configuration (350 passengers)</h3>
        <table className="cabin-table">
          <thead>
            <tr>
              <th>Class</th>
              <th>Seats</th>
              <th>Layout</th>
            </tr>
          </thead>
          <tbody>
            {info.cabin.map((c) => (
              <tr key={c.cls}>
                <td>
                  <i style={{ background: c.color }} aria-hidden /> {c.cls}
                </td>
                <td>{c.seats}</td>
                <td>{c.layout}</td>
              </tr>
            ))}
            <tr>
              <td>
                <strong>Total</strong>
              </td>
              <td>
                <strong>350</strong>
              </td>
              <td />
            </tr>
          </tbody>
        </table>
        <button
          type="button"
          className="chip"
          style={{ marginTop: 8 }}
          onClick={() => {
            if (mode !== 'inspect') backToInspect();
            setVariant('pax');
            setXray(true);
            setActiveId('cabin');
            setAutoRotate(false);
          }}
        >
          ◫ See the seat map in X-ray
        </button>

        <h3 style={{ marginTop: 18 }}>Variants (NX-750 family)</h3>
        <div className="mission-list">
          {info.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`mission mission-btn ${variant === v.id && mode === 'inspect' ? 'active' : ''}`}
              onClick={() => {
                if (mode !== 'inspect') backToInspect();
                selectVariant(v.id);
              }}
            >
              <strong>{v.label}</strong>
              <span>{v.note}</span>
            </button>
          ))}
        </div>

        <h3 style={{ marginTop: 18 }}>Mission roles</h3>
        <div className="mission-list">
          {info.missions.map((m) => (
            <div key={m.name} className="mission">
              <strong>{m.name}</strong>
              <span>{m.text}</span>
            </div>
          ))}
        </div>

        <h3 style={{ marginTop: 18 }}>Innovations</h3>
        <ul className="adv-list">
          {info.innovations.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>

        <h3 style={{ marginTop: 18 }}>Key advantages</h3>
        <ul className="adv-list">
          {info.advantages.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        <p className="model-credit">
          Concept aircraft. The 3D model is built in code from the {info.name} Revision F blueprint; figures are design
          targets, not a real aircraft’s performance.
        </p>
      </aside>
    </main>
  );
}
