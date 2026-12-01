'use client';

import Link from 'next/link';
import { Teacher } from '@/lib/types';
import { useLanguage } from '@/components/LanguageProvider';

export function TeacherCard({ teacher }: { teacher: Teacher }) {
  const { t, pick } = useLanguage();

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[#DFD5C3] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="flex items-start gap-4">
          <img
            src={teacher.avatarUrl}
            alt={teacher.name}
            className="h-16 w-16 rounded-full object-cover ring-2 ring-[#F5ECDD]"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="truncate text-lg font-semibold text-[#2B2118]">
                {teacher.name}
              </h3>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F5ECDD] px-2.5 py-0.5 text-xs font-medium text-[#8C5F20]">
                ★ {teacher.rating.toFixed(1)} ({teacher.reviewCount})
              </span>
            </div>
            <p className="mt-0.5 text-sm text-[#635447]">
              {teacher.district}, {teacher.city}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {teacher.specialties.map((spec) => (
                <span
                  key={spec}
                  className="rounded-md bg-[#F5ECDD] px-2 py-0.5 text-xs font-medium text-[#8C5F20]"
                >
                  {spec}
                </span>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-[#635447]">
          {pick(teacher.bio)}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#DFD5C3]/70 pt-4">
        <div>
          <span className="text-lg font-bold text-[#2B2118]">${teacher.hourlyRateUsd}</span>
          <span className="text-xs text-[#635447]"> {t.cards.perHour}</span>
        </div>
        <Link
          href={`/yogis/${teacher.slug}`}
          className="rounded-xl bg-[#2B2118] px-4 py-2 text-xs font-semibold text-[#F7F3EB] transition hover:bg-[#8C5F20]"
        >
          {t.cards.viewProfile}
        </Link>
      </div>
    </article>
  );
}