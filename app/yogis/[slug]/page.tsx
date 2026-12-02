import { Suspense } from 'react';
import YogiDetailClient from './YogiDetailClient';

export default function YogiPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#635447]">Loading...</div>}>
      <YogiDetailClient />
    </Suspense>
  );
}