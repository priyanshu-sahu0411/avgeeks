'use client';

import dynamic from 'next/dynamic';

const CompareClient = dynamic(() => import('./CompareClient'), {
  ssr: false,
  loading: () => (
    <div className="coming">
      <p>Loading compare mode…</p>
    </div>
  ),
});

export default function CompareLoader() {
  return <CompareClient />;
}
