'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useApp } from '@/lib/store';
import { SEGMENTS } from '@/lib/segments';
import Footer from '@/components/ui/Footer';
import SceneBoundary from '@/components/ui/SceneBoundary';

const IntroLoader = dynamic(() => import('./IntroLoader'), { ssr: false });
const HeroCanvas = dynamic(() => import('./HeroCanvas'), { ssr: false });

export default function HomeClient() {
  const loaderDone = useApp((s) => s.homeLoaderDone);

  return (
    <main>
      {!loaderDone && <IntroLoader />}

      <section className="hero">
        <div className="hero-canvas">{loaderDone && (
            <SceneBoundary fallback={null}>
              <HeroCanvas />
            </SceneBoundary>
          )}</div>
        <div className="hero-copy">
          <h1>
            Aircraft &amp; air defence,
            <br />
            up close in 3D
          </h1>
          <p>
            Six segments, from front-line fighters to layered missile shields. Spin the airframes, open them
            up and tap any part to see what it does.
          </p>
        </div>
        <div className="scroll-hint">SCROLL ↓</div>
      </section>

      <section className="section" id="segments">
        <h2>Segments</h2>
        <div className="segment-grid">
          {SEGMENTS.map((s) => (
            <Link key={s.slug} href={`/${s.slug}`} className="segment-card">
              {s.render && (
                <div className="segment-render">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.render.src} alt={s.render.alt} width={800} height={450} loading="lazy" decoding="async" />
                </div>
              )}
              <span className="index">{s.index}</span>
              <span className={`badge status ${s.status === 'live' ? 'live' : 'soon'}`}>
                {s.status === 'live' ? 'Live' : 'Coming soon'}
              </span>
              <h3>{s.name}</h3>
              <p>{s.summary}</p>
              <div className="platforms">
                {s.platforms.map((p) => (
                  <span key={p.name} className={`badge ${p.type}`}>
                    {p.name}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  );
}
