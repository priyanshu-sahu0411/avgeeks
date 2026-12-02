'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas } from '@react-three/fiber';
import { useApp, QUALITY } from '@/lib/store';
import { FLYERS, FLYER_BY_ID } from '@/lib/fly';
import FlyScene from '@/components/scenes/FlyScene';
import SceneBoundary from '@/components/ui/SceneBoundary';
import { startJet, stopJet, setJet } from '@/lib/audio';
import { startRotor, stopRotor, setRotor } from '@/lib/rotor';

const CAMS = ['chase', 'cockpit', 'orbit'];
const CAM_LABEL = { chase: 'Chase', cockpit: 'Cockpit', orbit: 'Orbit' };

// ---------------- input ----------------

function createInput() {
  const keys = new Set();
  const axes = { pitch: 0, roll: 0, yaw: 0 };
  const state = {
    keys,
    touch: { x: 0, y: 0, yaw: 0, fire: false, gun: false },
    throttleSet: null,
    once: { gear: false, flaps: false, reset: false },
  };
  state.read = () => {
    const k = (...c) => (c.some((x) => keys.has(x)) ? 1 : 0);
    // Keyboard axes ease in and out so taps are gentle.
    const target = {
      pitch: k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'),
      roll: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'),
      yaw: k('KeyE') - k('KeyQ'),
    };
    Object.keys(axes).forEach((a) => {
      axes[a] += (target[a] - axes[a]) * 0.12;
    });
    let pitch = axes.pitch + state.touch.y;
    let roll = axes.roll + state.touch.x;
    let yaw = axes.yaw + state.touch.yaw;
    let throttle = k('ShiftLeft', 'ShiftRight', 'Equal', 'NumpadAdd') - k('ControlLeft', 'ControlRight', 'Minus', 'NumpadSubtract');
    let fire = keys.has('Space') || state.touch.fire;
    let gun = keys.has('KeyX') || state.touch.gun;
    // Gamepad: left stick = pitch/roll, right stick X = yaw, triggers = throttle.
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && [...pads].find((p) => p);
    if (gp) {
      const dz = (v) => (Math.abs(v) < 0.12 ? 0 : v);
      roll += dz(gp.axes[0] || 0);
      pitch += dz(gp.axes[1] || 0);
      yaw += dz(gp.axes[2] || 0);
      throttle += (gp.buttons[7]?.value || 0) - (gp.buttons[6]?.value || 0);
      fire = fire || !!gp.buttons[0]?.pressed;
      gun = gun || !!gp.buttons[2]?.pressed;
      if (gp.buttons[3]?.pressed && !state._gpGear) state.once.gear = true;
      state._gpGear = gp.buttons[3]?.pressed;
    }
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const out = {
      pitch: clamp(pitch),
      roll: clamp(roll),
      yaw: clamp(yaw),
      throttle: clamp(throttle),
      throttleSet: state.throttleSet,
      fire,
      gun,
      brake: keys.has('KeyB'),
      gearToggle: state.once.gear,
      flapsToggle: state.once.flaps,
      reset: state.once.reset,
    };
    state.throttleSet = null;
    state.once = { gear: false, flaps: false, reset: false };
    return out;
  };
  return state;
}

// ---------------- touch controls ----------------

function Stick({ input }) {
  const base = useRef();
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef(null);
  const move = (e) => {
    const r = base.current.getBoundingClientRect();
    const R = r.width / 2;
    let x = (e.clientX - r.left - R) / R;
    let y = (e.clientY - r.top - R) / R;
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    setKnob({ x, y });
    input.current.touch.x = x;
    // Stick back (down on screen) pulls the nose up.
    input.current.touch.y = y;
  };
  const end = () => {
    id.current = null;
    setKnob({ x: 0, y: 0 });
    input.current.touch.x = 0;
    input.current.touch.y = 0;
  };
  return (
    <div
      ref={base}
      className="fly-stick"
      onPointerDown={(e) => {
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => id.current === e.pointerId && move(e)}
      onPointerUp={end}
      onPointerCancel={end}
      aria-label="Flight stick"
      role="application"
    >
      <span style={{ transform: `translate(${knob.x * 34}px, ${knob.y * 34}px)` }} />
    </div>
  );
}

function HoldButton({ label, onChange, className = '' }) {
  return (
    <button
      type="button"
      className={`fly-btn ${className}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onChange(true);
      }}
      onPointerUp={() => onChange(false)}
      onPointerCancel={() => onChange(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
}

// ---------------- HUD ----------------

function Attitude({ pitch, roll }) {
  const deg = (pitch * 180) / Math.PI;
  return (
    <svg className="fly-adi" viewBox="-50 -50 100 100" aria-hidden>
      <defs>
        <clipPath id="adi">
          <circle r="46" />
        </clipPath>
      </defs>
      <g clipPath="url(#adi)">
        <g transform={`rotate(${(-roll * 180) / Math.PI}) translate(0 ${deg * 1.6})`}>
          <rect x="-200" y="-200" width="400" height="200" fill="#2a6a9e" />
          <rect x="-200" y="0" width="400" height="200" fill="#6b4a2a" />
          <line x1="-200" x2="200" y1="0" y2="0" stroke="#fff" strokeWidth="1.2" />
          {[-20, -10, 10, 20].map((p) => (
            <g key={p}>
              <line x1="-12" x2="12" y1={-p * 1.6} y2={-p * 1.6} stroke="#fff" strokeWidth="0.8" />
              <text x="15" y={-p * 1.6 + 2} fontSize="6" fill="#fff">
                {Math.abs(p)}
              </text>
            </g>
          ))}
        </g>
      </g>
      <circle r="46" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" />
      <path d="M-26 0 H-8 L0 6 L8 0 H26" fill="none" stroke="#ffd24a" strokeWidth="2.4" />
    </svg>
  );
}

function Hud({ h, f, sim }) {
  if (!h) return null;
  const warn = [];
  if (h.crashed) warn.push('CRASHED — RESETTING');
  else {
    if (h.stall) warn.push('STALL');
    if (f.kind === 'jet' && !h.onGround && h.agl < 160 && h.vs < -18) warn.push('PULL UP');
    if (f.gear && !h.onGround && h.agl < 60 && h.gear < 0.5 && h.vs < -1) warn.push('GEAR UP');
    if (h.out) warn.push('LEAVING THE AREA — TURN BACK');
  }
  return (
    <div className="fly-hud" aria-live="polite">
      <Attitude pitch={h.pitch} roll={h.roll} />
      <div className="fly-readouts hud">
        <div>
          <b>{Math.round(h.speed)}</b>
          <span>KM/H</span>
        </div>
        <div>
          <b>{Math.round(f.kind === 'heli' ? h.agl : h.alt)}</b>
          <span>{f.kind === 'heli' ? 'M AGL' : 'M ALT'}</span>
        </div>
        <div>
          <b>{String(Math.round(h.heading) % 360).padStart(3, '0')}</b>
          <span>HDG</span>
        </div>
        <div>
          <b>{h.vs >= 0 ? '+' : ''}{h.vs.toFixed(0)}</b>
          <span>V/S M/S</span>
        </div>
        <div>
          <b>{Math.round(h.throttle * 100)}%</b>
          <span>{f.kind === 'heli' ? (sim ? 'COLLECTIVE' : 'CLIMB') : h.throttle > 0.85 ? 'BURNER' : 'THRUST'}</span>
        </div>
        <div>
          <b>{h.g.toFixed(1)}</b>
          <span>G</span>
        </div>
        {f.kind === 'jet' && (
          <div>
            <b>{((h.aoa * 180) / Math.PI).toFixed(0)}°</b>
            <span>AOA</span>
          </div>
        )}
        {f.gear && (
          <div>
            <b style={{ color: h.gear > 0.5 ? '#6dff8a' : '#9fb0c0' }}>{h.gear > 0.5 ? 'DOWN' : 'UP'}</b>
            <span>GEAR</span>
          </div>
        )}
        {f.flaps && (
          <div>
            <b>{h.flaps >= 1 ? 'FULL' : h.flaps > 0.1 ? 'T/O' : 'UP'}</b>
            <span>FLAPS</span>
          </div>
        )}
      </div>
      <div className="fly-throttle" aria-hidden>
        <div style={{ height: `${h.throttle * 100}%` }} />
      </div>
      {warn.length > 0 && <div className="fly-warn">{warn.join(' · ')}</div>}
    </div>
  );
}

const fmtTime = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

// ---------------- page ----------------

export default function FlyClient() {
  const quality = useApp((s) => s.quality);
  const sound = useApp((s) => s.sound);
  const q = QUALITY[quality];

  const [id, setId] = useState('su30');
  const [sim, setSim] = useState(false);
  const [airborne, setAirborne] = useState(false);
  const [challenge, setChallenge] = useState('free');
  const [cam, setCam] = useState('chase');
  const [paused, setPaused] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [hud, setHud] = useState(null);
  const [panel, setPanel] = useState(true);
  const [help, setHelp] = useState(false);
  const [touch, setTouch] = useState(false);
  const [toast, setToast] = useState(null);
  const input = useRef(null);
  if (!input.current) input.current = createInput();
  const f = FLYER_BY_ID[id];

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('a');
    if (FLYER_BY_ID[p]) setId(p);
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    setTouch(!!coarse);
    setHelp(!coarse);
  }, []);

  useEffect(() => {
    window.history.replaceState(null, '', `${window.location.pathname}?a=${id}`);
  }, [id]);

  // Keyboard
  useEffect(() => {
    const typing = (e) => ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName);
    const down = (e) => {
      if (typing(e)) return;
      const k = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
      if (e.repeat) return;
      input.current.keys.add(k);
      if (k === 'KeyG') input.current.once.gear = true;
      if (k === 'KeyF') input.current.once.flaps = true;
      if (k === 'KeyR') input.current.once.reset = true;
      if (k === 'KeyC') setCam((c) => CAMS[(CAMS.indexOf(c) + 1) % CAMS.length]);
      if (k === 'KeyP') setPaused((p) => !p);
      if (k === 'KeyH') setHelp((v) => !v);
    };
    const up = (e) => input.current.keys.delete(e.code);
    const blur = () => input.current.keys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  // Engine sound follows the throttle.
  useEffect(() => {
    if (!sound) return;
    if (f.sound === 'jet') startJet({ intensity: f.id === 'meridian' ? 0.8 : 1 });
    else startRotor({ level: 0.6, rate: f.rotorRate });
    return () => {
      stopJet();
      stopRotor();
    };
  }, [sound, f]);
  useEffect(() => {
    if (!sound || !hud) return;
    if (f.sound === 'jet') setJet(hud.crashed ? 0 : 0.15 + hud.throttle * 0.95);
    else setRotor(hud.crashed ? 0.05 : 0.55 + hud.throttle * 0.45);
  }, [sound, hud, f]);

  const onHud = useCallback((h) => setHud(h), []);
  const onEvent = useCallback((e) => {
    const msg = { ring: 'Ring cleared', course: 'Course complete!', hit: 'Target destroyed', crash: 'Crashed — resetting' }[e];
    if (!msg) return;
    setToast({ msg, at: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1600);
    return () => clearTimeout(t);
  }, [toast]);

  function reset() {
    setResetKey((k) => k + 1);
    setPaused(false);
  }

  return (
    <main className="fly-wrap">
      <div className="fly-stage">
        <SceneBoundary>
          <Canvas dpr={q.dpr} camera={{ position: [30, 12, 400], fov: 60, near: 0.3, far: 40000 }} key={id}>
            <FlyScene
              f={f}
              sim={sim}
              airborne={airborne}
              challenge={challenge}
              inputRef={input}
              camMode={cam}
              paused={paused}
              quality={q}
              sound={sound}
              resetKey={resetKey}
              burner={!hud || hud.crashed ? 0.1 : hud.throttle > 0.85 ? 0.95 : hud.throttle > 0.4 ? 0.35 : 0.08}
              onHud={onHud}
              onEvent={onEvent}
            />
          </Canvas>
        </SceneBoundary>
      </div>

      <Hud h={hud} f={f} sim={sim} />

      {hud && challenge !== 'free' && (
        <div className="fly-score hud">
          {challenge === 'rings' ? (
            <>
              <b>
                RINGS {hud.ring}/{hud.rings}
              </b>
              <span>{hud.courseDone ? `Finished in ${fmtTime(hud.courseTime)}` : hud.ring > 0 ? fmtTime(hud.courseTime) : 'Fly through the gold ring'}</span>
            </>
          ) : (
            <>
              <b>
                TARGETS {hud.score}/{hud.targets}
              </b>
              <span>{f.weapons ? `Missiles ${hud.ammo} · gun ∞` : 'This aircraft is unarmed — try the rings'}</span>
            </>
          )}
        </div>
      )}
      {toast && <div className="fly-toast">{toast.msg}</div>}
      {paused && <div className="fly-paused">PAUSED · press P or ▶ to continue</div>}

      <div className={`fly-panel ${panel ? '' : 'closed'}`}>
        <button type="button" className="chip fly-panel-toggle" onClick={() => setPanel((v) => !v)} aria-expanded={panel}>
          {panel ? '✕ Hide' : '☰ Setup'}
        </button>
        {panel && (
          <>
            <span className="kicker head">Flight mode</span>
            <label className="fly-field">
              <span>Aircraft</span>
              <select value={id} onChange={(e) => setId(e.target.value)}>
                {FLYERS.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="fly-seg" role="group" aria-label="Handling">
              <button type="button" className={`chip ${!sim ? 'active' : ''}`} onClick={() => setSim(false)}>
                Arcade
              </button>
              <button type="button" className={`chip ${sim ? 'active' : ''}`} onClick={() => setSim(true)}>
                Sim
              </button>
            </div>
            <p className="fly-note">
              {sim
                ? f.kind === 'heli'
                  ? 'Sim: real collective (hover ≈ 62 %), no auto-level.'
                  : 'Sim: lift from angle of attack, stalls, no auto-level. Watch your speed.'
                : 'Arcade: assisted handling, no stall, wings level themselves.'}
            </p>
            <div className="fly-seg" role="group" aria-label="Challenge">
              {[
                ['free', 'Free flight'],
                ['rings', 'Rings'],
                ['targets', 'Targets'],
              ].map(([v, l]) => (
                <button key={v} type="button" className={`chip ${challenge === v ? 'active' : ''}`} onClick={() => setChallenge(v)}>
                  {l}
                </button>
              ))}
            </div>
            <div className="fly-seg" role="group" aria-label="Start">
              <button type="button" className={`chip ${!airborne ? 'active' : ''}`} onClick={() => setAirborne(false)}>
                {f.kind === 'heli' ? 'Start on pad' : 'Start on runway'}
              </button>
              <button type="button" className={`chip ${airborne ? 'active' : ''}`} onClick={() => setAirborne(true)}>
                Start airborne
              </button>
            </div>
            <div className="fly-seg">
              <button type="button" className="chip" onClick={reset}>
                ↺ Reset
              </button>
              <button type="button" className={`chip ${paused ? 'active' : ''}`} onClick={() => setPaused((p) => !p)}>
                {paused ? '▶ Resume' : '❚❚ Pause'}
              </button>
              <button type="button" className="chip" onClick={() => setCam((c) => CAMS[(CAMS.indexOf(c) + 1) % CAMS.length])}>
                🎥 {CAM_LABEL[cam]}
              </button>
              {!touch && (
                <button type="button" className={`chip ${help ? 'active' : ''}`} onClick={() => setHelp((v) => !v)}>
                  ⌨ Keys
                </button>
              )}
            </div>
            <Link href={`/${f.segment}`} className="fly-link">
              About the {f.name} →
            </Link>
          </>
        )}
      </div>

      {help && !touch && (
        <div className="fly-help">
          <b className="head">Controls</b>
          <dl>
            <dt>W / S or ↑ ↓</dt>
            <dd>{f.kind === 'heli' ? 'Nose down (forward) / nose up (back)' : 'Nose down / pull up'}</dd>
            <dt>A / D or ← →</dt>
            <dd>Roll left / right</dd>
            <dt>Q / E</dt>
            <dd>Yaw left / right</dd>
            <dt>Shift / Ctrl</dt>
            <dd>{f.kind === 'heli' ? 'Climb / descend (collective)' : 'Throttle up / down'}</dd>
            {f.weapons && (
              <>
                <dt>Space / X</dt>
                <dd>Missile / gun</dd>
              </>
            )}
            {f.gear && (
              <>
                <dt>G · B</dt>
                <dd>Gear · wheel brakes</dd>
              </>
            )}
            {f.flaps && (
              <>
                <dt>F</dt>
                <dd>Flaps (up · take-off · full)</dd>
              </>
            )}
            <dt>C · P · R · H</dt>
            <dd>Camera · pause · reset · hide this</dd>
          </dl>
          <p>Gamepads work too: left stick, right stick for yaw, triggers for throttle, A to fire.</p>
        </div>
      )}

      {touch && (
        <div className="fly-touch">
          <Stick input={input} />
          <div className="fly-touch-right">
            <div className="fly-btn-row">
              <HoldButton label="⟲" onChange={(v) => (input.current.touch.yaw = v ? -1 : 0)} />
              <HoldButton label="⟳" onChange={(v) => (input.current.touch.yaw = v ? 1 : 0)} />
            </div>
            {f.weapons && (
              <div className="fly-btn-row">
                <HoldButton label="MSL" className="fire" onChange={(v) => (input.current.touch.fire = v)} />
                <HoldButton label="GUN" className="fire" onChange={(v) => (input.current.touch.gun = v)} />
              </div>
            )}
            {f.gear && (
              <div className="fly-btn-row">
                <button type="button" className="fly-btn" onClick={() => (input.current.once.gear = true)}>
                  GEAR
                </button>
                {f.flaps && (
                  <button type="button" className="fly-btn" onClick={() => (input.current.once.flaps = true)}>
                    FLAP
                  </button>
                )}
              </div>
            )}
          </div>
          <input
            className="fly-throttle-input"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={hud ? hud.throttle : 0}
            onChange={(e) => (input.current.throttleSet = Number(e.target.value))}
            aria-label={f.kind === 'heli' ? 'Collective' : 'Throttle'}
          />
        </div>
      )}
    </main>
  );
}
