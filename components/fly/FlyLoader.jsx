'use client';

import dynamic from 'next/dynamic';

const FlyClient = dynamic(() => import('./FlyClient'), {
  ssr: false,
  loading: () => (
    <div className="coming">
      <p>Loading flight mode…</p>
    </div>
  ),
});

export default function FlyLoader() {
  return <FlyClient />;
}
