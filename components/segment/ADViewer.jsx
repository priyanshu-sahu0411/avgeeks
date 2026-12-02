'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useApp, QUALITY } from '@/lib/store';
import {
  CURRENT,
  TRISHUL,
  SYSTEMS,
  SITES,
  LAYERS,
  TRISHUL_LAYERS,
  INTERCEPTORS,
  TRISHUL_SITES,
  AD_MISSIONS,
  AD_LENGTH,
  geo,
} from '@/lib/airDefence';
import { BATTERY, MAP_TOP } from '@/lib/adMission';
import { getSegment } from '@/lib/segments';
import { IndiaMap, NetworkSites, TrishulDome, Satellites, TrishulSites, satPosition, DOME_CENTRE, DOME_R } from '@/components/scenes/IndiaMapScene';
import ADMissionScene, { BatteryLayout, BatteryGround } from '@/components/scenes/ADMissionScene';
import ADIntroScene from '@/components/scenes/ADIntroScene';
import { TrishulMissile } from '@/components/models/ADSystems';
import SegmentLoader from '@/components/segment/SegmentLoader';
import SceneBoundary from '@/components/ui/SceneBoundary';
import { HotspotProjector, HotspotButtons } from '@/components/segment/HotspotLayer';
import { startRotor, stopRotor } from '@/lib/rotor';

// ---------- hotspot sets ----------

const MAP_SPOTS = SYSTEMS.map((s) => {
  const site = s.id === 'iaccs' ? { lon: 77.2, lat: 28.6 } : SITES.find((x) => x.sys === s.id);
  const [x, z] = geo(site.lon, site.lat);
  return { id: s.id, label: s.name, pos: [x, MAP_TOP + (s.id === 's400' ? 9 : 6), z], text: s.text, bullets: [`Status: ${s.status}`, ...s.bullets], kicker: `${s.origin} · ${s.operator}` };
});

const BATTERY_SPOTS = [
  { id: 'radar', label: '1 · Surveillance radar', pos: [0, 10, 2], text: 'The high-altitude tracker. This 91N6E-type panoramic radar sweeps 360° and its computer works out whether a contact is a missile, aircraft, cruise missile or drone.', bullets: ['Tracks about 100–300 targets at once', 'Detection range of several hundred km', 'Feeds the command post'] },
  { id: 'command', label: '2 · Command post', pos: [BATTERY.command[0], 6.5, BATTERY.command[2]], text: 'The mobile command centre (55K6E type). Operators talk to friendly forces, watch every threat and prioritise them, but the battery can also fight on its own.', bullets: ['Prioritises and assigns threats', 'Linked into IACCS', 'Can run autonomously'] },
  { id: 'fcr', label: '3 · Fire-control radar', pos: [BATTERY.fcr[0], 10, BATTERY.fcr[2] + 3.6], text: 'Once the threat is identified, the command post orders the 92N6E-type fire-control radar to lock on and guide the missiles.', bullets: ['Engagement and missile guidance', 'Tracks several targets at once', 'Turns to face each threat'] },
  { id: 'launcher', label: '4 · Launcher', pos: [BATTERY.tel[1][0], 13, BATTERY.tel[1][2] + 6], text: 'Data goes to the best-placed launcher, which raises its canisters and fires — usually two missiles per target. Each launcher carries four.', bullets: ['Four canisters per launcher', 'Cold launch, then the motor ignites', 'Reaction from halt to firing about five minutes'] },
];

const [DCX, DCZ] = geo(...DOME_CENTRE);
const sat0 = satPosition(0, 0);
const TRISHUL_SPOTS = TRISHUL.hotspots.map((h) => {
  const pos =
    h.id === 'satellites'
      ? sat0.toArray()
      : h.id === 'nadcc'
        ? [...(() => { const [x, z] = geo(TRISHUL_SITES[0].lon, TRISHUL_SITES[0].lat); return [x, MAP_TOP + 12, z]; })()]
        : h.id === 'dome'
          ? [DCX, MAP_TOP + DOME_R * 0.98, DCZ]
          : (() => { const [x, z] = geo(TRISHUL_SITES[5].lon, TRISHUL_SITES[5].lat); return [x, MAP_TOP + 6, z]; })();
  return { ...h, pos, kicker: 'Meridian Trishul-X' };
});

const MISSILE_X = [-21, -7, 6, 17];
const INTERCEPTOR_SPOTS = INTERCEPTORS.map((m, i) => ({
  id: m.id,
  label: m.name,
  pos: [MISSILE_X[i], m.h + 1.2, 0],
  text: `${m.role}. Range ${m.range}, speed ${m.speed}, altitude ${m.alt}.`,
  bullets: [`Role: ${m.use}`, `Range: ${m.range}`, `Altitude: ${m.alt}`],
  kicker: 'Trishul interceptor family',
}));

// ---------- inspect stages ----------

function FitCamera({ near = 1 }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / size.height;
    if (aspect < 1.2) camera.position.multiplyScalar(Math.min(2, 1.3 / aspect) * near);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function MapStage({ tab, layersOn, trishulOn, links, activeId, autoRotate, spots, spotEls }) {
  const anchor = useRef();
  const zero = useRef(0);
  return (
    <>
      <color attach="background" args={['#020910']} />
      <fog attach="fog" args={['#020910', 450, 1100]} />
      <hemisphereLight args={['#9fd4ff', '#06121c', 0.9]} />
      <directionalLight position={[120, 300, 160]} intensity={1.4} />
      <group ref={anchor}>
        <IndiaMap />
        {tab === 'current' ? (
          <NetworkSites layersOn={layersOn} links={links} highlight={activeId} />
        ) : (
          <>
            <TrishulDome layersOn={trishulOn} />
            <TrishulSites highlight={activeId} />
            <Satellites timeRef={zero} glow={activeId === 'satellites'} />
          </>
        )}
      </group>
      <HotspotProjector anchor={anchor} spots={spots} els={spotEls} />
      <FitCamera />
      <OrbitControls
        makeDefault
        target={tab === 'current' ? [-30, 0, -40] : [0, 30, 0]}
        enablePan={false}
        minDistance={60}
        maxDistance={tab === 'current' ? 620 : 820}
        maxPolarAngle={Math.PI * 0.47}
        autoRotate={autoRotate}
        autoRotateSpeed={0.3}
      />
    </>
  );
}

function BatteryStage({ q, activeId, autoRotate, spotEls }) {
  const anchor = useRef();
  return (
    <>
      <color attach="background" args={['#9fb4c4']} />
      <fog attach="fog" args={['#9fb4c4', 260, 900]} />
      <hemisphereLight args={['#e8f0ff', '#5a5a40', 1.2]} />
      <directionalLight position={[-80, 120, 60]} intensity={2.4} castShadow={q.shadows} shadow-mapSize={[2048, 2048]}>
        <orthographicCamera attach="shadow-camera" args={[-90, 90, 90, -90, 1, 400]} />
      </directionalLight>
      <group ref={anchor}>
        <BatteryGround size={3000} />
        <BatteryLayout highlight={activeId} />
      </group>
      <HotspotProjector anchor={anchor} spots={BATTERY_SPOTS} els={spotEls} />
      <FitCamera />
      <OrbitControls makeDefault target={[0, 4, -14]} enablePan={false} minDistance={30} maxDistance={260} maxPolarAngle={Math.PI * 0.46} autoRotate={autoRotate} autoRotateSpeed={0.4} />
    </>
  );
}

function InterceptorStage({ q, activeId, autoRotate, spotEls }) {
  const anchor = useRef();
  return (
    <>
      <color attach="background" args={['#070b11']} />
      <fog attach="fog" args={['#070b11', 60, 160]} />
      <hemisphereLight args={['#dbe9ff', '#2a3442', 1.2]} />
      <directionalLight position={[20, 30, 20]} intensity={3} castShadow={q.shadows} />
      <directionalLight position={[-20, 10, -10]} intensity={1.2} color="#ffb35c" />
      <group ref={anchor} position={[0, -6, 0]}>
        {INTERCEPTORS.map((m, i) => (
          <group key={m.id} position={[MISSILE_X[i], 0, 0]}>
            <mesh position={[0, 0.15, 0]} receiveShadow>
              <cylinderGeometry args={[2.4, 2.6, 0.3, 32]} />
              <meshStandardMaterial color="#1a2330" metalness={0.6} roughness={0.4} emissive={activeId === m.id ? '#12304a' : '#000'} />
            </mesh>
            <group position={[0, 0.3, 0]}>
              <TrishulMissile spec={m} glow={activeId === m.id} />
            </group>
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[200, 200]} />
          <meshStandardMaterial color="#0b1118" roughness={0.9} />
        </mesh>
      </group>
      <HotspotProjector anchor={anchor} spots={INTERCEPTOR_SPOTS} els={spotEls} />
      <FitCamera />
      <OrbitControls makeDefault target={[-2, 0, 0]} enablePan={false} minDistance={18} maxDistance={90} maxPolarAngle={Math.PI * 0.55} autoRotate={autoRotate} autoRotateSpeed={0.5} />
    </>
  );
}

const fmt = (t) => `T+${t.toFixed(1).padStart(4, '0')}s`;
const VIEWS = {
  current: [
    { id: 'map', label: 'Map of India' },
    { id: 'battery', label: 'S-400 battery' },
  ],
  trishul: [
    { id: 'dome', label: 'Defence dome' },
    { id: 'interceptors', label: 'Interceptors' },
  ],
};
const CAMERA = {
  map: { position: [-50, 230, 280], fov: 42, far: 4000 },
  dome: { position: [40, 330, 520], fov: 42, far: 4000 },
  battery: { position: [62, 30, 58], fov: 40, far: 6000 },
  interceptors: { position: [12, 9, 54], fov: 40, far: 500 },
};

export default function ADViewer() {
  const segment = getSegment('air-defence-systems');
  const quality = useApp((s) => s.quality);
  const sound = useApp((s) => s.sound);
  const q = QUALITY[quality];

  const [tab, setTab] = useState('current');
  const [view, setView] = useState('map');
  const [mode, setMode] = useState('inspect');
  const [layersOn, setLayersOn] = useState({ long: true, medium: true, short: true, cuas: true });
  const [trishulOn, setTrishulOn] = useState({ exo: true, high: true, upper: true, mid: true, low: true });
  const [links, setLinks] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [activeStat, setActiveStat] = useState(null);
  const [autoRotate, setAutoRotate] = useState(true);

  const [missionId, setMissionId] = useState(AD_MISSIONS[0].id);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [camMode, setCamMode] = useState('auto');
  const [hud, setHud] = useState({ t: 0, phase: 0, stats: [] });
  const timeRef = useRef(0);
  const spotEls = useRef({});

  const info = tab === 'current' ? CURRENT : TRISHUL;
  const mission = AD_MISSIONS.find((m) => m.id === missionId);
  const missions = AD_MISSIONS.filter((m) => m.tab === tab);
  const phase = mission.phases[hud.phase];
  const spots = useMemo(() => {
    if (view === 'map') return MAP_SPOTS.filter((s) => s.id === 'iaccs' ? links : layersOn[SYSTEMS.find((x) => x.id === s.id).layer]);
    if (view === 'battery') return BATTERY_SPOTS;
    if (view === 'dome') return TRISHUL_SPOTS;
    return INTERCEPTOR_SPOTS;
  }, [view, layersOn, links]);
  const spot = spots.find((h) => h.id === activeId);

  // The battery's generator hum stands in for the radar and vehicles.
  useEffect(() => {
    if (!sound || mode !== 'mission' || mission.kind !== 'battery') return;
    startRotor({ level: 0.25, rate: 40 });
    return () => stopRotor();
  }, [sound, mode, mission.kind]);

  const onTick = useCallback((h) => setHud(h), []);
  const onEnd = useCallback(() => setPlaying(false), []);

  function selectTab(id) {
    setTab(id);
    setView(VIEWS[id][0].id);
    setActiveId(null);
    setActiveStat(null);
    setAutoRotate(true);
    if (mode === 'mission') {
      setPlaying(false);
      setMode('inspect');
    }
  }

  function selectView(id) {
    setView(id);
    setActiveId(null);
  }

  function selectSpot(id) {
    setActiveId((cur) => (cur === id ? null : id));
    setAutoRotate(false);
  }

  function startMission(id = missionId) {
    const m = AD_MISSIONS.find((x) => x.id === id);
    setTab(m.tab);
    setMissionId(id);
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
    if (timeRef.current >= AD_LENGTH) timeRef.current = 0;
    setPlaying((p) => !p);
  }

  const toggleLayer = (id) => setLayersOn((s) => ({ ...s, [id]: !s[id] }));
  const toggleTrishul = (id) => setTrishulOn((s) => ({ ...s, [id]: !s[id] }));

  return (
    <main className="seg-layout">
      <SegmentLoader
        slug="air-defence-systems"
        title="Air Defence Systems"
        motto={segment.motto}
        caption="S-400 “SUDARSHAN CHAKRA” · LAUNCH AT DUSK"
        Scene={ADIntroScene}
        duration={6}
        camera={{ far: 8000 }}
        onStart={() => setTimeout(() => launchIntro(), 1300)}
      />

      <div className="seg-stage">
        <SceneBoundary>
          <div className="stage-layer" style={{ display: mode === 'inspect' ? 'block' : 'none' }}>
            <Canvas
              key={view}
              dpr={q.dpr}
              shadows={q.shadows}
              frameloop={mode === 'inspect' ? 'always' : 'never'}
              camera={CAMERA[view]}
              onPointerMissed={() => setActiveId(null)}
            >
              {(view === 'map' || view === 'dome') && (
                <MapStage tab={tab} layersOn={layersOn} trishulOn={trishulOn} links={links} activeId={activeId} autoRotate={autoRotate} spots={spots} spotEls={spotEls} />
              )}
              {view === 'battery' && <BatteryStage q={q} activeId={activeId} autoRotate={autoRotate} spotEls={spotEls} />}
              {view === 'interceptors' && <InterceptorStage q={q} activeId={activeId} autoRotate={autoRotate} spotEls={spotEls} />}
            </Canvas>
            <HotspotButtons spots={spots} els={spotEls} activeId={activeId} onSelect={selectSpot} />
          </div>
          {mode === 'mission' && (
            <div className="stage-layer">
              <Canvas key={`ad-${missionId}`} dpr={q.dpr} shadows={q.shadows} camera={{ position: [0, 300, 400], fov: 45, near: 0.5, far: 12000 }}>
                <ADMissionScene
                  mission={mission}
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
              {VIEWS[tab].map((v) => (
                <button key={v.id} type="button" className={`chip ${view === v.id ? 'active' : ''}`} onClick={() => selectView(v.id)}>
                  {v.label}
                </button>
              ))}
              {view === 'map' &&
                LAYERS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className={`chip ${layersOn[l.id] ? 'active' : ''}`}
                    onClick={() => toggleLayer(l.id)}
                    style={{ borderColor: layersOn[l.id] ? l.color : undefined }}
                    aria-pressed={layersOn[l.id]}
                  >
                    <i className="dot" style={{ background: l.color }} aria-hidden /> {l.label}
                  </button>
                ))}
              {view === 'map' && (
                <button type="button" className={`chip ${links ? 'active' : ''}`} onClick={() => setLinks((v) => !v)} aria-pressed={links}>
                  ⌁ IACCS links
                </button>
              )}
              {view === 'dome' &&
                TRISHUL_LAYERS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className={`chip ${trishulOn[l.id] ? 'active' : ''}`}
                    onClick={() => toggleTrishul(l.id)}
                    style={{ borderColor: trishulOn[l.id] ? l.color : undefined }}
                    aria-pressed={trishulOn[l.id]}
                  >
                    <i className="dot" style={{ background: l.color }} aria-hidden /> {l.label}
                  </button>
                ))}
              <button type="button" className={`chip ${autoRotate ? 'active' : ''}`} onClick={() => setAutoRotate((v) => !v)}>
                ↻ Auto-rotate
              </button>
            </div>
            <div className="stage-hint">
              {view === 'map' ? 'Positions are illustrative sectors, not real sites · ' : ''}Drag to rotate · scroll or pinch to zoom · tap a dot to inspect
            </div>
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
                  {mission.kind === 'map' ? <option value="top">Top-down</option> : <option value="chase">Missile cam</option>}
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
                  max={AD_LENGTH}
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
                  {mission.phases.map((p) => (
                    <span key={p.label} style={{ left: `${(p.t / AD_LENGTH) * 100}%` }} title={p.label} />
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
            <div className="kicker">{spot.kicker || 'S-400 battery'}</div>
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
          06 · Air Defence Systems
        </div>
        <div className="platform-tabs" role="tablist">
          {[CURRENT, TRISHUL].map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={tab === p.id}
              className={`chip ${tab === p.id ? 'active' : ''}`}
              onClick={() => selectTab(p.id)}
            >
              {p.short}
            </button>
          ))}
        </div>

        <h2>{info.name}</h2>
        <span className={`badge ${tab === 'current' ? 'real' : 'concept'}`}>{info.badge}</span>
        {tab === 'current' ? (
          <p className="tagline head">As of {CURRENT.asOf}</p>
        ) : (
          <p className="tagline head">“{TRISHUL.tagline}”</p>
        )}
        <p>{info.summary}</p>

        <h3 style={{ marginTop: 18 }}>Run a mission</h3>
        <div className="mission-list">
          {missions.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`mission mission-btn ${mode === 'mission' && m.id === missionId ? 'active' : ''}`}
              onClick={() => startMission(m.id)}
            >
              <strong>▶ {m.label}</strong>
              <span>{m.summary}</span>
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
              {activeStat === s.label && <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 4 }}>{s.detail}</div>}
            </button>
          ))}
        </div>

        {tab === 'current' ? (
          <>
            <h3>Defence layers</h3>
            <div className="mission-list">
              {[...LAYERS].map((l) => (
                <div key={l.id} className="mission" style={{ borderLeft: `3px solid ${l.color}` }}>
                  <strong>
                    Layer {l.n} · {l.label}
                  </strong>
                  <span>{l.note}</span>
                </div>
              ))}
            </div>

            <h3 style={{ marginTop: 18 }}>Systems</h3>
            <div className="platform-tabs">
              {SYSTEMS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`chip ${s.id === activeId ? 'active' : ''}`}
                  onClick={() => {
                    if (mode !== 'inspect') backToInspect();
                    setView('map');
                    if (s.layer) setLayersOn((o) => ({ ...o, [s.layer]: true }));
                    if (s.id === 'iaccs') setLinks(true);
                    selectSpot(s.id);
                  }}
                >
                  {s.name}
                </button>
              ))}
            </div>

            <h3 style={{ marginTop: 18 }}>Then and now</h3>
            <p style={{ fontSize: '0.85rem' }}>What your source infographic showed, against public reporting to {CURRENT.asOf}.</p>
            <table className="cabin-table">
              <thead>
                <tr>
                  <th>System</th>
                  <th>Infographic</th>
                  <th>Now</th>
                </tr>
              </thead>
              <tbody>
                {CURRENT.thenNow.map((r) => (
                  <tr key={r.item}>
                    <td>{r.item}</td>
                    <td style={{ color: 'var(--muted)' }}>{r.then}</td>
                    <td>{r.now}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="model-credit">
              Based on public reporting up to {CURRENT.asOf}. Map positions show sectors only and are not real deployment
              sites. Vehicles are simplified models built in code.
              <br />
              Sources:{' '}
              <a href="https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/may/doc2025518557001.pdf" target="_blank" rel="noopener noreferrer">
                PIB (May 2025)
              </a>
              {' · '}
              <a href="https://www.outlookindia.com/national/operation-sindoor-how-s-400-destroyed-pakistani-aircraft-from-314-km" target="_blank" rel="noopener noreferrer">
                Outlook (314 km kill)
              </a>
              {' · '}
              <a href="https://idrw.org/final-s-400-squadron-india-november-delivery/" target="_blank" rel="noopener noreferrer">
                IDRW (S-400 deliveries)
              </a>
              {' · '}
              <a href="https://www.newsbytesapp.com/news/india/india-to-receive-5th-and-last-s-400-by-early-2027/tldr" target="_blank" rel="noopener noreferrer">
                NewsBytes (5th S-400 by early 2027)
              </a>
              {' · '}
              <a href="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2280728" target="_blank" rel="noopener noreferrer">
                PIB (DAC, July 2026)
              </a>
              {' · '}
              <a href="https://idsa.in/publisher/issuebrief/mission-sudarshan-chakra-and-the-india-israel-special-strategic-partnership" target="_blank" rel="noopener noreferrer">
                MP-IDSA (Sudarshan Chakra)
              </a>
            </p>
          </>
        ) : (
          <>
            <h3>Layered defence architecture</h3>
            <div className="mission-list">
              {TRISHUL_LAYERS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className="mission mission-btn"
                  style={{ borderLeft: `3px solid ${l.color}`, opacity: trishulOn[l.id] ? 1 : 0.5 }}
                  onClick={() => {
                    if (mode !== 'inspect') backToInspect();
                    setView('dome');
                    toggleTrishul(l.id);
                  }}
                >
                  <strong>
                    {l.label} ({l.band})
                  </strong>
                  <span>
                    {l.text} Interceptor: {l.fit}.
                  </span>
                </button>
              ))}
            </div>

            <h3 style={{ marginTop: 18 }}>Interceptor family — Trishul series</h3>
            <table className="cabin-table">
              <thead>
                <tr>
                  <th>Missile</th>
                  <th>Range</th>
                  <th>Speed</th>
                  <th>Altitude</th>
                </tr>
              </thead>
              <tbody>
                {INTERCEPTORS.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <i style={{ background: m.band }} aria-hidden /> {m.name}
                    </td>
                    <td>{m.range}</td>
                    <td>{m.speed}</td>
                    <td>{m.alt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button
              type="button"
              className="chip"
              style={{ marginTop: 8 }}
              onClick={() => {
                if (mode !== 'inspect') backToInspect();
                setView('interceptors');
                setActiveId(null);
              }}
            >
              ◎ See the interceptors in 3D
            </button>

            <h3 style={{ marginTop: 18 }}>Integrated system architecture</h3>
            <div className="mission-list">
              {TRISHUL.architecture.map((a) => (
                <div key={a.name} className="mission">
                  <strong>{a.name}</strong>
                  <span>{a.text}</span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: '0.85rem', marginTop: 10 }}>
              <strong style={{ color: 'var(--text)' }}>Targets:</strong> {TRISHUL.targets}.
            </p>

            <h3 style={{ marginTop: 18 }}>Coverage & deployment</h3>
            <ul className="adv-list">
              {TRISHUL.coverage.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <h3 style={{ marginTop: 18 }}>Key advantages</h3>
            <ul className="adv-list">
              {TRISHUL.advantages.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <p className="model-credit">
              Concept system. Figures are design targets from the Meridian Trishul-X blueprint, not a real system’s
              performance. India’s real national shield programme is Mission Sudarshan Chakra (target 2035).
            </p>
          </>
        )}
        <p className="model-credit">
          Map outline: official boundary of India from{' '}
          <a href="https://www.npmjs.com/package/india-map-react" target="_blank" rel="noopener noreferrer">
            india-map-react
          </a>{' '}
          (MIT), simplified. Not for survey or legal use.
        </p>
      </aside>
    </main>
  );
}

function launchIntro() {
  // Two cold launches in the loader, timed with the animation.
  import('@/lib/rotor').then(({ launchSound }) => {
    if (!useApp.getState().sound) return;
    launchSound();
    setTimeout(() => launchSound(), 1150);
  });
}
