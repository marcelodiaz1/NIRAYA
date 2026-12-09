
'use client';

import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { ProductCard } from '@/components/cards/ProductCard';
import { LocalizedText, Product, ProductCategory } from '@/lib/types';

type SortOption = 'featured' | 'priceAsc' | 'priceDesc' | 'ratingDesc';

const ITEMS_PER_PAGE = 12;

const CATEGORIES: ProductCategory[] = [
    "Mats",
    "Props",
    "Apparel",
    "Meditation",
    "Block",
    "Straps",
    "Bolster",
    "Wheel",
    "Towels",
    "Matbag",
    "Recovery",
    "Cork",
    "Bamboo",
    "Cotton",
    "Matcleaner",
    "Kneepad",
    "Roomdecor",
    "Timer",
    "Blanket"
];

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

  const value = typeof raw === 'string' && raw.trim() ? raw : fallback;
  return { en: value, 'zh-TW': value, es: value };
}

function mapProductRow(row: Record<string, unknown>): Product {
  const slug = String(row.slug ?? row.id ?? '');
  const productName = String(row.name_en ?? '').trim();

  const rawCategory = String(row.category ?? 'Mats');
  const category: ProductCategory = CATEGORIES.includes(rawCategory as ProductCategory)
    ? (rawCategory as ProductCategory)
    : 'Mats';

  return {
    id: String(row.id ?? slug),
    slug,
    name_en: productName,
    name: {
      en: productName,
      'zh-TW': productName,
      es: productName,
    },
    category,
    brand: String(row.brand ?? ''),
    priceUsd: Number(row.price_usd ?? row.priceUsd ?? 0),
    rating: Number(row.rating ?? 0),
    imageUrl: String(row.image_url ?? row.imageUrl ?? ''),
    affiliateUrl: String(row.affiliate_url ?? row.affiliateUrl ?? '/products'),
    badge: row.badge
      ? toLocalizedText(row.badge as Partial<LocalizedText> | string | null, '')
      : undefined,
    featured: Boolean(row.featured ?? false),
  };
}

export default function ProductsPage() {
  const { t, pick } = useLanguage();
  const pp = t.productsPage;

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState<number>(150);
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  // Pagination and animation.
  const [currentPage, setCurrentPage] = useState(1);
  const [flipState, setFlipState] = useState<
    'idle' | 'flip-out' | 'flip-in'
  >('idle');

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setLoading(true);
      setDbError(null);

      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .order('featured', { ascending: false });

        if (!active) return;

        if (error) {
          setDbError(error.message);
          setProducts([]);
          return;
        }

        const mapped = (data ?? []).map((row) =>
          mapProductRow(row as Record<string, unknown>)
        );

        setProducts(mapped);
        setCurrentPage(1);
      } catch (err) {
        if (!active) return;

        setDbError(
          err instanceof Error ? err.message : 'Failed to load products'
        );

        setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false;
      }

      if (item.priceUsd > maxPrice) {
        return false;
      }

      if (q) {
        const localizedName = pick(item.name).toLowerCase();
        const matchesName = localizedName.includes(q);
        const matchesBrand = item.brand.toLowerCase().includes(q);
        const matchesCategory = item.category.toLowerCase().includes(q);

        if (!matchesName && !matchesBrand && !matchesCategory) {
          return false;
        }
      }

      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'priceAsc':
          return a.priceUsd - b.priceUsd;

        case 'priceDesc':
          return b.priceUsd - a.priceUsd;

        case 'ratingDesc':
          return b.rating - a.rating;

        case 'featured':
        default:
          return Number(b.featured) - Number(a.featured);
      }
    });
  }, [products, selectedCategory, searchQuery, maxPrice, sortBy, pick]);

  // Reset to page 1 whenever filters or sorting change.
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory, searchQuery, maxPrice, sortBy]);

  // Pagination calculations.
  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)
  );

  // Ensure current page stays valid if the result count decreases.
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;

    return filteredProducts.slice(
      start,
      start + ITEMS_PER_PAGE
    );
  }, [filteredProducts, currentPage]);

  // Page navigation with flip animation.
  const handlePageChange = (targetPage: number) => {
    const clampedPage = Math.max(
      1,
      Math.min(totalPages, targetPage)
    );

    if (clampedPage === currentPage) return;

    setFlipState('flip-out');

    window.setTimeout(() => {
      setCurrentPage(clampedPage);
      setFlipState('flip-in');

      window.setTimeout(() => {
        setFlipState('idle');
      }, 400);
    }, 220);
  };

  // Generate page numbers with ellipses.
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

  // Product card animation styles.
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

  const resetFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setMaxPrice(150);
    setSortBy('featured');
    setCurrentPage(1);
  };

  const countText = pp.resultsCount
    .replace('{count}', String(filteredProducts.length))
    .replace('{total}', String(products.length));

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

      {/* Header */}
      <div className="max-w-2xl">
        <span className="inline-block rounded-full bg-[#F5ECDD] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
          {pp.eyebrow}
        </span>

        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#2B2118] sm:text-4xl">
          {pp.title}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-[#635447] sm:text-base">
          {pp.subtitle}
        </p>
      </div>

      {/* Affiliate Disclosure */}
      <div className="mt-6 rounded-2xl border border-[#DFD5C3] bg-[#F5ECDD]/50 px-4 py-3 text-xs text-[#635447]">
        {pp.disclosure}
      </div>

      {dbError && (
        <div className="mt-6 rounded-2xl border border-[#B85D43]/40 bg-[#B85D43]/10 px-4 py-3 text-xs font-medium text-[#B85D43]">
          Database query error: {dbError}
        </div>
      )}

      {/* Filter & Sort Controls */}
      <div className="mt-8 rounded-3xl border border-[#DFD5C3] bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

          {/* Category Pills */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              aria-pressed={selectedCategory === 'All'}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                selectedCategory === 'All'
                  ? 'bg-[#2B2118] text-[#F7F3EB]'
                  : 'bg-[#F7F3EB] text-[#635447] hover:bg-[#EDE6D8]'
              }`}
            >
              {pp.allCategories}
            </button>

            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={selectedCategory === cat}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? 'bg-[#A8762E] text-white'
                    : 'bg-[#F7F3EB] text-[#635447] hover:bg-[#EDE6D8]'
                }`}
              >
                {pp.categories[cat]}
              </button>
            ))}
          </div>

          {/* Search & Sort */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={pp.searchPlaceholder}
              aria-label={pp.searchPlaceholder}
              className="w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2 text-sm text-[#2B2118] placeholder:text-[#635447]/60 focus:border-[#A8762E] focus:bg-white focus:outline-none sm:w-56"
            />

            <div className="flex items-center gap-2">
              <label
                htmlFor="product-sort"
                className="whitespace-nowrap text-xs font-semibold text-[#635447]"
              >
                {pp.sortLabel}:
              </label>

              <select
                id="product-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
              >
                <option value="featured">{pp.sortOptions.featured}</option>
                <option value="priceAsc">{pp.sortOptions.priceAsc}</option>
                <option value="priceDesc">{pp.sortOptions.priceDesc}</option>
                <option value="ratingDesc">{pp.sortOptions.ratingDesc}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Price Slider & Results Count */}
        <div className="mt-5 flex flex-col gap-3 border-t border-[#DFD5C3]/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <label
              htmlFor="max-price"
              className="text-xs font-semibold text-[#2B2118]"
            >
              {pp.maxPriceLabel}: ${maxPrice}
            </label>

            <input
              id="max-price"
              type="range"
              min={20}
              max={150}
              step={5}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="h-2 w-36 cursor-pointer accent-[#A8762E] sm:w-44"
            />
          </div>

          <span className="text-xs font-medium text-[#635447]">
            {countText}
          </span>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl border border-[#DFD5C3] bg-white/70 p-5"
            />
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div
          className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          style={{ perspective: '1200px' }}
        >
          {paginatedProducts.map((product, index) => (
            <div
              key={`${currentPage}-${product.id}`}
              style={getFlipStyle(index)}
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="mt-8 rounded-3xl border border-[#DFD5C3] bg-white p-10 text-center">
          <h3 className="text-lg font-bold text-[#2B2118]">
            {pp.emptyTitle}
          </h3>

          <p className="mt-1.5 text-sm text-[#635447]">
            {pp.emptySubtitle}
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-xl bg-[#2B2118] px-5 py-2.5 text-xs font-semibold text-[#F7F3EB] transition hover:bg-[#8C5F20]"
          >
            {pp.resetBtn}
          </button>
        </div>
      )}

      {/* Pagination */}
      {!loading && filteredProducts.length > 0 && totalPages > 1 && (
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#DFD5C3] pt-6 sm:flex-row">

          {/* Results Information */}
          <p className="text-xs text-[#635447]">
            {pp.showing} {' '}
            <span className="font-semibold text-[#2B2118]">
              {(currentPage - 1) * ITEMS_PER_PAGE + 1}
            </span>
            {' '}–{' '}
            <span className="font-semibold text-[#2B2118]">
              {Math.min(
                currentPage * ITEMS_PER_PAGE,
                filteredProducts.length
              )}
            </span>
            {' '} {pp.of} {' '}
            <span className="font-semibold text-[#2B2118]">
              {filteredProducts.length}
            </span>
            {' '} {pp.products}
          </p> 
          {/* Page Navigation */}
          <nav
            aria-label="Product pagination"
            className="flex flex-wrap items-center justify-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-2 text-xs font-semibold text-[#635447] transition hover:border-[#A8762E] hover:text-[#8C5F20] disabled:cursor-not-allowed disabled:opacity-40"
            >
             {pp.previous} ←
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
              → {pp.next}
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
