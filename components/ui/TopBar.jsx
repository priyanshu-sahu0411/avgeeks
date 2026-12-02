'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useApp, detectQuality, QUALITY } from '@/lib/store';
import { stopJet } from '@/lib/audio';

export default function TopBar() {
  const quality = useApp((s) => s.quality);
  const setQuality = useApp((s) => s.setQuality);
  const sound = useApp((s) => s.sound);
  const toggleSound = useApp((s) => s.toggleSound);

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
          title="Engine sound"
        >
          {sound ? '🔊 Sound on' : '🔈 Sound off'}
        </button>
      </div>
    </header>
  );
}
