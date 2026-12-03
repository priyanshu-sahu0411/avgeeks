'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import { useApp, QUALITY } from '@/lib/store';
import { GARUD, VAYU, LIFT_SCENARIOS, LIFT_LENGTH } from '@/lib/helicopters';
import { HELI_INFO } from '@/lib/liftMission';
import { getSegment } from '@/lib/segments';
import { startRotor, stopRotor, setRotor } from '@/lib/rotor';
import GarudLift from '@/components/models/GarudLift';
import Vayu from '@/components/models/Vayu';
import LiftMissionScene from '@/components/scenes/LiftMissionScene';
import HeliIntroScene from '@/components/scenes/HeliIntroScene';
import SegmentLoader from '@/components/segment/SegmentLoader';
import SceneBoundary from '@/components/ui/SceneBoundary';
import { HotspotProjector, HotspotButtons } from '@/components/segment/HotspotLayer';
import { ExplodeProvider } from '@/components/models/Explode';

const PLATFORMS = { garud: GARUD, vayu: VAYU };
const VIEW = {
  garud: { camera: [30, 11, 36], lift: -3.6, min: 22, max: 110 },
  vayu: { camera: [15, 6, 18], lift: -1.8, min: 9, max: 55 },
};

function InspectStage({ platform, q, ramp, cargo, doors, variant, rpm, activeId, autoRotate, spotEls, explode }) {
  const anchor = useRef();
  const v = VIEW[platform];
  const info = PLATFORMS[platform];
  return (
    <>
      <color attach="background" args={['#070b11']} />
      <fog attach="fog" args={['#070b11', v.max * 0.9, v.max * 2.2]} />
      <hemisphereLight args={['#dbe9ff', '#2a3442', 1.4]} />
      <directionalLight position={[12, 18, 10]} intensity={3.0} castShadow={q.shadows} />
      <directionalLight position={[-14, 6, -12]} intensity={1.3} color="#ffb35c" />
      <directionalLight position={[0, -10, 6]} intensity={0.5} color="#9fc4ff" />
      <group ref={anchor} rotation={[0, Math.PI * 0.72, 0]} position={[0, v.lift, 0]}>
        <ExplodeProvider value={explode ? 1 : 0}>
          {platform === 'garud' ? (
            <GarudLift ramp={ramp ? 1 : 0} cargo={cargo} rpm={rpm} highlight={activeId} />
          ) : (
            <Vayu doors={doors ? 1 : 0} variant={variant} rpm={rpm} highlight={activeId} />
          )}
        </ExplodeProvider>
      </group>
      <HotspotProjector anchor={anchor} spots={info.hotspots} els={spotEls} />
      <ContactShadows position={[0, v.lift + 0.01, 0]} opacity={0.55} scale={platform === 'garud' ? 70 : 34} blur={2.4} far={10} />
      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={v.min}
        maxDistance={v.max}
        maxPolarAngle={Math.PI * 0.6}
        autoRotate={autoRotate}
        autoRotateSpeed={0.55}
      />
    </>
  );
}

const fmt = (t) => `T+${t.toFixed(1).padStart(4, '0')}s`;

export default function HeliViewer() {
  const segment = getSegment('helicopters');
  const quality = useApp((s) => s.quality);
  const sound = useApp((s) => s.sound);
  const q = QUALITY[quality];

  const [platform, setPlatform] = useState('garud');
  const [mode, setMode] = useState('inspect');
  const [ramp, setRamp] = useState(true);
  const [cargo, setCargo] = useState('vehicle');
  const [doors, setDoors] = useState(true);
  const [variant, setVariant] = useState('troops');
  const [rpm, setRpm] = useState(1);
  const [activeId, setActiveId] = useState(null);
  const [activeStat, setActiveStat] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [explode, setExplode] = useState(false);

  const [scenarioId, setScenarioId] = useState(LIFT_SCENARIOS[0].id);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [camMode, setCamMode] = useState('auto');
  const [hud, setHud] = useState({ t: 0, phase: 0, agl: 0, spd: 0 });
  const timeRef = useRef(0);
  const spotEls = useRef({});

  const info = PLATFORMS[platform];
  const scenario = LIFT_SCENARIOS.find((s) => s.id === scenarioId);
  const scenarios = LIFT_SCENARIOS.filter((s) => s.heli === platform);
  const spot = info.hotspots.find((h) => h.id === activeId);
  const phase = scenario.phases[hud.phase];
  const rotorHeli = mode === 'mission' ? scenario.heli : platform;

  useEffect(() => {
    if (!sound) return;
    startRotor({ level: mode === 'mission' ? 1 : Math.max(rpm, 0.05), rate: HELI_INFO[rotorHeli].rate });
    return () => stopRotor();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound, mode, rotorHeli]);

  useEffect(() => {
    if (sound && mode === 'inspect') setRotor(Math.max(rpm, 0.05));
  }, [rpm, sound, mode]);

  const onTick = useCallback((h) => setHud(h), []);
  const onEnd = useCallback(() => setPlaying(false), []);

  function selectPlatform(id) {
    setPlatform(id);
    setActiveId(null);
    setActiveStat(null);
    if (mode === 'mission') {
      setPlaying(false);
      setMode('inspect');
    }
  }

  function selectSpot(id) {
    setActiveId((cur) => (cur === id ? null : id));
    setAutoRotate(false);
    if (id === 'ramp' || id === 'cabin') {
      setRamp(true);
      setDoors(true);
    }
  }

  function startMission(id = scenarioId) {
    const sc = LIFT_SCENARIOS.find((s) => s.id === id);
    setPlatform(sc.heli);
    setScenarioId(id);
    timeRef.current = 0;
    setHud({ t: 0, phase: 0, agl: 0, spd: 0 });
    setActiveId(null);
    setMode('mission');
    setPlaying(true);
  }

  function backToInspect() {
    setPlaying(false);
    setMode('inspect');
  }

  function togglePlay() {
    if (timeRef.current >= LIFT_LENGTH) timeRef.current = 0;
    setPlaying((p) => !p);
  }

  return (
    <main className="seg-layout">
      <SegmentLoader
        slug="helicopters"
        title="Helicopters"
        motto={segment.motto}
        caption="GARUDLIFT-X · M777 UNDERSLUNG OVER THE PASS"
        Scene={HeliIntroScene}
        duration={7}
        onStart={() => startRotor({ level: 1, rate: 13 })}
        onStop={() => stopRotor()}
      />

      <div className="seg-stage">
        <SceneBoundary>
          <div className="stage-layer" style={{ display: mode === 'inspect' ? 'block' : 'none' }}>
            <Canvas
              key={platform}
              dpr={q.dpr}
              shadows={q.shadows}
              frameloop={mode === 'inspect' ? 'always' : 'never'}
              camera={{ position: VIEW[platform].camera, fov: 40, far: 1000 }}
              onPointerMissed={() => setActiveId(null)}
            >
              <InspectStage
                platform={platform}
                q={q}
                ramp={ramp}
                cargo={cargo}
                doors={doors}
                variant={variant}
                rpm={rpm}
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
              <Canvas key={`lift-${scenarioId}`} dpr={q.dpr} camera={{ position: [40, 60, 320], fov: 50, near: 0.5, far: 4000 }}>
                <LiftMissionScene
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
              {platform === 'garud' ? (
                <>
                  <button type="button" className={`chip ${ramp ? 'active' : ''}`} onClick={() => setRamp((v) => !v)}>
                    {ramp ? '▣ Ramp down' : '▢ Ramp up'}
                  </button>
                  <label className="chip" title="Cargo load">
                    📦
                    <select value={cargo ?? ''} onChange={(e) => setCargo(e.target.value || null)} aria-label="Cargo load">
                      <option value="">Empty hold</option>
                      {GARUD.cargo.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <button type="button" className={`chip ${doors ? 'active' : ''}`} onClick={() => setDoors((v) => !v)}>
                    {doors ? '▣ Doors open' : '▢ Doors closed'}
                  </button>
                  <label className="chip" title="Cabin fit">
                    <select value={variant} onChange={(e) => setVariant(e.target.value)} aria-label="Cabin fit">
                      {VAYU.variants.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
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
                  max={LIFT_LENGTH}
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
                    <span key={p.label} style={{ left: `${(p.t / LIFT_LENGTH) * 100}%` }} title={p.label} />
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
            <div className="kicker">{info.short}</div>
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
          03 · Helicopters
        </div>
        <div className="platform-tabs" role="tablist">
          {Object.entries(PLATFORMS).map(([id, p]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={platform === id}
              className={`chip ${platform === id ? 'active' : ''}`}
              onClick={() => selectPlatform(id)}
            >
              {p.short}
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

        <Link href={`/fly?a=${platform}`} className="chip fly-cta">
          🕹 Fly it yourself
        </Link>
        <h3 style={{ marginTop: 18 }}>Run a mission</h3>
        <div className="mission-list">
          {scenarios.map((s) => (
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

        <h3 style={{ marginTop: 18 }}>{platform === 'garud' ? 'Load options (modular)' : 'Variants'}</h3>
        <div className="mission-list">
          {(platform === 'garud' ? GARUD.cargo : VAYU.variants).map((c) => (
            <button
              key={c.id}
              type="button"
              className={`mission mission-btn ${(platform === 'garud' ? cargo : variant) === c.id && mode === 'inspect' ? 'active' : ''}`}
              onClick={() => {
                if (mode !== 'inspect') backToInspect();
                if (platform === 'garud') {
                  setCargo(c.id);
                  setRamp(true);
                } else {
                  setVariant(c.id);
                  setDoors(true);
                }
              }}
            >
              <strong>{c.label}</strong>
              <span>{c.note}</span>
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

        <h3 style={{ marginTop: 18 }}>Key advantages</h3>
        <ul className="adv-list">
          {info.advantages.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
        <p className="model-credit">
          Concept aircraft. The 3D models are built in code from the {info.name} blueprint; figures are design targets,
          not a real aircraft’s performance.
        </p>
      </aside>
    </main>
  );
}
