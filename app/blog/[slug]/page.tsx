import { Suspense } from 'react';
import { connection } from 'next/server';
import BlogDetailClient from './BlogDetailClient';

async function DynamicBlogBoundary() {
  await connection();
  return <BlogDetailClient />;
}

export default function BlogDetailPage() {
  return (
    <Suspense
      fallback={<div className="p-12 text-center text-sm text-[#635447]">Loading article...</div>}
    >
      <DynamicBlogBoundary />
    </Suspense>
  );
}