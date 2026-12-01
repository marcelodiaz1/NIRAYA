'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { ALL_CLASSES } from '@/lib/mock-data';
import { YogaClass } from '@/lib/types';
import { ClassCard } from '@/components/cards/ClassCard';
import {
  ClassFilters,
  ClassFilterState,
  ClassSortOption,
} from '@/components/classes/ClassFilters';
import { ClassTable } from '@/components/classes/ClassTable';
import { ClassMap } from '@/components/classes/ClassMap';

const DEFAULT_FILTERS: ClassFilterState = {
  query: '',
  city: '',
  style: '',
  level: '',
  timeSlot: '',
  format: '',
  maxPrice: 40,
};

function ClassesDirectoryContent() {
  const { t, pick } = useLanguage();
  const cp = t.classesPage;
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const preselectedSlug = searchParams.get('class');

  const [filters, setFilters] = useState<ClassFilterState>({
    ...DEFAULT_FILTERS,
    query: initialQuery,
  });
  const [sortBy, setSortBy] = useState<ClassSortOption>('featured');
  const [viewMode, setViewMode] = useState<'cards' | 'table' | 'map'>('cards');
  const [selectedClass, setSelectedClass] = useState<YogaClass | null>(() =>
    preselectedSlug ? ALL_CLASSES.find((item) => item.slug === preselectedSlug) ?? null : null
  );

  const cities = useMemo(
    () => Array.from(new Set(ALL_CLASSES.map((item) => item.city))).sort(),
    []
  );

  const filteredClasses = useMemo(() => {
    const q = filters.query.trim().toLowerCase();

    const matches = ALL_CLASSES.filter((item) => {
      if (filters.city && item.city !== filters.city) return false;
      if (filters.style && item.style !== filters.style) return false;
      if (filters.level && item.level !== filters.level) return false;
      if (filters.timeSlot && item.timeSlot !== filters.timeSlot) return false;
      if (filters.format && item.classFormat !== filters.format) return false;
      if (item.priceUsd > filters.maxPrice) return false;

      if (q) {
        const haystack = [
          item.title.en,
          item.title['zh-TW'],
          item.title.es,
          item.description.en,
          item.description['zh-TW'],
          item.description.es,
          item.style,
          item.level,
          item.teacherName,
          item.studioName,
          item.city,
          item.district,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...matches].sort((a, b) => {
      switch (sortBy) {
        case 'priceAsc':
          return a.priceUsd - b.priceUsd;
        case 'priceDesc':
          return b.priceUsd - a.priceUsd;
        case 'spotsAsc':
          return a.spotsLeft - b.spotsLeft;
        case 'durationDesc':
          return b.durationMinutes - a.durationMinutes;
        case 'featured':
        default:
          return Number(b.featured) - Number(a.featured) || a.priceUsd - b.priceUsd;
      }
    });
  }, [filters, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-8">
        <span className="inline-block rounded-full bg-[#F5ECDD] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
          {cp.eyebrow}
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#2B2118] sm:text-4xl">
          {cp.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#635447] sm:text-base">{cp.subtitle}</p>
      </div>

      {/* Filters & Sorting Bar */}
      <ClassFilters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        cities={cities}
        sortBy={sortBy}
        onSortChange={setSortBy}
        resultCount={filteredClasses.length}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {/* Directory Content */}
      <div className="mt-8">
        {filteredClasses.length === 0 ? (
          <div className="rounded-2xl border border-[#DFD5C3] bg-white px-6 py-16 text-center">
            <h3 className="text-lg font-bold text-[#2B2118]">{cp.emptyTitle}</h3>
            <p className="mt-1 text-sm text-[#635447]">{cp.emptySub}</p>
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="mt-5 rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
            >
              {cp.resetFilters}
            </button>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredClasses.map((item) => (
              <div key={item.id} onClick={() => setSelectedClass(item)} className="cursor-pointer">
                <ClassCard yogaClass={item} />
              </div>
            ))}
          </div>
        ) : viewMode === 'table' ? (
          <ClassTable classes={filteredClasses} onSelectClass={setSelectedClass} />
        ) : (
          <ClassMap classes={filteredClasses} onSelectClass={setSelectedClass} />
        )}
      </div>

      {/* Class Detail & Reservation Modal */}
      {selectedClass && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2118]/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedClass(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#DFD5C3] bg-[#F7F3EB] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-48 w-full">
              <img
                src={selectedClass.coverUrl}
                alt={pick(selectedClass.title)}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setSelectedClass(null)}
                className="absolute right-4 top-4 rounded-xl bg-[#2B2118]/85 px-3 py-1 text-xs font-bold text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#8C5F20]">
                <span className="rounded-md bg-[#F5ECDD] px-2.5 py-0.5">{selectedClass.style}</span>
                <span>· {selectedClass.level}</span>
                <span>· {selectedClass.classFormat}</span>
              </div>

              <h3 className="mt-2 text-2xl font-bold text-[#2B2118]">
                {pick(selectedClass.title)}
              </h3>
              <p className="mt-1 text-xs text-[#635447]">
                {selectedClass.teacherName} · {selectedClass.studioName}, {selectedClass.district},{' '}
                {selectedClass.city}
              </p>

              <p className="mt-4 text-sm leading-relaxed text-[#2B2118]">
                {pick(selectedClass.description)}
              </p>

              <div className="mt-4 rounded-2xl border border-[#DFD5C3] bg-white p-3.5 text-xs text-[#635447]">
                <div className="flex justify-between">
                  <span>
                    <strong className="text-[#2B2118]">{cp.table.schedule}:</strong>{' '}
                    {selectedClass.scheduleDay} · {selectedClass.scheduleTime} (
                    {selectedClass.durationMinutes} {t.cards.mins})
                  </span>
                  <span className="font-semibold text-[#8C5F20]">
                    {selectedClass.spotsLeft} {t.cards.spotsLeft}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <div>
                  <span className="text-2xl font-bold text-[#2B2118]">
                    ${selectedClass.priceUsd}
                  </span>
                  <span className="text-xs text-[#635447]"> {t.cards.perSession}</span>
                </div>
                <Link
                  href={`/yogis/${selectedClass.teacherSlug}`}
                  className="rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
                >
                  {selectedClass.teacherName} →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ClassesPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#635447]">Loading Classes...</div>}>
      <ClassesDirectoryContent />
    </Suspense>
  );
}