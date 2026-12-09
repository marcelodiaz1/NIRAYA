'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { translations } from '@/lib/translations';
import { Locale } from '@/lib/types';

interface LocalizedText {
  en: string;
  'zh-TW'?: string;
  es?: string;
}

interface BlogEntry {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  content: LocalizedText;
  cover_url: string | null;
  author_name: string;
  related_product_category: string;
  related_retreat_location: string;
  tags: string[];
  reading_time_minutes: number;
  published_at: string;
}

type ViewMode = 'cards' | 'table';
type SortOption = 'newest' | 'oldest' | 'title-asc' | 'reading-asc';

const PAGE_SIZE = 12;

function getLocalized(
  field: LocalizedText | undefined,
  locale: Locale
): string {
  if (!field) return '';
  return field[locale] || field.en || '';
}

export default function BlogPage() {
  const { locale } = useLanguage();

  const copy = translations[locale]?.blogPage ?? translations.en.blogPage;

  const paginationCopy = copy as unknown as Record<
    string,
    string | undefined
  >;

  const [posts, setPosts] = useState<BlogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedLocation, setSelectedLocation] = useState('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('cards');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;

    async function loadPosts() {
      setLoading(true);

      try {
        const supabase = getSupabaseBrowserClient();

        const { data, error } = await supabase
          .from('blogs')
          .select('*')
          .eq('published', true)
          .order('published_at', { ascending: false });

        if (!active) return;

        if (error) {
          console.error('Error loading blog posts:', error.message);
          setPosts([]);
          return;
        }

        setPosts((data as BlogEntry[]) || []);
      } catch (error) {
        console.error('Error loading blog posts:', error);
        if (active) setPosts([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPosts();

    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set(
      posts
        .map((p) => p.related_product_category?.trim())
        .filter(Boolean)
    );

    return Array.from(set).sort();
  }, [posts]);

  const locations = useMemo(() => {
    const set = new Set(
      posts
        .map((p) => p.related_retreat_location?.trim())
        .filter(Boolean)
    );

    return Array.from(set).sort();
  }, [posts]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();

    const matched = posts.filter((post) => {
      const titleText = getLocalized(post.title, locale).toLowerCase();
      const excerptText = getLocalized(post.excerpt, locale).toLowerCase();
      const tagsText = (post.tags || []).join(' ').toLowerCase();

      const matchesQuery =
        !q ||
        titleText.includes(q) ||
        excerptText.includes(q) ||
        tagsText.includes(q);

      const matchesCategory =
        selectedCategory === 'ALL' ||
        post.related_product_category === selectedCategory;

      const matchesLocation =
        selectedLocation === 'ALL' ||
        post.related_retreat_location === selectedLocation;

      return matchesQuery && matchesCategory && matchesLocation;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'newest') {
        return (
          new Date(b.published_at).getTime() -
          new Date(a.published_at).getTime()
        );
      }

      if (sortBy === 'oldest') {
        return (
          new Date(a.published_at).getTime() -
          new Date(b.published_at).getTime()
        );
      }

      if (sortBy === 'title-asc') {
        return getLocalized(a.title, locale).localeCompare(
          getLocalized(b.title, locale)
        );
      }

      return (
        (a.reading_time_minutes || 5) -
        (b.reading_time_minutes || 5)
      );
    });
  }, [
    posts,
    search,
    selectedCategory,
    selectedLocation,
    sortBy,
    locale,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSorted.length / PAGE_SIZE)
  );

  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const paginatedPosts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;

    return filteredAndSorted.slice(start, start + PAGE_SIZE);
  }, [filteredAndSorted, safePage]);

  // Reset pagination when filters or sorting change.
  useEffect(() => {
    setPage(1);
  }, [search, selectedCategory, selectedLocation, sortBy]);

  // Handle page navigation.
  const handlePageChange = (targetPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, targetPage));

    if (clamped === safePage) return;

    setPage(clamped);
  };

  // Page numbers matching the Retreats page.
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
      safePage - 1,
      safePage,
      safePage + 1,
    ]);

    return Array.from(pages)
      .filter((pageNumber) => pageNumber >= 1 && pageNumber <= totalPages)
      .sort((a, b) => a - b);
  }, [safePage, totalPages]);

  const firstResult =
    filteredAndSorted.length === 0
      ? 0
      : (safePage - 1) * PAGE_SIZE + 1;

  const lastResult = Math.min(
    safePage * PAGE_SIZE,
    filteredAndSorted.length
  );

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-[#635447]">
        {copy.loading}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#F5ECDD] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
            {copy.badge}
          </span>

          <h1 className="mt-2 text-3xl font-bold text-[#2B2118]">
            {copy.heading}
          </h1>

          <p className="mt-1 text-sm text-[#635447]">
            {copy.subtitle}
          </p>
        </div>

        {/* View Mode Toggle */}
        <div
          role="group"
          aria-label="View mode"
          className="flex items-center rounded-xl border border-[#DFD5C3] bg-white p-1"
        >
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            aria-pressed={viewMode === 'cards'}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'cards'
                ? 'bg-[#A8762E] text-white'
                : 'text-[#635447] hover:text-[#2B2118]'
            }`}
          >
            {copy.viewCards}
          </button>

          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'table'
                ? 'bg-[#A8762E] text-white'
                : 'text-[#635447] hover:text-[#2B2118]'
            }`}
          >
            {copy.viewTable}
          </button>
        </div>
      </div>

      {/* Filters & Sort Bar */}
      <div className="mt-6 grid gap-3 rounded-2xl border border-[#DFD5C3] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={copy.searchPlaceholder}
          aria-label={copy.searchPlaceholder}
          className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm text-[#2B2118]"
        />

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          aria-label={copy.allCategories}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118]"
        >
          <option value="ALL">{copy.allCategories}</option>

          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={selectedLocation}
          onChange={(e) => setSelectedLocation(e.target.value)}
          aria-label={copy.allLocations}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118]"
        >
          <option value="ALL">{copy.allLocations}</option>

          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>

        <select
          aria-label={copy.sortLabel}
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118]"
        >
          <option value="newest">{copy.sortNewest}</option>
          <option value="oldest">{copy.sortOldest}</option>
          <option value="title-asc">{copy.sortTitleAsc}</option>
          <option value="reading-asc">{copy.sortReadingAsc}</option>
        </select>
      </div>

      {/* Content View */}
      {paginatedPosts.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-[#DFD5C3] bg-white p-10 text-center text-sm text-[#635447]">
          {copy.emptyState}
        </div>
      ) : viewMode === 'cards' ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {paginatedPosts.map((post) => {
            const title = getLocalized(post.title, locale);
            const excerpt = getLocalized(post.excerpt, locale);

            return (
              <article
                key={post.id}
                className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#DFD5C3] bg-white"
              >
                <div>
                  {post.cover_url && (
                    <img
                      src={post.cover_url}
                      alt={title}
                      className="h-44 w-full object-cover"
                    />
                  )}

                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#8C5F20]">
                      {post.related_product_category && (
                        <span className="rounded-full bg-[#F5ECDD] px-2.5 py-0.5">
                          {post.related_product_category}
                        </span>
                      )}

                      {post.related_retreat_location && (
                        <span className="rounded-full bg-[#EDE6D8] px-2.5 py-0.5 text-[#635447]">
                          {post.related_retreat_location}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-3 text-lg font-bold text-[#2B2118]">
                      {title}
                    </h2>

                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#635447]">
                      {excerpt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#DFD5C3]/70 px-5 py-3.5 text-xs">
                  <span className="text-[#635447]">
                    {post.reading_time_minutes || 5} {copy.minRead}
                  </span>

                  <Link
                    href={`/blog/${post.slug}`}
                    className="font-semibold text-[#2B2118] transition hover:text-[#8C5F20]"
                  >
                    {copy.readMore}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-3xl border border-[#DFD5C3] bg-white p-4">
          <table className="min-w-full divide-y divide-[#DFD5C3] text-left text-xs">
            <thead>
              <tr className="text-[#635447]">
                <th className="py-2.5 pr-4">{copy.colTitle}</th>
                <th className="px-4 py-2.5">{copy.colCategory}</th>
                <th className="px-4 py-2.5">{copy.colLocation}</th>
                <th className="px-4 py-2.5">{copy.colReadTime}</th>
                <th className="px-4 py-2.5">{copy.colDate}</th>
                <th className="py-2.5 pl-4 text-right">{copy.colAction}</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#DFD5C3]/60">
              {paginatedPosts.map((post) => {
                const title = getLocalized(post.title, locale);

                return (
                  <tr key={post.id} className="hover:bg-[#F7F3EB]/40">
                    <td className="py-3 pr-4 font-bold text-[#2B2118]">
                      {title}
                    </td>

                    <td className="px-4 py-3 text-[#8C5F20]">
                      {post.related_product_category || '—'}
                    </td>

                    <td className="px-4 py-3 text-[#635447]">
                      {post.related_retreat_location || '—'}
                    </td>

                    <td className="px-4 py-3 text-[#635447]">
                      {post.reading_time_minutes || 5} {copy.minRead}
                    </td>

                    <td className="px-4 py-3 text-[#635447]">
                      {post.published_at
                        ? new Date(post.published_at).toLocaleDateString()
                        : '—'}
                    </td>

                    <td className="py-3 pl-4 text-right">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="rounded-lg bg-[#2B2118] px-3 py-1.5 font-semibold text-[#F7F3EB] hover:bg-[#8C5F20]"
                      >
                        {copy.readMore}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination - matching Retreats page */}
      {filteredAndSorted.length > 0 && totalPages > 1 && (
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#DFD5C3] pt-6 sm:flex-row">
          {/* Results count */}
          <p className="text-xs font-medium text-[#635447]">
            {paginationCopy.showing ?? 'Showing'}{' '}
            <span className="font-semibold text-[#2B2118]">
              {firstResult}
            </span>
            {' – '}
            <span className="font-semibold text-[#2B2118]">
              {lastResult}
            </span>{' '}
            {paginationCopy.of ?? 'of'}{' '}
            <span className="font-semibold text-[#2B2118]">
              {filteredAndSorted.length}
            </span>{' '}
            {paginationCopy.posts ?? 'posts'}
          </p>

          {/* Page navigation */}
          <nav
            aria-label={paginationCopy.paginationLabel ?? 'Blog pagination'}
            className="flex flex-wrap items-center justify-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => handlePageChange(safePage - 1)}
              disabled={safePage === 1}
              className="rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-2 text-xs font-semibold text-[#635447] transition hover:border-[#A8762E] hover:text-[#8C5F20] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {paginationCopy.previous ?? 'Previous'} ←
            </button>

            {pageNumbers.map((pageNumber, index) => {
              const previousPage = pageNumbers[index - 1];

              const showEllipsis =
                previousPage !== undefined &&
                pageNumber - previousPage > 1;

              return (
                <div
                  key={pageNumber}
                  className="flex items-center gap-1.5"
                >
                  {showEllipsis && (
                    <span className="px-1 text-xs text-[#8A7B6D]">
                      ...
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handlePageChange(pageNumber)}
                    aria-label={`Go to page ${pageNumber}`}
                    aria-current={
                      safePage === pageNumber ? 'page' : undefined
                    }
                    className={`h-9 min-w-9 rounded-xl border px-3 text-xs font-semibold transition ${
                      safePage === pageNumber
                        ? 'border-[#A8762E] bg-[#A8762E] text-white shadow-sm'
                        : 'border-[#DFD5C3] bg-white text-[#635447] hover:border-[#A8762E] hover:text-[#8C5F20]'
                    }`}
                  >
                    {pageNumber}
                  </button>
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => handlePageChange(safePage + 1)}
              disabled={safePage === totalPages}
              className="rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-2 text-xs font-semibold text-[#635447] transition hover:border-[#A8762E] hover:text-[#8C5F20] disabled:cursor-not-allowed disabled:opacity-40"
            >
              → {paginationCopy.next ?? 'Next'}
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}