import Link from 'next/link';
import { MODEL_CREDITS, DATA_CREDITS } from '@/lib/credits';
import Footer from '@/components/ui/Footer';

export const metadata = {
  title: 'Credits — AVGEEKS',
  description: 'Credits and licences for the 3D models used on AVGEEKS.',
};

export default function CreditsPage() {
  return (
    <main>
      <section className="section" style={{ paddingTop: 110 }}>
        <h1>Credits</h1>
        <p style={{ color: 'var(--muted)', maxWidth: 720 }}>
          These 3D models are used under the Creative Commons Attribution 4.0 licence. Concept aircraft (FX-31 Vayu,
          Aurora X-900 and others) and the stylised schematics are built in code for this site.
        </p>
        <div className="credit-list">
          {Object.entries(MODEL_CREDITS).map(([id, c]) => (
            <div key={id} className="mission">
              <strong>{c.title}</strong>
              <span>
                By{' '}
                <a href={c.author.url} target="_blank" rel="noopener noreferrer">
                  {c.author.name}
                </a>{' '}
                ·{' '}
                <a href={c.url} target="_blank" rel="noopener noreferrer">
                  Source
                </a>{' '}
                ·{' '}
                <a href={c.license.url} target="_blank" rel="noopener noreferrer">
                  {c.license.name}
                </a>
              </span>
              <span style={{ display: 'block' }}>Used for: {c.usedFor}</span>
              <span style={{ display: 'block' }}>Changes: {c.changes}</span>
            </div>
          ))}
        </div>
        <h2 style={{ marginTop: 32 }}>Maps & data</h2>
        <div className="credit-list">
          {DATA_CREDITS.map((c) => (
            <div key={c.title} className="mission">
              <strong>{c.title}</strong>
              <span>
                <a href={c.url} target="_blank" rel="noopener noreferrer">
                  {c.author}
                </a>{' '}
                ·{' '}
                <a href={c.license.url} target="_blank" rel="noopener noreferrer">
                  {c.license.name}
                </a>
              </span>
              <span style={{ display: 'block' }}>Used for: {c.usedFor}</span>
              <span style={{ display: 'block' }}>Changes: {c.changes}</span>
            </div>
          ))}
        </div>
        <p style={{ marginTop: 24 }}>
          <Link href="/" className="chip">
            ← Home
          </Link>
        </p>
      </section>
      <Footer />
    </main>
  );
}
