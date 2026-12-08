
'use client';

import { Suspense, useEffect, useMemo, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import {
  LocalizedText,
  TimeSlot,
  YogaClass,
  YogaLevel,
  YogaStyle,
} from '@/lib/types';
import { ClassCard } from '@/components/cards/ClassCard';
import {
  ClassFilters,
  ClassFilterState,
  ClassSortOption,
} from '@/components/classes/ClassFilters';
import { ClassTable } from '@/components/classes/ClassTable';

const ITEMS_PER_PAGE = 12;

const DEFAULT_FILTERS: ClassFilterState = {
  query: '',
  city: '',
  style: '',
  level: '',
  timeSlot: '',
  format: '',
  maxPrice: 40,
};

function toLocalizedText(
  raw: Partial<LocalizedText> | string | null | undefined,
  fallback: string
): LocalizedText {
  if (raw && typeof raw === 'object') {
    const en = raw.en || raw['zh-TW'] || raw.es || fallback;

    return {
      en,
      'zh-TW': raw['zh-TW'] || en,
      es: raw.es || en,
    };
  }

  const value =
    typeof raw === 'string' && raw.trim() ? raw : fallback;

  return {
    en: value,
    'zh-TW': value,
    es: value,
  };
}

function mapClassRow(row: Record<string, unknown>): YogaClass {
  const slug = String(row.slug ?? row.id ?? '');
  const rawFormat = String(
    row.class_format ?? row.classFormat ?? 'In-Person'
  );

  const classFormat: 'In-Person' | 'Online' =
    rawFormat === 'Online' ? 'Online' : 'In-Person';

  return {
    id: String(row.id ?? slug),
    slug,
    title: toLocalizedText(
      row.title as Partial<LocalizedText> | string | null,
      slug
    ),
    description: toLocalizedText(
      row.description as Partial<LocalizedText> | string | null,
      ''
    ),
    style: (row.style as YogaStyle) || 'Vinyasa',
    level: (row.level as YogaLevel) || 'All Levels',
    classFormat,
    teacherId: String(row.teacher_id ?? row.teacherId ?? ''),
    teacherSlug: String(row.teacher_slug ?? row.teacherSlug ?? ''),
    teacherName: String(row.teacher_name ?? row.teacherName ?? ''),
    studioName: String(row.studio_name ?? row.studioName ?? ''),
    city: String(row.city ?? ''),
    district: String(row.district ?? ''),
    lat: Number(row.lat ?? 0),
    lng: Number(row.lng ?? 0),
    scheduleDay: String(
      row.schedule_day ?? row.scheduleDay ?? ''
    ),
    timeSlot:
      (row.time_slot as TimeSlot) ||
      (row.timeSlot as TimeSlot) ||
      'Morning',
    scheduleTime: String(
      row.schedule_time ?? row.scheduleTime ?? ''
    ),
    durationMinutes: Number(
      row.duration_minutes ?? row.durationMinutes ?? 60
    ),
    priceUsd: Number(row.price_usd ?? row.priceUsd ?? 20),
    spotsLeft: Number(row.spots_left ?? row.spotsLeft ?? 10),
    maxCapacity: Number(
      row.max_capacity ?? row.maxCapacity ?? 15
    ),
    coverUrl: String(row.cover_url ?? row.coverUrl ?? ''),
    featured: Boolean(row.featured ?? false),
  };
}

function ClassesDirectoryContent() {
  const { t, pick } = useLanguage();
  const cp = t.classesPage;
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const preselectedSlug = searchParams.get('class');

  const [classes, setClasses] = useState<YogaClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [filters, setFilters] = useState<ClassFilterState>({
    ...DEFAULT_FILTERS,
    query: initialQuery,
  });

  const [sortBy, setSortBy] =
    useState<ClassSortOption>('featured');

  // Cards and Table views.
  const [viewMode, setViewMode] =
    useState<'cards' | 'table'>('cards');

  const [selectedClass, setSelectedClass] =
    useState<YogaClass | null>(null);

  // Pagination and card transition.
  const [currentPage, setCurrentPage] = useState(1);
  const [flipState, setFlipState] = useState<
    'idle' | 'flip-out' | 'flip-in'
  >('idle');

  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      query: initialQuery,
    }));
    setCurrentPage(1);
  }, [initialQuery]);

  useEffect(() => {
    let active = true;

    async function loadClasses() {
      setLoading(true);
      setDbError(null);

      try {
        const supabase = getSupabaseBrowserClient();

        const { data, error } = await supabase
          .from('classes')
          .select('*')
          .order('featured', { ascending: false });

        if (!active) return;

        if (error) {
          setDbError(error.message);
          setClasses([]);
          return;
        }

        const mapped = (data ?? []).map((row) =>
          mapClassRow(row as Record<string, unknown>)
        );

        setClasses(mapped);
        setCurrentPage(1);

        if (preselectedSlug) {
          const matched =
            mapped.find(
              (item) => item.slug === preselectedSlug
            ) ?? null;

          setSelectedClass(matched);
        }
      } catch (err) {
        if (!active) return;

        setDbError(
          err instanceof Error
            ? err.message
            : 'Failed to load classes'
        );

        setClasses([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadClasses();

    return () => {
      active = false;
    };
  }, [preselectedSlug]);

  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          classes
            .map((item) => item.city)
            .filter(Boolean)
        )
      ).sort(),
    [classes]
  );

  const filteredClasses = useMemo(() => {
    const q = filters.query.trim().toLowerCase();

    const matches = classes.filter((item) => {
      if (filters.city && item.city !== filters.city)
        return false;

      if (filters.style && item.style !== filters.style)
        return false;

      if (filters.level && item.level !== filters.level)
        return false;

      if (
        filters.timeSlot &&
        item.timeSlot !== filters.timeSlot
      )
        return false;

      if (
        filters.format &&
        item.classFormat !== filters.format
      )
        return false;

      if (item.priceUsd > filters.maxPrice)
        return false;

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
          return (
            Number(b.featured) - Number(a.featured) ||
            a.priceUsd - b.priceUsd
          );
      }
    });
  }, [classes, filters, sortBy]);

  // Pagination calculations.
  const totalPages = Math.max(
    1,
    Math.ceil(filteredClasses.length / ITEMS_PER_PAGE)
  );

  // Keep the current page valid when filtering reduces the results.
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedClasses = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;

    return filteredClasses.slice(
      start,
      start + ITEMS_PER_PAGE
    );
  }, [filteredClasses, currentPage]);

  // Navigate between pages with a flip animation in Cards view.
  const handlePageChange = (targetPage: number) => {
    const clampedPage = Math.max(
      1,
      Math.min(totalPages, targetPage)
    );

    if (clampedPage === currentPage) return;

    if (viewMode === 'table') {
      setCurrentPage(clampedPage);
      return;
    }

    setFlipState('flip-out');

    window.setTimeout(() => {
      setCurrentPage(clampedPage);
      setFlipState('flip-in');

      window.setTimeout(() => {
        setFlipState('idle');
      }, 400);
    }, 220);
  };

  // Generate compact page numbers with ellipses.
  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from(
        { length: totalPages },
        (_, index) => index + 1
      );
    }

    const pages = new Set<number>([
      1,
      totalPages,
      currentPage - 1,
      currentPage,
      currentPage + 1,
    ]);

    return Array.from(pages)
      .filter(
        (page) => page >= 1 && page <= totalPages
      )
      .sort((a, b) => a - b);
  }, [currentPage, totalPages]);

  // Card flip styles.
  const getFlipStyle = (index: number): CSSProperties => {
    const staggerMs = Math.min(index * 25, 225);

    if (flipState === 'flip-out') {
      return {
        transform:
          'perspective(1200px) rotateX(-85deg) translateY(10px)',
        opacity: 0,
        backfaceVisibility: 'hidden',
        transition: `transform 220ms cubic-bezier(0.4, 0, 1, 1) ${staggerMs}ms, opacity 200ms ease-out ${staggerMs}ms`,
      };
    }

    if (flipState === 'flip-in') {
      return {
        transform:
          'perspective(1200px) rotateX(0deg) translateY(0px)',
        opacity: 1,
        backfaceVisibility: 'hidden',
        transition: `transform 360ms cubic-bezier(0.22, 1, 0.36, 1) ${staggerMs}ms, opacity 260ms ease-in ${staggerMs}ms`,
      };
    }

    return {
      transform:
        'perspective(1200px) rotateX(0deg) translateY(0px)',
      opacity: 1,
      backfaceVisibility: 'hidden',
      transition:
        'transform 260ms ease, opacity 220ms ease',
    };
  };

  const resetFilters = () => {
    setFilters({
      ...DEFAULT_FILTERS,
      query: initialQuery,
    });
    setCurrentPage(1);
  };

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

        <p className="mt-2 max-w-2xl text-sm text-[#635447] sm:text-base">
          {cp.subtitle}
        </p>
      </div>

      {/* Database Error */}
      {dbError && (
        <div className="mb-6 rounded-2xl border border-[#B85D43]/40 bg-[#B85D43]/10 px-4 py-3 text-xs font-medium text-[#B85D43]">
          Database query error: {dbError}
        </div>
      )}

      {/* Filters & Sorting Bar */}
      <ClassFilters
        filters={filters}
        onChange={(newFilters) => {
          setFilters(newFilters);
          setCurrentPage(1);
        }}
        onReset={resetFilters}
        cities={cities}
        sortBy={sortBy}
        onSortChange={(newSort) => {
          setSortBy(newSort);
          setCurrentPage(1);
        }}
        resultCount={filteredClasses.length}
        viewMode={viewMode}
        onViewModeChange={(mode) => {
          if (mode === 'cards' || mode === 'table') {
            setViewMode(mode);
          }
        }}
      />

      {/* Directory Content */}
      <div className="mt-8">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-64 animate-pulse rounded-2xl border border-[#DFD5C3] bg-white/70 p-5"
              />
            ))}
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="rounded-2xl border border-[#DFD5C3] bg-white px-6 py-16 text-center">
            <h3 className="text-lg font-bold text-[#2B2118]">
              {cp.emptyTitle}
            </h3>

            <p className="mt-1 text-sm text-[#635447]">
              {cp.emptySub}
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
            >
              {cp.resetFilters}
            </button>
          </div>
        ) : viewMode === 'cards' ? (
          <div
            className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            style={{ perspective: '1200px' }}
          >
            {paginatedClasses.map((item, index) => (
              <div
                key={`${currentPage}-${item.id}`}
                style={getFlipStyle(index)}
                onClick={() => setSelectedClass(item)}
                className="cursor-pointer"
              >
                <ClassCard yogaClass={item} />
              </div>
            ))}
          </div>
        ) : (
          <ClassTable
            classes={paginatedClasses}
            onSelectClass={setSelectedClass}
          />
        )}
      </div>

      {/* Pagination */}
      {!loading && filteredClasses.length > 0 && totalPages > 1 && (
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#DFD5C3] pt-6 sm:flex-row">

          {/* Results information */}
          <p className="text-xs text-[#635447]">
            Showing{' '}
            <span className="font-semibold text-[#2B2118]">
              {(currentPage - 1) * ITEMS_PER_PAGE + 1}
            </span>
            {' '}–{' '}
            <span className="font-semibold text-[#2B2118]">
              {Math.min(
                currentPage * ITEMS_PER_PAGE,
                filteredClasses.length
              )}
            </span>
            {' '}of{' '}
            <span className="font-semibold text-[#2B2118]">
              {filteredClasses.length}
            </span>
            {' '}classes
          </p>

          {/* Page navigation */}
          <nav
            aria-label="Class pagination"
            className="flex flex-wrap items-center justify-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-2 text-xs font-semibold text-[#635447] transition hover:border-[#A8762E] hover:text-[#8C5F20] disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Prev
            </button>

            {pageNumbers.map((page, index) => {
              const previousPage = pageNumbers[index - 1];

              const showEllipsis =
                previousPage !== undefined &&
                page - previousPage > 1;

              return (
                <div
                  key={page}
                  className="flex items-center gap-1.5"
                >
                  {showEllipsis && (
                    <span className="px-1 text-xs text-[#8A7B6D]">
                      ...
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handlePageChange(page)}
                    aria-label={`Go to page ${page}`}
                    aria-current={
                      currentPage === page ? 'page' : undefined
                    }
                    className={`h-9 min-w-9 rounded-xl border px-3 text-xs font-semibold transition ${
                      currentPage === page
                        ? 'border-[#A8762E] bg-[#A8762E] text-white shadow-sm'
                        : 'border-[#DFD5C3] bg-white text-[#635447] hover:border-[#A8762E] hover:text-[#8C5F20]'
                    }`}
                  >
                    {page}
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-2 text-xs font-semibold text-[#635447] transition hover:border-[#A8762E] hover:text-[#8C5F20] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next →
            </button>
          </nav>
        </div>
      )}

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
                aria-label="Close class details"
                className="absolute right-4 top-4 rounded-xl bg-[#2B2118]/85 px-3 py-1 text-xs font-bold text-white"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#8C5F20]">
                <span className="rounded-md bg-[#F5ECDD] px-2.5 py-0.5">
                  {selectedClass.style}
                </span>

                <span>· {selectedClass.level}</span>
                <span>· {selectedClass.classFormat}</span>
              </div>

              <h3 className="mt-2 text-2xl font-bold text-[#2B2118]">
                {pick(selectedClass.title)}
              </h3>

              <p className="mt-1 text-xs text-[#635447]">
                {selectedClass.teacherName} ·{' '}
                {selectedClass.studioName},{' '}
                {selectedClass.district},{' '}
                {selectedClass.city}
              </p>

              <p className="mt-4 text-sm leading-relaxed text-[#2B2118]">
                {pick(selectedClass.description)}
              </p>

              <div className="mt-4 rounded-2xl border border-[#DFD5C3] bg-white p-3.5 text-xs text-[#635447]">
                <div className="flex justify-between">
                  <span>
                    <strong className="text-[#2B2118]">
                      {cp.table.schedule}:
                    </strong>{' '}
                    {selectedClass.scheduleDay} ·{' '}
                    {selectedClass.scheduleTime} (
                    {selectedClass.durationMinutes}{' '}
                    {t.cards.mins})
                  </span>

                  <span className="font-semibold text-[#8C5F20]">
                    {selectedClass.spotsLeft}{' '}
                    {t.cards.spotsLeft}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <div>
                  <span className="text-2xl font-bold text-[#2B2118]">
                    ${selectedClass.priceUsd}
                  </span>

                  <span className="text-xs text-[#635447]">
                    {' '}{t.cards.perSession}
                  </span>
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
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-[#635447]">
          Loading Classes...
        </div>
      }
    >
      <ClassesDirectoryContent />
    </Suspense>
  );
}
