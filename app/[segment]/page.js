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
  return { title: `${s.name} — AVGEEKS`, description: s.summary };
}

export default async function SegmentPage({ params }) {
  const { segment } = await params;
  const s = getSegment(segment);
  if (!s) notFound();
  return <SegmentClient slug={s.slug} />;
}
