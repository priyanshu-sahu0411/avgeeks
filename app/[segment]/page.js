import { notFound } from 'next/navigation';
import { SEGMENTS, getSegment } from '@/lib/segments';
import SegmentClient from '@/components/segment/SegmentClient';

export function generateStaticParams() {
  return SEGMENTS.map((s) => ({ segment: s.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }) {
  const { segment } = await params;
  const s = getSegment(segment);
  if (!s) return {};
  const images = s.render ? [{ url: s.render.og, width: 1200, height: 630, alt: s.render.alt }] : [];
  return {
    title: `${s.name} — AVGEEKS`,
    description: s.summary,
    openGraph: { title: `${s.name} — AVGEEKS`, description: s.summary, images },
    twitter: { card: 'summary_large_image', images: images.map((i) => i.url) },
  };
}

export default async function SegmentPage({ params }) {
  const { segment } = await params;
  const s = getSegment(segment);
  if (!s) notFound();
  return <SegmentClient slug={s.slug} />;
}
