import { Suspense } from 'react';
import YogiDetailClient from './YogiDetailClient';

export default async function YogiPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#635447]">Loading...</div>}>
      <YogiDetailClient slug={slug} />
    </Suspense>
  );
}