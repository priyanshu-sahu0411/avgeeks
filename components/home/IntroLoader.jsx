'use client';

import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useApp, QUALITY } from '@/lib/store';
import { MOTTOS } from '@/lib/segments';
import { startJet, flyBy, stopJet } from '@/lib/audio';
import MissingManScene from '@/components/scenes/MissingManScene';
import SceneBoundary from '@/components/ui/SceneBoundary';

const DURATION = 7; // seconds

export default function IntroLoader() {
  const quality = useApp((s) => s.quality);
  const sound = useApp((s) => s.sound);
  const finish = useApp((s) => s.finishHomeLoader);
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);

  const reduced =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (reduced) {
      finish();
      return;
    }
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min((now - start) / (DURATION * 1000), 1);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else close();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!sound) return;
    startJet({ intensity: 0.8 });
    const t = setTimeout(() => flyBy(2.6), 2400);
    return () => {
      clearTimeout(t);
      stopJet();
    };
  }, [sound]);

  function close() {
    setFading(true);
    setTimeout(finish, 600);
  }

  if (reduced) return null;

  return (
    <div className={`loader ${fading ? 'fade' : ''}`} role="dialog" aria-label="Intro">
      <SceneBoundary fallback={null} onError={() => finish()}>
      <Canvas dpr={QUALITY[quality].dpr} camera={{ fov: 42, near: 0.5, far: 5000 }} gl={{ antialias: true }}>
        <Suspense fallback={null}>
          <MissingManScene quality={QUALITY[quality]} duration={DURATION} />
        </Suspense>
      </Canvas>
      </SceneBoundary>
      <div className="loader-caption">MISSING MAN FORMATION · IN MEMORY OF THOSE WHO DID NOT RETURN</div>
      <div className="loader-credit">
        Su-27 model by andertan · CC BY 4.0 · <a href="/credits">credits</a>
      </div>
      <div className="loader-overlay">
        <div className="loader-title">AVGEEKS</div>
        <div className="loader-motto" lang="sa">
          {MOTTOS.iaf.deva}
        </div>
        <div className="loader-english">{MOTTOS.iaf.english}</div>
        <div className="loader-bar" aria-hidden>
          <div style={{ width: `${progress * 100}%` }} />
        </div>
      </div>
      <button type="button" className="loader-skip" onClick={close}>
        Skip intro →
      </button>
    </div>
  );
}
