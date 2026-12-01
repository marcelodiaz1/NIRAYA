'use client';

import Link from 'next/link';
import { YogaClass } from '@/lib/types';
import { useLanguage } from '@/components/LanguageProvider';

export function ClassCard({ yogaClass }: { yogaClass: YogaClass }) {
  const { t, pick } = useLanguage();

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#DFD5C3] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-44 w-full overflow-hidden bg-[#EDE6D8]">
        <img
          src={yogaClass.coverUrl}
          alt={pick(yogaClass.title)}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#8C5F20] shadow-sm">
          {yogaClass.style}
        </span>
        <span className="absolute right-3 top-3 rounded-full bg-[#2B2118]/85 px-2.5 py-1 text-xs font-medium text-[#F7F3EB]">
          {yogaClass.level}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-xs font-medium text-[#8C5F20]">
            {yogaClass.scheduleDay} · {yogaClass.scheduleTime} ({yogaClass.durationMinutes} {t.cards.mins})
          </p>
          <h3 className="mt-1 text-lg font-semibold text-[#2B2118]">
            {pick(yogaClass.title)}
          </h3>
          <p className="mt-1 text-sm text-[#635447]">
            {yogaClass.teacherName} · {yogaClass.studioName}, {yogaClass.city}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#DFD5C3]/70 pt-4">
          <div>
            <span className="text-lg font-bold text-[#2B2118]">${yogaClass.priceUsd}</span>
            <span className="text-xs text-[#635447]"> {t.cards.perSession}</span>
            <span className="ml-2 rounded-full bg-[#F5ECDD] px-2 py-0.5 text-xs font-medium text-[#8C5F20]">
              {yogaClass.spotsLeft} {t.cards.spotsLeft}
            </span>
          </div>
          <Link
            href={`/classes?class=${yogaClass.slug}`}
            className="rounded-xl bg-[#A8762E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
          >
            {t.cards.bookClass}
          </Link>
        </div>
      </div>
    </article>
  );
}