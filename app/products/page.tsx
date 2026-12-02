
'use client';

import { useMemo, useState } from 'react';
import { useLanguage } from '@/components/LanguageProvider';
import { ALL_PRODUCTS } from '@/lib/mock-data';
import { ProductCard } from '@/components/cards/ProductCard';
import { ProductCategory } from '@/lib/types';

type SortOption = 'featured' | 'priceAsc' | 'priceDesc' | 'ratingDesc';

const CATEGORIES: ProductCategory[] = [
  'Mats',
  'Props',
  'Apparel',
  'Meditation',
];

export default function ProductsPage() {
  const { t, pick } = useLanguage();
  const pp = t.productsPage;

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState<number>(150);
  const [sortBy, setSortBy] = useState<SortOption>('featured'); 

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = ALL_PRODUCTS.filter((item) => {
      // Category filter
      if (
        selectedCategory !== 'All' &&
        item.category !== selectedCategory
      ) {
        return false;
      }

      // Maximum price filter
      if (item.priceUsd > maxPrice) {
        return false;
      }

      // Search filter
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

    // Sorting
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
  }, [selectedCategory, searchQuery, maxPrice, sortBy, pick]);

  // Reset all filters
  const resetFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setMaxPrice(150);
    setSortBy('featured');
  };

  // Results counter
  const countText = pp.resultsCount
    .replace('{count}', String(filteredProducts.length))
    .replace('{total}', String(ALL_PRODUCTS.length));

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
                onChange={(e) =>
                  setSortBy(e.target.value as SortOption)
                }
                className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
              >
                <option value="featured">
                  {pp.sortOptions.featured}
                </option>

                <option value="priceAsc">
                  {pp.sortOptions.priceAsc}
                </option>

                <option value="priceDesc">
                  {pp.sortOptions.priceDesc}
                </option>

                <option value="ratingDesc">
                  {pp.sortOptions.ratingDesc}
                </option>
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
      {filteredProducts.length > 0 ? (

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
            />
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

    </div>
  );
}
