'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { ALL_TEACHERS } from '@/lib/mock-data';
import { Teacher } from '@/lib/types';
import { TeacherCard } from '@/components/cards/TeacherCard';
import { YogiFilters, YogiFilterState, YogiSortOption } from '@/components/yogis/YogiFilters';
import { YogiTable } from '@/components/yogis/YogiTable';
import { YogiMap } from '@/components/yogis/YogiMap';

const INITIAL_FILTERS: YogiFilterState = {
  query: '',
  city: '',
  style: '',
  schedule: '',
  format: '',
  language: '',
  certification: '',
  maxRate: 80,
};

function YogisDirectoryContent() {
  const { t, pick } = useLanguage();
  const yp = t.yogisPage;
  const searchParams = useSearchParams();
  const preselectedSlug = searchParams.get('teacher');

  const [filters, setFilters] = useState<YogiFilterState>(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState<YogiSortOption>('featured');
  const [viewMode, setViewMode] = useState<'cards' | 'table' | 'map'>('cards');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(() =>
    preselectedSlug ? ALL_TEACHERS.find((item) => item.slug === preselectedSlug) ?? null : null
  );

  // Derive unique cities & styles dynamically (works identically with Supabase data)
  const cities = useMemo(
    () => Array.from(new Set(ALL_TEACHERS.map((item) => item.city))).sort(),
    []
  );
  const styles = useMemo(
    () => Array.from(new Set(ALL_TEACHERS.flatMap((item) => item.specialties))).sort(),
    []
  );

  // Filter + Sort pipeline
  const filteredTeachers = useMemo(() => {
    const q = filters.query.trim().toLowerCase();

    const matches = ALL_TEACHERS.filter((teacher) => {
      if (filters.city && teacher.city !== filters.city) return false;
      if (filters.style && !teacher.specialties.includes(filters.style)) return false;
      if (filters.schedule && !teacher.availability.includes(filters.schedule)) return false;
      if (filters.format && !teacher.classFormats.includes(filters.format)) return false;
      if (filters.language && !teacher.languages.includes(filters.language)) return false;
      if (filters.certification && teacher.certification !== filters.certification) return false;
      if (teacher.hourlyRateUsd > filters.maxRate) return false;

      if (q) {
        const haystack = [
          teacher.name,
          teacher.city,
          teacher.district,
          teacher.country,
          teacher.certification,
          ...teacher.specialties,
          teacher.bio.en,
          teacher.bio['zh-TW'],
          teacher.bio.es,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...matches].sort((a, b) => {
      switch (sortBy) {
        case 'ratingDesc':
          return b.rating - a.rating;
        case 'reviewsDesc':
          return b.reviewCount - a.reviewCount;
        case 'experienceDesc':
          return b.yearsExperience - a.yearsExperience;
        case 'rateAsc':
          return a.hourlyRateUsd - b.hourlyRateUsd;
        case 'rateDesc':
          return b.hourlyRateUsd - a.hourlyRateUsd;
        case 'featured':
        default:
          return Number(b.featured) - Number(a.featured) || b.rating - a.rating;
      }
    });
  }, [filters, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-8">
        <span className="inline-block rounded-full bg-[#F5ECDD] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
          {yp.eyebrow}
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#2B2118] sm:text-4xl">
          {yp.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#635447] sm:text-base">{yp.subtitle}</p>
      </div>

      {/* Filters & Sorting Bar */}
      <YogiFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
        cities={cities}
        styles={styles}
        sortBy={sortBy}
        onSortChange={setSortBy}
        resultCount={filteredTeachers.length}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {/* Directory Content */}
      <div className="mt-8">
        {filteredTeachers.length === 0 ? (
          <div className="rounded-2xl border border-[#DFD5C3] bg-white px-6 py-16 text-center">
            <h3 className="text-lg font-bold text-[#2B2118]">{yp.emptyTitle}</h3>
            <p className="mt-1 text-sm text-[#635447]">{yp.emptySub}</p>
            <button
              type="button"
              onClick={() => setFilters(INITIAL_FILTERS)}
              className="mt-5 rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
            >
              {yp.resetFilters}
            </button>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTeachers.map((teacher) => (
              <div key={teacher.id} onClick={() => setSelectedTeacher(teacher)} className="cursor-pointer">
                <TeacherCard teacher={teacher} />
              </div>
            ))}
          </div>
        ) : viewMode === 'table' ? (
          <YogiTable teachers={filteredTeachers} onSelectTeacher={setSelectedTeacher} />
        ) : (
          <YogiMap teachers={filteredTeachers} onSelectTeacher={setSelectedTeacher} />
        )}
      </div>

      {/* Quick Profile Modal */}
      {selectedTeacher && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2118]/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedTeacher(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-[#DFD5C3] bg-[#F7F3EB] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={selectedTeacher.avatarUrl}
                  alt={selectedTeacher.name}
                  className="h-16 w-16 rounded-full object-cover ring-2 ring-[#A8762E]"
                />
                <div>
                  <h3 className="text-xl font-bold text-[#2B2118]">{selectedTeacher.name}</h3>
                  <p className="text-xs text-[#635447]">
                    {selectedTeacher.district}, {selectedTeacher.city}, {selectedTeacher.country}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#8C5F20]">
                    {selectedTeacher.certification} · {selectedTeacher.yearsExperience} {yp.yrsExp} · ★{' '}
                    {selectedTeacher.rating.toFixed(1)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                className="rounded-lg border border-[#DFD5C3] bg-white px-2.5 py-1 text-xs font-bold text-[#2B2118]"
              >
                ✕
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#2B2118]">{pick(selectedTeacher.bio)}</p>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {selectedTeacher.specialties.map((s) => (
                <span
                  key={s}
                  className="rounded-md bg-[#F5ECDD] px-2.5 py-1 text-xs font-semibold text-[#8C5F20]"
                >
                  {s}
                </span>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-[#DFD5C3] bg-white p-3.5 text-xs text-[#635447]">
              <div>
                <strong className="text-[#2B2118]">{yp.table.schedule}:</strong>{' '}
                {selectedTeacher.availability.map((slot) => yp.scheduleLabels[slot]).join(', ')} (
                {selectedTeacher.classFormats.map((fmt) => yp.formatLabels[fmt]).join(' · ')})
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <div>
                <span className="text-xl font-bold text-[#2B2118]">${selectedTeacher.hourlyRateUsd}</span>
                <span className="text-xs text-[#635447]"> {t.cards.perHour}</span>
              </div>
              <Link
                href={`/yogis/${selectedTeacher.slug}`}
                className="rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
              >
                View Profile &amp; Class Calendar →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function YogisPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#635447]">Loading Yogis...</div>}>
      <YogisDirectoryContent />
    </Suspense>
  );
}