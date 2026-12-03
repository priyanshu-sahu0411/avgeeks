import { SEGMENTS } from '@/lib/segments';

const BASE = 'https://avgeeks.vercel.app';

export default function sitemap() {
  const now = new Date();
  const page = (path, priority) => ({ url: `${BASE}${path}`, lastModified: now, changeFrequency: 'monthly', priority });
  return [
    page('/', 1),
    ...SEGMENTS.map((s) => page(`/${s.slug}`, 0.9)),
    page('/compare', 0.7),
    page('/fly', 0.7),
    page('/credits', 0.3),
  ];
}
