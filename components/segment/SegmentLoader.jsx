'use client';

import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useApp, QUALITY } from '@/lib/store';
import SceneBoundary from '@/components/ui/SceneBoundary';

// Full-screen 3D intro shown the first time a segment is opened in a visit.
export default function SegmentLoader({ slug, title, motto, caption, Scene, duration = 7, camera, onStart, onStop }) {
  const quality = useApp((s) => s.quality);
  const sound = useApp((s) => s.sound);
  const seen = useApp((s) => s.seenLoaders[slug]);
  const markSeen = useApp((s) => s.markLoaderSeen);
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setReduced(true);
      markSeen(slug);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (seen || reduced) return;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min((now - start) / (duration * 1000), 1);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else close();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, reduced]);

  useEffect(() => {
    if (seen || reduced || !sound) return;
    const cleanup = onStart?.();
    return () => {
      if (typeof cleanup === 'function') cleanup();
      onStop?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sound, seen, reduced]);

  function close() {
    setFading(true);
    setTimeout(() => markSeen(slug), 600);
  }

  if (seen || reduced) return null;

  return (
    <div className={`loader ${fading ? 'fade' : ''}`} role="dialog" aria-label={`${title} intro`}>
      <SceneBoundary fallback={null} onError={() => markSeen(slug)}>
        <Canvas dpr={QUALITY[quality].dpr} camera={{ fov: 45, near: 0.5, far: 5000, ...camera }} gl={{ antialias: true }}>
          <Suspense fallback={null}>
            <Scene quality={QUALITY[quality]} duration={duration} />
          </Suspense>
        </Canvas>
      </SceneBoundary>
      {caption && <div className="loader-caption">{caption}</div>}
      <div className="loader-overlay">
        <div className="loader-title">{title}</div>
        <div className="loader-motto" lang="sa">
          {motto.deva}
        </div>
        <div className="loader-english">{motto.english}</div>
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
