'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useApp, detectQuality, QUALITY } from '@/lib/store';
import { stopJet } from '@/lib/audio';

const LABEL = { auto: 'Mission default', day: 'Day', dusk: 'Dusk', night: 'Night', clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', snow: 'Snow' };
const TIME_ICON = { auto: '🌤', day: '☀', dusk: '🌇', night: '🌙' };
const ENV_ICON = { cloudy: '☁', rain: '🌧', snow: '❄' };

export default function TopBar() {
  const quality = useApp((s) => s.quality);
  const setQuality = useApp((s) => s.setQuality);
  const sound = useApp((s) => s.sound);
  const toggleSound = useApp((s) => s.toggleSound);
  const envTime = useApp((s) => s.envTime);
  const envWeather = useApp((s) => s.envWeather);
  const setEnv = useApp((s) => s.setEnv);
  const [envOpen, setEnvOpen] = useState(false);
  const envRef = useRef();

  useEffect(() => {
    if (!envOpen) return;
    const close = (e) => {
      if (envRef.current && !envRef.current.contains(e.target)) setEnvOpen(false);
    };
    const esc = (e) => e.key === 'Escape' && setEnvOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [envOpen]);

  // Pick a starting quality from the device once we're in the browser.
  useEffect(() => {
    useApp.setState({ quality: detectQuality() });
  }, []);

  useEffect(() => {
    if (!sound) stopJet();
  }, [sound]);

  return (
    <header className="topbar">
      <Link href="/" className="brand" aria-label="AVGEEKS home">
        AV<span>GEEKS</span>
      </Link>
      <div className="topbar-controls">
        <Link href="/fly" className="chip" title="Fly an aircraft yourself">
          🕹 <span className="hide-sm">Fly</span>
        </Link>
        <Link href="/compare" className="chip" title="Compare any two aircraft">
          ⇄ <span className="hide-sm">Compare</span>
        </Link>
        <div className="env-wrap" ref={envRef}>
          <button
            type="button"
            className={`chip ${envTime !== 'auto' || envWeather !== 'clear' ? 'active' : ''}`}
            onClick={() => setEnvOpen((v) => !v)}
            aria-expanded={envOpen}
            aria-haspopup="dialog"
            title="Time of day and weather"
          >
            {ENV_ICON[envWeather] || TIME_ICON[envTime]} <span className="hide-sm">{envTime === 'auto' && envWeather === 'clear' ? 'Environment' : `${LABEL[envTime]} · ${LABEL[envWeather]}`}</span>
          </button>
          {envOpen && (
            <div className="env-panel" role="dialog" aria-label="Environment">
              <span className="kicker">Time of day</span>
              <div className="row">
                {['auto', 'day', 'dusk', 'night'].map((t) => (
                  <button key={t} type="button" className={`chip ${envTime === t ? 'active' : ''}`} onClick={() => setEnv({ envTime: t })}>
                    {TIME_ICON[t]} {LABEL[t]}
                  </button>
                ))}
              </div>
              <span className="kicker">Weather</span>
              <div className="row">
                {['clear', 'cloudy', 'rain', 'snow'].map((w) => (
                  <button key={w} type="button" className={`chip ${envWeather === w ? 'active' : ''}`} onClick={() => setEnv({ envWeather: w })}>
                    {ENV_ICON[w] || '☀'} {LABEL[w]}
                  </button>
                ))}
              </div>
              <p>Applies to missions and outdoor scenes. “Mission default” keeps each mission’s own lighting.</p>
            </div>
          )}
        </div>
        <label className="chip" title="Graphics quality">
          <span aria-hidden>◈</span>
          <select value={quality} onChange={(e) => setQuality(e.target.value)} aria-label="Graphics quality">
            {Object.keys(QUALITY).map((q) => (
              <option key={q} value={q}>
                {q[0].toUpperCase() + q.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className={`chip ${sound ? 'active' : ''}`}
          onClick={toggleSound}
          aria-pressed={sound}
          aria-label={sound ? 'Sound on' : 'Sound off'}
          title="Engine sound"
        >
          {sound ? '🔊' : '🔈'} <span className="hide-sm">{sound ? 'Sound on' : 'Sound off'}</span>
        </button>
      </div>
    </header>
  );
}
