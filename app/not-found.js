import Link from 'next/link';
import { SEGMENTS } from '@/lib/segments';

export const metadata = {
  title: 'Lost contact — AVGEEKS',
};

export default function NotFound() {
  return (
    <main className="lost">
      <div className="lost-scope" aria-hidden="true">
        <span className="lost-sweep" />
        <span className="lost-blip" />
      </div>
      <p className="lost-code">ERROR 404 · SQUAWK 7600</p>
      <h1>Lost contact</h1>
      <p className="lost-copy">
        This page dropped off the radar. Pick a heading and we&apos;ll vector you back.
      </p>
      <nav className="lost-links" aria-label="Sections">
        <Link href="/" className="chip active">
          Home
        </Link>
        {SEGMENTS.map((s) => (
          <Link key={s.slug} href={`/${s.slug}`} className="chip">
            {s.name}
          </Link>
        ))}
      </nav>
    </main>
  );
}
