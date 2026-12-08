
'use client';

import { CSSProperties, useEffect, useMemo, useState } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';

export interface YogaRetreat {
  id: number;
  title: string;
  location: string;
  dateRange: string;
  description: string;
  price: number;
  currency: string;
  pricePeriod: string;
  hostBadge: string | null;
  hostName: string;
  interestedCount: number;
  rating: number;
  reviewsCount: number;
  features: string[];
  originalUrl: string | null;
  affiliateUrl: string | null;
  additionalDetails: Record<string, unknown>;
  source: string;
  imageUrl: string;
}

type SortOption =
  | 'featured'
  | 'locationAsc'
  | 'ratingDesc'
  | 'reviewsDesc'
  | 'popularDesc'
  | 'priceAsc'
  | 'priceDesc';

type ViewMode = 'cards' | 'table';

const ITEMS_PER_PAGE = 12;

const FALLBACK_IMAGE =
  'https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=1200';

function normalizeFeatureKey(label: string): string {
  return label.trim().toLowerCase().replace(/\s+/g, ' ');
}

function dedupeFeatures(rawFeatures: unknown): string[] {
  if (!Array.isArray(rawFeatures)) return [];

  const seenKeys = new Set<string>();
  const result: string[] = [];

  for (const item of rawFeatures) {
    const label = String(item ?? '').trim();
    if (!label) continue;

    const normalized = normalizeFeatureKey(label);
    const dedupeKey =
      normalized === 'free cancellation' ? 'free_cancellation' : normalized;

    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);
    result.push(label);
  }

  return result;
}

function mapRetreatRow(row: Record<string, unknown>): YogaRetreat {
  const additionalDetails =
    row.additional_details && typeof row.additional_details === 'object'
      ? (row.additional_details as Record<string, unknown>)
      : {};

  return {
    id: Number(row.id ?? 0),
    title: String(row.title ?? 'Yoga Retreat'),
    location: String(row.location ?? '').trim(),
    dateRange: String(row.date_range ?? ''),
    description: String(row.description ?? ''),
    price: Number(row.price ?? 0),
    currency: String(row.currency ?? 'USD'),
    pricePeriod: String(row.price_period ?? 'total'),
    hostBadge: row.host_badge ? String(row.host_badge) : null,
    hostName: String(row.host_name ?? ''),
    interestedCount: Number(row.interested_count ?? 0),
    rating: Number(row.rating ?? 0),
    reviewsCount: Number(row.reviews_count ?? 0),
    features: dedupeFeatures(row.features),
    originalUrl: row.original_url ? String(row.original_url) : null,
    affiliateUrl: row.affiliate_url ? String(row.affiliate_url) : null,
    additionalDetails,
    source: String(row.source ?? 'BookRetreats'),
    imageUrl: row.image_url ? String(row.image_url) : FALLBACK_IMAGE,
  };
}

function getBookingHref(retreat: YogaRetreat): string {
  return retreat.affiliateUrl || retreat.originalUrl || '#';
}

function formatPrice(retreat: YogaRetreat): string {
  if (!(retreat.price > 0)) return '';
  const prefix = retreat.currency === 'USD' ? '$' : `${retreat.currency} `;
  return `${prefix}${retreat.price.toLocaleString()}`;
}

export default function RetreatsPage() {
  const { t } = useLanguage();

  const rp = t.retreatsPage as typeof t.retreatsPage & {
    viewModes?: { cards: string; table: string };
    sortOptions: typeof t.retreatsPage.sortOptions & {
      locationAsc?: string;
    };
    showing?: string;
    of?: string;
    retreats?: string;
    previous?: string;
    next?: string;
    paginationLabel?: string;
  };

  const translateFeature = (feature: string): string => {
    const labels = rp.featureLabels ?? {};
    if (labels[feature]) return labels[feature];

    const norm = normalizeFeatureKey(feature);

    for (const [key, value] of Object.entries(labels)) {
      if (normalizeFeatureKey(key) === norm) return value;
    }

    return feature;
  };

  const [retreats, setRetreats] = useState<YogaRetreat[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<string>('All');
  const [selectedFeature, setSelectedFeature] = useState<string>('All');
  const [minRating, setMinRating] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(5000);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [flipState, setFlipState] = useState<
    'idle' | 'flip-out' | 'flip-in'
  >('idle');

  const [activeRetreat, setActiveRetreat] =
    useState<YogaRetreat | null>(null);

  useEffect(() => {
    let active = true;

    async function loadRetreats() {
      setLoading(true);
      setDbError(null);

      try {
        const supabase = getSupabaseBrowserClient();

        const { data, error } = await supabase
          .from('retreats')
          .select('*')
          .order('location', {
            ascending: true,
            nullsFirst: false,
          });

        if (!active) return;

        if (error) {
          setDbError(error.message);
          setRetreats([]);
          return;
        }

        const mapped = (data ?? []).map((row) =>
          mapRetreatRow(row as Record<string, unknown>)
        );

        setRetreats(mapped);

        const highestPrice = mapped.reduce(
          (acc, item) => (item.price > acc ? item.price : acc),
          0
        );

        if (highestPrice > 0) {
          setMaxPrice(Math.ceil(highestPrice / 100) * 100);
        }
      } catch (err) {
        if (!active) return;

        setDbError(
          err instanceof Error ? err.message : rp.loadError
        );

        setRetreats([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRetreats();

    return () => {
      active = false;
    };
  }, [rp.loadError]);

  const priceCeiling = useMemo(() => {
    const highest = retreats.reduce(
      (acc, item) => (item.price > acc ? item.price : acc),
      0
    );

    return highest > 0
      ? Math.ceil(highest / 100) * 100
      : 5000;
  }, [retreats]);

  const locations = useMemo(
    () =>
      Array.from(
        new Set(
          retreats
            .map((item) => item.location.trim())
            .filter(Boolean)
        )
      ).sort((a, b) => a.localeCompare(b)),
    [retreats]
  );

  const topFeatures = useMemo(() => {
    const counts = new Map<string, number>();

    for (const retreat of retreats) {
      for (const feature of retreat.features) {
        counts.set(
          feature,
          (counts.get(feature) ?? 0) + 1
        );
      }
    }

    return Array.from(counts.entries())
      .sort(
        (a, b) =>
          b[1] - a[1] || a[0].localeCompare(b[0])
      )
      .slice(0, 12)
      .map(([feature]) => feature);
  }, [retreats]);

  const filteredRetreats = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = retreats.filter((item) => {
      if (
        selectedLocation !== 'All' &&
        item.location.toLowerCase() !==
          selectedLocation.toLowerCase()
      ) {
        return false;
      }

      if (
        selectedFeature !== 'All' &&
        !item.features.some(
          (feature) =>
            normalizeFeatureKey(feature) ===
            normalizeFeatureKey(selectedFeature)
        )
      ) {
        return false;
      }

      if (minRating > 0 && item.rating < minRating) {
        return false;
      }

      if (item.price > 0 && item.price > maxPrice) {
        return false;
      }

      if (query) {
        const haystack = [
          item.title,
          item.location,
          item.dateRange,
          item.description,
          item.hostName,
          item.hostBadge ?? '',
          ...item.features,
        ]
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'locationAsc':
          return (
            a.location.localeCompare(b.location) ||
            b.rating - a.rating ||
            a.title.localeCompare(b.title)
          );

        case 'ratingDesc':
          return (
            b.rating - a.rating ||
            b.reviewsCount - a.reviewsCount
          );

        case 'reviewsDesc':
          return (
            b.reviewsCount - a.reviewsCount ||
            b.rating - a.rating
          );

        case 'popularDesc':
          return (
            b.interestedCount - a.interestedCount ||
            b.rating - a.rating
          );

        case 'priceAsc':
          return (
            (a.price || Number.MAX_SAFE_INTEGER) -
            (b.price || Number.MAX_SAFE_INTEGER)
          );

        case 'priceDesc':
          return b.price - a.price;

        case 'featured':
        default:
          return (
            b.rating * 10 +
            Math.log10(b.reviewsCount + 1) * 5 +
            Math.log10(b.interestedCount + 1) * 3 -
            (a.rating * 10 +
              Math.log10(a.reviewsCount + 1) * 5 +
              Math.log10(a.interestedCount + 1) * 3)
          );
      }
    });
  }, [
    retreats,
    searchQuery,
    selectedLocation,
    selectedFeature,
    minRating,
    maxPrice,
    sortBy,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRetreats.length / ITEMS_PER_PAGE)
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedRetreats = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;

    return filteredRetreats.slice(
      start,
      start + ITEMS_PER_PAGE
    );
  }, [filteredRetreats, currentPage]);

  const handlePageChange = (targetPage: number) => {
    const clamped = Math.max(
      1,
      Math.min(totalPages, targetPage)
    );

    if (clamped === currentPage) return;

    if (viewMode !== 'cards') {
      setCurrentPage(clamped);
      return;
    }

    setFlipState('flip-out');

    window.setTimeout(() => {
      setCurrentPage(clamped);
      setFlipState('flip-in');

      window.setTimeout(() => {
        setFlipState('idle');
      }, 360);
    }, 220);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedLocation('All');
    setSelectedFeature('All');
    setMinRating(0);
    setMaxPrice(priceCeiling);
    setSortBy('featured');
    setCurrentPage(1);
  };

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
      .filter((page) => page >= 1 && page <= totalPages)
      .sort((a, b) => a - b);
  }, [currentPage, totalPages]);

  const countText = rp.resultsCount
    .replace('{count}', String(filteredRetreats.length))
    .replace('{total}', String(retreats.length));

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
      transition: 'transform 260ms ease, opacity 220ms ease',
    };
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-2xl">
        <span className="inline-block rounded-full bg-[#F5ECDD] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
          {rp.eyebrow}
        </span>

        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#2B2118] sm:text-4xl">
          {rp.title}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-[#635447] sm:text-base">
          {rp.subtitle}
        </p>
      </div>

      {/* Affiliate Disclosure */}
      <div className="mt-6 rounded-2xl border border-[#DFD5C3] bg-[#F5ECDD]/50 px-4 py-3 text-xs text-[#635447]">
        {rp.disclosure}
      </div>

      {dbError && (
        <div className="mt-6 rounded-2xl border border-[#B85D43]/40 bg-[#B85D43]/10 px-4 py-3 text-xs font-medium text-[#B85D43]">
          {rp.dbErrorPrefix}: {dbError}
        </div>
      )}

      {/* Filter & Sort Controls */}
      <div className="mt-8 rounded-3xl border border-[#DFD5C3] bg-white p-5 shadow-xs sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
          {/* Search Input */}
          <div className="lg:col-span-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={rp.searchPlaceholder}
              aria-label={rp.searchPlaceholder}
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2 text-sm text-[#2B2118] placeholder:text-[#635447]/60 focus:border-[#A8762E] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Location Select */}
          <div className="lg:col-span-3">
            <select
              aria-label={rp.locationLabel}
              value={selectedLocation}
              onChange={(e) => {
                setSelectedLocation(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
            >
              <option value="All">{rp.allLocations}</option>
              {locations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
          </div>

          {/* Minimum Rating Select */}
          <div className="lg:col-span-2">
            <select
              aria-label={rp.minRatingLabel}
              value={minRating}
              onChange={(e) => {
                setMinRating(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
            >
              <option value={0}>{rp.anyRating}</option>
              <option value={4.9}>★ 4.9+</option>
              <option value={4.8}>★ 4.8+</option>
              <option value={4.5}>★ 4.5+</option>
              <option value={4.0}>★ 4.0+</option>
            </select>
          </div>

          {/* Sort Select */}
          <div className="flex items-center gap-2 lg:col-span-3">
            <label
              htmlFor="retreat-sort"
              className="whitespace-nowrap text-xs font-semibold text-[#635447]"
            >
              {rp.sortLabel}:
            </label>

            <select
              id="retreat-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
            >
              <option value="featured">
                {rp.sortOptions.featured}
              </option>
              <option value="locationAsc">
                {rp.sortOptions.locationAsc ?? 'Location: A–Z'}
              </option>
              <option value="ratingDesc">
                {rp.sortOptions.ratingDesc}
              </option>
              <option value="reviewsDesc">
                {rp.sortOptions.reviewsDesc}
              </option>
              <option value="popularDesc">
                {rp.sortOptions.popularDesc}
              </option>
              <option value="priceAsc">
                {rp.sortOptions.priceAsc}
              </option>
              <option value="priceDesc">
                {rp.sortOptions.priceDesc}
              </option>
            </select>
          </div>
        </div>

        {/* Feature Filter Pills */}
        {topFeatures.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedFeature('All');
                setCurrentPage(1);
              }}
              aria-pressed={selectedFeature === 'All'}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedFeature === 'All'
                  ? 'bg-[#2B2118] text-[#F7F3EB]'
                  : 'bg-[#F7F3EB] text-[#635447] hover:bg-[#EDE6D8]'
              }`}
            >
              {rp.allFeatures}
            </button>

            {topFeatures.map((feature) => (
              <button
                key={feature}
                type="button"
                onClick={() => {
                  setSelectedFeature(feature);
                  setCurrentPage(1);
                }}
                aria-pressed={selectedFeature === feature}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedFeature === feature
                    ? 'bg-[#A8762E] text-white'
                    : 'bg-[#F7F3EB] text-[#635447] hover:bg-[#EDE6D8]'
                }`}
              >
                {translateFeature(feature)}
              </button>
            ))}
          </div>
        )}

        {/* Max Price Slider & Results Counter */}
        <div className="mt-5 flex flex-col gap-3 border-t border-[#DFD5C3]/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="retreat-max-price"
              className="text-xs font-semibold text-[#2B2118]"
            >
              {rp.maxPriceLabel}: ${maxPrice.toLocaleString()}
            </label>

            <input
              id="retreat-max-price"
              type="range"
              min={100}
              max={priceCeiling}
              step={50}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="h-2 w-40 cursor-pointer accent-[#A8762E] sm:w-52"
            />

            {(searchQuery ||
              selectedLocation !== 'All' ||
              selectedFeature !== 'All' ||
              minRating > 0 ||
              maxPrice < priceCeiling) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#8C5F20] hover:underline"
              >
                {rp.resetBtn}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <span className="text-xs font-medium text-[#635447]">
              {countText}
            </span>

            {filteredRetreats.length > 0 && (
              <span className="rounded-md bg-[#F5ECDD] px-2 py-0.5 text-xs font-semibold text-[#8C5F20]">
                {currentPage} / {totalPages}
              </span>
            )}

            {/* View Mode Selector */}
            <div
              role="group"
              aria-label="Retreat display mode"
              className="inline-flex shrink-0 rounded-xl border border-[#DFD5C3] bg-[#F7F3EB] p-1"
            >
              {(['cards', 'table'] as ViewMode[]).map((mode) => {
                const active = viewMode === mode;

                const label =
                  mode === 'cards'
                    ? rp.viewModes?.cards ?? 'Cards'
                    : rp.viewModes?.table ?? 'Table';

                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setViewMode(mode)}
                    aria-pressed={active}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#2B2118] text-[#F7F3EB] shadow-sm'
                        : 'text-[#635447] hover:bg-white hover:text-[#2B2118]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Retreats Content */}
      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-96 animate-pulse rounded-2xl border border-[#DFD5C3] bg-white/70 p-5"
            />
          ))}
        </div>
      ) : filteredRetreats.length > 0 ? (
        <>
          {/* Cards View */}
          {viewMode === 'cards' && (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {paginatedRetreats.map((retreat, idx) => {
                const bookingHref = getBookingHref(retreat);

                return (
                  <article
                    key={`${currentPage}-${retreat.id}`}
                    style={getFlipStyle(idx)}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DFD5C3] bg-white shadow-sm hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div>
                      <div
                        onClick={() => setActiveRetreat(retreat)}
                        className="relative aspect-16/10 w-full cursor-pointer overflow-hidden bg-[#EDE6D8]"
                      >
                        <img
                          src={retreat.imageUrl}
                          alt={retreat.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />

                        {retreat.hostBadge && (
                          <span className="absolute left-3 top-3 rounded-full bg-[#A8762E] px-3 py-1 text-xs font-semibold text-white shadow-xs">
                            {retreat.hostBadge}
                          </span>
                        )}

                        {retreat.interestedCount > 0 && (
                          <span className="absolute bottom-3 right-3 rounded-full bg-[#2B2118]/80 px-2.5 py-1 text-[11px] font-medium text-[#F7F3EB] backdrop-blur-xs">
                            ♥ {retreat.interestedCount} {rp.interestedLabel}
                          </span>
                        )}
                      </div>

                      <div className="p-5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              if (retreat.location) {
                                setSelectedLocation(retreat.location);
                                setCurrentPage(1);
                              }
                            }}
                            className="truncate text-left font-semibold uppercase tracking-wider text-[#8C5F20] hover:underline"
                          >
                            {retreat.location || retreat.source}
                          </button>

                          {retreat.rating > 0 && (
                            <span className="shrink-0 font-semibold text-[#2B2118]">
                              ★ {retreat.rating.toFixed(1)}{' '}
                              <span className="font-normal text-[#635447]">
                                ({retreat.reviewsCount})
                              </span>
                            </span>
                          )}
                        </div>

                        <h3
                          onClick={() => setActiveRetreat(retreat)}
                          className="mt-1.5 line-clamp-2 cursor-pointer text-lg font-semibold text-[#2B2118] transition group-hover:text-[#8C5F20]"
                        >
                          {retreat.title}
                        </h3>

                        {(retreat.dateRange || retreat.hostName) && (
                          <p className="mt-1 text-xs text-[#635447]">
                            {retreat.dateRange}
                            {retreat.dateRange && retreat.hostName
                              ? ' · '
                              : ''}
                            {retreat.hostName}
                          </p>
                        )}

                        {retreat.description && (
                          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#635447]">
                            {retreat.description}
                          </p>
                        )}

                        {retreat.features.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {retreat.features.slice(0, 3).map((feature) => (
                              <span
                                key={feature}
                                className="rounded-md bg-[#F5ECDD] px-2 py-0.5 text-[11px] font-medium text-[#8C5F20]"
                              >
                                {translateFeature(feature)}
                              </span>
                            ))}

                            {retreat.features.length > 3 && (
                              <span className="rounded-md bg-[#F7F3EB] px-2 py-0.5 text-[11px] font-medium text-[#635447]">
                                +{retreat.features.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[#DFD5C3]/70 px-5 py-4">
                      <div>
                        {retreat.price > 0 ? (
                          <>
                            <span className="text-lg font-bold text-[#2B2118]">
                              {formatPrice(retreat)}
                            </span>
                            <span className="block text-[11px] text-[#635447]">
                              {retreat.pricePeriod}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs font-semibold text-[#635447]">
                            {rp.viewDetails}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveRetreat(retreat)}
                          className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB] px-3 py-2 text-xs font-semibold text-[#2B2118] transition hover:border-[#A8762E]"
                        >
                          {rp.viewDetails}
                        </button>

                        <a
                          href={bookingHref}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          className="rounded-xl bg-[#A8762E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
                        >
                          {rp.bookNow} ↗
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Table View */}
          {viewMode === 'table' && (
            <div className="mt-8 overflow-x-auto rounded-3xl border border-[#DFD5C3] bg-white shadow-xs">
              <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DFD5C3] bg-[#F7F3EB] text-[11px] font-bold uppercase tracking-wider text-[#635447]">
                    <th className="px-4 py-3.5">{rp.title}</th>

                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSortBy('locationAsc');
                          setCurrentPage(1);
                        }}
                        className="font-bold uppercase tracking-wider text-[#635447] hover:text-[#2B2118]"
                      >
                        {rp.locationLabel} ↑
                      </button>
                    </th>

                    <th className="px-4 py-3.5">
                      {rp.datesLabel}
                    </th>

                    <th className="px-4 py-3.5">
                      {rp.minRatingLabel}
                    </th>

                    <th className="px-4 py-3.5">
                      {rp.maxPriceLabel}
                    </th>

                    <th className="px-4 py-3.5 text-right">
                      {rp.bookNow}
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#DFD5C3]/60">
                  {paginatedRetreats.map((retreat) => {
                    const bookingHref = getBookingHref(retreat);

                    return (
                      <tr
                        key={retreat.id}
                        className="transition hover:bg-[#F7F3EB]/50"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <img
                              src={retreat.imageUrl}
                              alt={retreat.title}
                              className="h-11 w-16 shrink-0 rounded-lg object-cover"
                            />

                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setActiveRetreat(retreat)}
                                className="line-clamp-1 text-left text-sm font-semibold text-[#2B2118] hover:text-[#8C5F20]"
                              >
                                {retreat.title}
                              </button>

                              {retreat.hostName && (
                                <p className="truncate text-[11px] text-[#635447]">
                                  {retreat.hostName}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 font-medium text-[#2B2118]">
                          {retreat.location || '—'}
                        </td>

                        <td className="px-4 py-3.5 text-[#635447]">
                          {retreat.dateRange || '—'}
                        </td>

                        <td className="px-4 py-3.5 font-semibold text-[#2B2118]">
                          {retreat.rating > 0
                            ? `★ ${retreat.rating.toFixed(1)} (${retreat.reviewsCount})`
                            : '—'}
                        </td>

                        <td className="px-4 py-3.5 font-bold text-[#2B2118]">
                          {retreat.price > 0 ? (
                            <>
                              {formatPrice(retreat)}{' '}
                              <span className="font-normal text-[11px] text-[#635447]">
                                / {retreat.pricePeriod}
                              </span>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveRetreat(retreat)}
                              className="rounded-lg border border-[#DFD5C3] bg-[#F7F3EB] px-2.5 py-1.5 text-xs font-semibold text-[#2B2118] hover:border-[#A8762E]"
                            >
                              {rp.viewDetails}
                            </button>

                            <a
                              href={bookingHref}
                              target="_blank"
                              rel="noopener noreferrer sponsored"
                              className="rounded-lg bg-[#A8762E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#8C5F20]"
                            >
                              {rp.bookNow} ↗
                            </a>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination - matching the other directory pages */}
          {totalPages > 1 && (
            <div className="mt-8 flex flex-col items-center justify-between gap-4 sm:flex-row">
              {/* Results count */}
              <p className="text-xs font-medium text-[#635447]">
                {rp.showing ?? 'Showing'}{' '}
                <span className="font-semibold text-[#2B2118]">
                  {(currentPage - 1) * ITEMS_PER_PAGE + 1}
                </span>
                {' – '}
                <span className="font-semibold text-[#2B2118]">
                  {Math.min(
                    currentPage * ITEMS_PER_PAGE,
                    filteredRetreats.length
                  )}
                </span>{' '}
                {rp.of ?? 'of'}{' '}
                <span className="font-semibold text-[#2B2118]">
                  {filteredRetreats.length}
                </span>{' '}
                {rp.retreats ?? 'retreats'}
              </p>

              {/* Page navigation */}
              <nav
                aria-label={rp.paginationLabel ?? 'Pagination'}
                className="flex flex-wrap items-center justify-center gap-2"
              >
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="rounded-xl border border-[#DFD5C3] bg-white px-4 py-2 text-xs font-semibold text-[#2B2118] transition hover:border-[#A8762E] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← {rp.previous ?? 'Previous'}
                </button>

                {pageNumbers.map((page, index) => {
                  const previousPageNumber = pageNumbers[index - 1];
                  const showEllipsis =
                    previousPageNumber !== undefined &&
                    page - previousPageNumber > 1;

                  return (
                    <span
                      key={page}
                      className="inline-flex items-center gap-2"
                    >
                      {showEllipsis && (
                        <span className="px-1 text-xs font-semibold text-[#635447]">
                          …
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handlePageChange(page)}
                        aria-current={
                          currentPage === page ? 'page' : undefined
                        }
                        className={`h-9 min-w-9 rounded-xl px-3 text-xs font-semibold transition ${
                          currentPage === page
                            ? 'bg-[#2B2118] text-[#F7F3EB]'
                            : 'border border-[#DFD5C3] bg-white text-[#2B2118] hover:border-[#A8762E]'
                        }`}
                      >
                        {page}
                      </button>
                    </span>
                  );
                })}

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="rounded-xl border border-[#DFD5C3] bg-white px-4 py-2 text-xs font-semibold text-[#2B2118] transition hover:border-[#A8762E] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {rp.next ?? 'Next'} →
                </button>
              </nav>
            </div>
          )}
        </>
      ) : (
        /* Empty State */
        <div className="mt-8 rounded-3xl border border-[#DFD5C3] bg-white p-10 text-center">
          <h3 className="text-lg font-bold text-[#2B2118]">
            {rp.emptyTitle}
          </h3>

          <p className="mt-1.5 text-sm text-[#635447]">
            {rp.emptySubtitle}
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-xl bg-[#2B2118] px-5 py-2.5 text-xs font-semibold text-[#F7F3EB] transition hover:bg-[#8C5F20]"
          >
            {rp.resetBtn}
          </button>
        </div>
      )}

      {/* Retreat Detail Modal */}
      {activeRetreat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2118]/60 p-4 backdrop-blur-xs"
          onClick={() => setActiveRetreat(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#DFD5C3] bg-[#F7F3EB] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-56 w-full bg-[#EDE6D8]">
              <img
                src={activeRetreat.imageUrl}
                alt={activeRetreat.title}
                className="h-full w-full object-cover"
              />

              <button
                type="button"
                onClick={() => setActiveRetreat(null)}
                className="absolute right-4 top-4 rounded-xl bg-[#2B2118]/85 px-3 py-1 text-xs font-bold text-white"
              >
                ✕
              </button>

              {activeRetreat.hostBadge && (
                <span className="absolute bottom-4 left-4 rounded-full bg-[#A8762E] px-3 py-1 text-xs font-semibold text-white">
                  {activeRetreat.hostBadge}
                </span>
              )}
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[#8C5F20]">
                  {activeRetreat.location}
                </span>

                {activeRetreat.rating > 0 && (
                  <span className="font-semibold text-[#2B2118]">
                    ★ {activeRetreat.rating.toFixed(1)} (
                    {activeRetreat.reviewsCount} {rp.reviewsLabel})
                  </span>
                )}
              </div>

              <h2 className="mt-2 text-2xl font-bold text-[#2B2118]">
                {activeRetreat.title}
              </h2>

              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#635447]">
                {activeRetreat.hostName && (
                  <span>
                    <strong className="text-[#2B2118]">
                      {rp.hostedBy}:
                    </strong>{' '}
                    {activeRetreat.hostName}
                  </span>
                )}

                {activeRetreat.dateRange && (
                  <span>
                    <strong className="text-[#2B2118]">
                      {rp.datesLabel}:
                    </strong>{' '}
                    {activeRetreat.dateRange}
                  </span>
                )}
              </div>

              {activeRetreat.description && (
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#2B2118]">
                  {activeRetreat.description}
                </p>
              )}

              {activeRetreat.features.length > 0 && (
                <div className="mt-5">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#8C5F20]">
                    {rp.includedFeatures}
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {activeRetreat.features.map((feature) => (
                      <span
                        key={feature}
                        className="rounded-lg bg-[#F5ECDD] px-2.5 py-1 text-xs font-medium text-[#8C5F20]"
                      >
                        {translateFeature(feature)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {Object.keys(activeRetreat.additionalDetails).length > 0 && (
                <div className="mt-5 rounded-2xl border border-[#DFD5C3] bg-white p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#8C5F20]">
                    {rp.additionalInfo}
                  </div>

                  <dl className="mt-2 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                    {Object.entries(
                      activeRetreat.additionalDetails
                    ).map(([key, value]) => (
                      <div key={key}>
                        <dt className="font-semibold capitalize text-[#2B2118]">
                          {key.replace(/_/g, ' ')}
                        </dt>

                        <dd className="text-[#635447]">
                          {typeof value === 'object'
                            ? JSON.stringify(value)
                            : String(value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#DFD5C3] pt-4">
                <div>
                  {activeRetreat.price > 0 && (
                    <>
                      <span className="text-2xl font-bold text-[#2B2118]">
                        {formatPrice(activeRetreat)}
                      </span>

                      <span className="ml-1.5 text-xs text-[#635447]">
                        ({activeRetreat.pricePeriod})
                      </span>
                    </>
                  )}
                </div>

                <a
                  href={getBookingHref(activeRetreat)}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="rounded-xl bg-[#A8762E] px-6 py-3 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
                >
                  {rp.bookNow} ↗
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
