
'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import {
  CertificationLevel,
  ClassFormat,
  Locale,
  LocalizedText,
  Teacher,
  TimeSlot,
} from '@/lib/types';
import { TeacherCard } from '@/components/cards/TeacherCard';
import {
  YogiFilters,
  YogiFilterState,
  YogiSortOption,
} from '@/components/yogis/YogiFilters';
import { YogiTable } from '@/components/yogis/YogiTable';

const ITEMS_PER_PAGE = 12;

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

function mapTeacherRow(row: Record<string, unknown>): Teacher {
  const slug = String(row.slug ?? row.id ?? '');

  return {
    id: String(row.id ?? slug),
    slug,
    name: String(row.name ?? 'Instructor'),
    avatarUrl: String(row.avatar_url ?? row.avatarUrl ?? ''),
    city: String(row.city ?? ''),
    district: String(row.district ?? ''),
    country: String(row.country ?? ''),
    lat: Number(row.lat ?? 0),
    lng: Number(row.lng ?? 0),
    specialties: Array.isArray(row.specialties)
      ? (row.specialties as string[])
      : [],
    languages: Array.isArray(row.languages)
      ? (row.languages as Locale[])
      : ['en'],
    availability: Array.isArray(row.availability)
      ? (row.availability as TimeSlot[])
      : [],
    classFormats: Array.isArray(row.class_formats)
      ? (row.class_formats as ClassFormat[])
      : Array.isArray(row.classFormats)
        ? (row.classFormats as ClassFormat[])
        : ['In-Person'],
    certification:
      (row.certification as CertificationLevel) || 'RYT-200',
    yearsExperience: Number(
      row.years_experience ?? row.yearsExperience ?? 3
    ),
    rating: Number(row.rating ?? 5),
    reviewCount: Number(
      row.review_count ?? row.reviewCount ?? 0
    ),
    hourlyRateUsd: Number(
      row.hourly_rate_usd ?? row.hourlyRateUsd ?? 40
    ),
    bio: toLocalizedText(
      row.bio as Partial<LocalizedText> | string | null,
      ''
    ),
    featured: Boolean(row.featured ?? false),
  };
}

function YogisDirectoryContent() {
  const { t, pick } = useLanguage();
  const yp = t.yogisPage;

  const searchParams = useSearchParams();
  const preselectedSlug = searchParams.get('teacher');

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [filters, setFilters] =
    useState<YogiFilterState>(INITIAL_FILTERS);

  const [sortBy, setSortBy] =
    useState<YogiSortOption>('featured');

  const [viewMode, setViewMode] =
    useState<'cards' | 'table'>('cards');

  const [selectedTeacher, setSelectedTeacher] =
    useState<Teacher | null>(null);

  const [currentPage, setCurrentPage] = useState(1);

  // Load teachers from Supabase
  useEffect(() => {
    let active = true;

    async function loadTeachers() {
      setLoading(true);
      setDbError(null);

      try {
        const supabase = getSupabaseBrowserClient();

        const { data, error } = await supabase
          .from('teachers')
          .select('*')
          .order('featured', { ascending: false });

        if (!active) return;

        if (error) {
          setDbError(error.message);
          setTeachers([]);
          return;
        }

        const mapped = (data ?? []).map((row) =>
          mapTeacherRow(row as Record<string, unknown>)
        );

        setTeachers(mapped);

        if (preselectedSlug) {
          const matched =
            mapped.find(
              (item) => item.slug === preselectedSlug
            ) ?? null;

          setSelectedTeacher(matched);
        }
      } catch (err) {
        if (!active) return;

        setDbError(
          err instanceof Error
            ? err.message
            : 'Failed to load teachers'
        );

        setTeachers([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTeachers();

    return () => {
      active = false;
    };
  }, [preselectedSlug]);

  // Available cities
  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          teachers
            .map((item) => item.city)
            .filter(Boolean)
        )
      ).sort(),
    [teachers]
  );

  // Available specialties
  const styles = useMemo(
    () =>
      Array.from(
        new Set(
          teachers
            .flatMap((item) => item.specialties)
            .filter(Boolean)
        )
      ).sort(),
    [teachers]
  );

  // Filter and sort teachers
  const filteredTeachers = useMemo(() => {
    const q = filters.query.trim().toLowerCase();

    const matches = teachers.filter((teacher) => {
      if (filters.city && teacher.city !== filters.city)
        return false;

      if (
        filters.style &&
        !teacher.specialties.includes(filters.style)
      )
        return false;

      if (
        filters.schedule &&
        !teacher.availability.includes(filters.schedule)
      )
        return false;

      if (
        filters.format &&
        !teacher.classFormats.includes(filters.format)
      )
        return false;

      if (
        filters.language &&
        !teacher.languages.includes(filters.language)
      )
        return false;

      if (
        filters.certification &&
        teacher.certification !== filters.certification
      )
        return false;

      if (teacher.hourlyRateUsd > filters.maxRate)
        return false;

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
          return (
            Number(b.featured) - Number(a.featured) ||
            b.rating - a.rating
          );
      }
    });
  }, [teachers, filters, sortBy]);

  // Reset pagination when filters or sorting change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters, sortBy, viewMode]);

  // Pagination calculations
  const totalPages = Math.ceil(
    filteredTeachers.length / ITEMS_PER_PAGE
  );

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

  const endIndex = Math.min(
    startIndex + ITEMS_PER_PAGE,
    filteredTeachers.length
  );

  const paginatedTeachers = filteredTeachers.slice(
    startIndex,
    endIndex
  );

  // Change page
  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return;

    setCurrentPage(page);

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const pageNumbers = Array.from(
    { length: totalPages },
    (_, index) => index + 1
  );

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

        <p className="mt-2 max-w-2xl text-sm text-[#635447] sm:text-base">
          {yp.subtitle}
        </p>
      </div>

      {/* Database Error */}
      {dbError && (
        <div className="mb-6 rounded-2xl border border-[#B85D43]/40 bg-[#B85D43]/10 px-4 py-3 text-xs font-medium text-[#B85D43]">
          Database query error: {dbError}
        </div>
      )}

      {/* Filters, Sorting and View Selection */}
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
        ) : filteredTeachers.length === 0 ? (
          <div className="rounded-2xl border border-[#DFD5C3] bg-white px-6 py-16 text-center">
            <h3 className="text-lg font-bold text-[#2B2118]">
              {yp.emptyTitle}
            </h3>

            <p className="mt-1 text-sm text-[#635447]">
              {yp.emptySub}
            </p>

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
            {paginatedTeachers.map((teacher) => (
              <div
                key={teacher.id}
                onClick={() => setSelectedTeacher(teacher)}
                className="cursor-pointer"
              >
                <TeacherCard teacher={teacher} />
              </div>
            ))}
          </div>
        ) : (
          <YogiTable
            teachers={paginatedTeachers}
            onSelectTeacher={setSelectedTeacher}
          />
        )}
      </div>

      {/* Pagination */}
      {!loading && filteredTeachers.length > 0 && (
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#DFD5C3] pt-6 sm:flex-row">

          {/* Results Count */}
          <p className="text-xs text-[#635447]">
            {yp.showing}{' '}
            <strong className="font-bold text-[#2B2118]">
              {startIndex + 1}
            </strong>
            {' – '}
            <strong className="font-bold text-[#2B2118]">
              {endIndex}
            </strong>
            {' '}{yp.of}{' '}
            <strong className="font-bold text-[#2B2118]">
              {filteredTeachers.length}
            </strong>
            {' '}{yp.teachers}
          </p>

          {/* Page Buttons */}
          {totalPages > 1 && (
            <nav
              aria-label={yp.paginationLabel}
              className="flex flex-wrap items-center justify-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold text-[#635447] transition hover:border-[#A8762E] hover:text-[#8C5F20] disabled:cursor-not-allowed disabled:opacity-40"
              >
                ← {yp.previous}
              </button>

              {pageNumbers.map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => handlePageChange(page)}
                  aria-current={
                    currentPage === page ? 'page' : undefined
                  }
                  aria-label={`${yp.page} ${page}`}
                  className={`h-9 min-w-9 rounded-xl border px-3 text-xs font-semibold transition ${
                    currentPage === page
                      ? 'border-[#A8762E] bg-[#A8762E] text-white'
                      : 'border-[#DFD5C3] bg-white text-[#635447] hover:border-[#A8762E] hover:text-[#8C5F20]'
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold text-[#635447] transition hover:border-[#A8762E] hover:text-[#8C5F20] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {yp.next} →
              </button>
            </nav>
          )}
        </div>
      )}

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
                  <h3 className="text-xl font-bold text-[#2B2118]">
                    {selectedTeacher.name}
                  </h3>

                  <p className="text-xs text-[#635447]">
                    {selectedTeacher.district},{' '}
                    {selectedTeacher.city},{' '}
                    {selectedTeacher.country}
                  </p>

                  <p className="mt-1 text-xs font-semibold text-[#8C5F20]">
                    {selectedTeacher.certification} ·{' '}
                    {selectedTeacher.yearsExperience}{' '}
                    {yp.yrsExp} · ★{' '}
                    {selectedTeacher.rating.toFixed(1)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                aria-label={yp.closeProfile}
                className="rounded-lg border border-[#DFD5C3] bg-white px-2.5 py-1 text-xs font-bold text-[#2B2118]"
              >
                ✕
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#2B2118]">
              {pick(selectedTeacher.bio)}
            </p>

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
                <strong className="text-[#2B2118]">
                  {yp.table.schedule}:
                </strong>{' '}
                {selectedTeacher.availability
                  .map((slot) => yp.scheduleLabels[slot])
                  .join(', ')}{' '}
                (
                {selectedTeacher.classFormats
                  .map((fmt) => yp.formatLabels[fmt])
                  .join(' · ')}
                )
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <div>
                <span className="text-xl font-bold text-[#2B2118]">
                  ${selectedTeacher.hourlyRateUsd}
                </span>

                <span className="text-xs text-[#635447]">
                  {' '}{t.cards.perHour}
                </span>
              </div>

              <Link
                href={`/yogis/${selectedTeacher.slug}`}
                className="rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
              >
                {yp.viewProfile} →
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
    <Suspense
      fallback={
        <div className="p-12 text-center text-sm text-[#635447]">
          Loading Yogis...
        </div>
      }
    >
      <YogisDirectoryContent />
    </Suspense>
  );
}
