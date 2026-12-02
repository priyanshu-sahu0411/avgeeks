'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { getSegment } from '@/lib/segments';
import Footer from '@/components/ui/Footer';

const AuroraViewer = dynamic(() => import('./AuroraViewer'), {
  ssr: false,
  loading: () => <div className="coming"><p>Loading 3D viewer…</p></div>,
});

const FighterViewer = dynamic(() => import('./FighterViewer'), {
  ssr: false,
  loading: () => <div className="coming"><p>Loading 3D viewer…</p></div>,
});

const RudraViewer = dynamic(() => import('./RudraViewer'), {
  ssr: false,
  loading: () => <div className="coming"><p>Loading 3D viewer…</p></div>,
});

const HeliViewer = dynamic(() => import('./HeliViewer'), {
  ssr: false,
  loading: () => <div className="coming"><p>Loading 3D viewer…</p></div>,
});

const MeridianViewer = dynamic(() => import('./MeridianViewer'), {
  ssr: false,
  loading: () => <div className="coming"><p>Loading 3D viewer…</p></div>,
});

const ADViewer = dynamic(() => import('./ADViewer'), {
  ssr: false,
  loading: () => <div className="coming"><p>Loading 3D viewer…</p></div>,
});

export default function SegmentClient({ slug }) {
  const s = getSegment(slug);

  if (s.slug === 'fighter-aircraft') return <FighterViewer />;
  if (s.slug === 'strategic-heavy-lift') return <AuroraViewer />;
  if (s.slug === 'attack-helicopters') return <RudraViewer />;
  if (s.slug === 'helicopters') return <HeliViewer />;
  if (s.slug === 'passenger-aircraft') return <MeridianViewer />;
  if (s.slug === 'air-defence-systems') return <ADViewer />;

  return (
    <main>
      <section className="coming">
        <div>
          <span className="index head" style={{ color: 'var(--accent)' }}>
            Segment {s.index}
          </span>
          <h1>{s.name}</h1>
          <div className="loader-motto" lang="sa" style={{ fontSize: '1.3rem' }}>
            {s.motto.deva}
          </div>
          <div className="loader-english">{s.motto.english}</div>
          <p style={{ margin: '20px auto' }}>{s.summary}</p>
          <div className="platform-tabs" style={{ justifyContent: 'center' }}>
            {s.platforms.map((p) => (
              <span key={p.name} className={`badge ${p.type}`}>
                {p.name}
              </span>
            ))}
          </div>
          <p>
            <span className="badge soon">Coming soon</span> The 3D viewer for this segment is in the next phase.
          </p>
          <Link href="/#segments" className="chip">
            ← All segments
          </Link>
        </div>
      </section>
      <Footer />
    </main>
  );
}
