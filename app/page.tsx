'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { TeacherCard } from '@/components/cards/TeacherCard';
import { ClassCard } from '@/components/cards/ClassCard';
import { ProductCard } from '@/components/cards/ProductCard';
import type {
  CertificationLevel,
  ClassFormat,
  Locale,
  LocalizedText,
  Product,
  ProductCategory,
  Teacher,
  TimeSlot,
  YogaClass,
  YogaLevel,
  YogaStyle,
} from '@/lib/types';

interface BlogHighlight {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  coverUrl: string;
  authorName: string;
  relatedCategory: string;
  relatedLocation: string;
  readingTimeMinutes: number;
  publishedAt: string;
}

const HERO_SLIDES = [
  {
    id: 'slide-1',
    imageUrl:
      'https://images.pexels.com/photos/6454094/pexels-photo-6454094.jpeg?auto=compress&cs=tinysrgb&w=1600',
    alt: 'Smiling woman practicing morning yoga stretch in sunlit studio',
  },
  {
    id: 'slide-2',
    imageUrl:
      'https://images.pexels.com/photos/4056723/pexels-photo-4056723.jpeg?auto=compress&cs=tinysrgb&w=1600',
    alt: 'Happy yoga instructor sitting on mat in bright calm space',
  },
  {
    id: 'slide-3',
    imageUrl:
      'https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=1600',
    alt: 'Smiling woman meditating peacefully in warm natural light',
  },
];

const PRODUCT_CATEGORIES: ('ALL' | ProductCategory)[] = [
  'ALL',
  'Mats',
  'Props',
  'Apparel',
  'Meditation',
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

function getLocalizedValue(text: LocalizedText | undefined, locale: Locale, fallback = ''): string {
  if (!text) return fallback;
  return text[locale] || text.en || text['zh-TW'] || text.es || fallback;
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
    specialties: Array.isArray(row.specialties) ? (row.specialties as string[]) : [],
    languages: Array.isArray(row.languages) ? (row.languages as Locale[]) : ['en'],
    availability: Array.isArray(row.availability) ? (row.availability as TimeSlot[]) : [],
    classFormats: Array.isArray(row.class_formats)
      ? (row.class_formats as ClassFormat[])
      : Array.isArray(row.classFormats)
        ? (row.classFormats as ClassFormat[])
        : ['In-Person'],
    certification: (row.certification as CertificationLevel) || 'RYT-200',
    yearsExperience: Number(row.years_experience ?? row.yearsExperience ?? 3),
    rating: Number(row.rating ?? 5),
    reviewCount: Number(row.review_count ?? row.reviewCount ?? 0),
    hourlyRateUsd: Number(row.hourly_rate_usd ?? row.hourlyRateUsd ?? 40),
    bio: toLocalizedText(row.bio as Partial<LocalizedText> | string | null, ''),
    featured: Boolean(row.featured ?? false),
  };
}

function mapClassRow(row: Record<string, unknown>): YogaClass {
  const slug = String(row.slug ?? row.id ?? '');
  const rawFormat = String(row.class_format ?? row.classFormat ?? 'In-Person');
  const classFormat: 'In-Person' | 'Online' =
    rawFormat === 'Online' ? 'Online' : 'In-Person';

  return {
    id: String(row.id ?? slug),
    slug,
    title: toLocalizedText(row.title as Partial<LocalizedText> | string | null, slug),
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
    scheduleDay: String(row.schedule_day ?? row.scheduleDay ?? ''),
    timeSlot: (row.time_slot as TimeSlot) || (row.timeSlot as TimeSlot) || 'Morning',
    scheduleTime: String(row.schedule_time ?? row.scheduleTime ?? ''),
    durationMinutes: Number(row.duration_minutes ?? row.durationMinutes ?? 60),
    priceUsd: Number(row.price_usd ?? row.priceUsd ?? 20),
    spotsLeft: Number(row.spots_left ?? row.spotsLeft ?? 10),
    maxCapacity: Number(row.max_capacity ?? row.maxCapacity ?? 15),
    coverUrl: String(row.cover_url ?? row.coverUrl ?? ''),
    featured: Boolean(row.featured ?? false),
  };
}

function mapProductRow(row: Record<string, unknown>): Product {
  const slug = String(row.slug ?? row.id ?? '');
  const rawCategory = String(row.category ?? 'Mats');
  const validCategories: ProductCategory[] = ['Mats', 'Props', 'Apparel', 'Meditation'];
  const category: ProductCategory = validCategories.includes(rawCategory as ProductCategory)
    ? (rawCategory as ProductCategory)
    : 'Mats';

  return {
    id: String(row.id ?? slug),
    slug,
    name: toLocalizedText(row.name_en as Partial<LocalizedText> | string | null, slug),
    category,
    brand: String(row.brand ?? ''),
    priceUsd: Number(row.price_usd ?? row.priceUsd ?? 0),
    rating: Number(row.rating ?? 5),
    imageUrl: String(row.image_url ?? row.imageUrl ?? ''),
    affiliateUrl: String(row.affiliate_url ?? row.affiliateUrl ?? '/products'),
    badge: row.badge
      ? toLocalizedText(row.badge as Partial<LocalizedText> | string | null, '')
      : undefined,
    featured: Boolean(row.featured ?? false),
  };
}

function mapBlogRow(row: Record<string, unknown>): BlogHighlight {
  const slug = String(row.slug ?? row.id ?? '');
  return {
    id: String(row.id ?? slug),
    slug,
    title: toLocalizedText(row.title as Partial<LocalizedText> | string | null, slug),
    excerpt: toLocalizedText(row.excerpt as Partial<LocalizedText> | string | null, ''),
    coverUrl:
      String(row.cover_url ?? row.coverUrl ?? '').trim() ||
      'https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=1600',
    authorName: String(row.author_name ?? row.authorName ?? 'NIRAYA Editorial'),
    relatedCategory: String(
      row.related_product_category ?? row.relatedProductCategory ?? ''
    ),
    relatedLocation: String(
      row.related_retreat_location ?? row.relatedRetreatLocation ?? ''
    ),
    readingTimeMinutes: Number(
      row.reading_time_minutes ?? row.readingTimeMinutes ?? 5
    ),
    publishedAt: String(row.published_at ?? row.publishedAt ?? ''),
  };
}

function CardsSkeleton() {
  return (
    <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-64 animate-pulse rounded-2xl border border-[#DFD5C3] bg-white/70 p-5"
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [parallaxY, setParallaxY] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Newest blog parallax slideshow state
  const [latestBlogs, setLatestBlogs] = useState<BlogHighlight[]>([]);
  const [activeBlogSlide, setActiveBlogSlide] = useState(0);
  const [blogParallaxY, setBlogParallaxY] = useState(0);
  const [isBlogPaused, setIsBlogPaused] = useState(false);

  // Interactive product showcase state
  const [selectedProductCategory, setSelectedProductCategory] = useState<
    'ALL' | ProductCategory
  >('ALL');
  const [activeProductSlide, setActiveProductSlide] = useState(0);

  const [featuredTeachers, setFeaturedTeachers] = useState<Teacher[]>([]);
  const [popularClasses, setPopularClasses] = useState<YogaClass[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const { locale, t } = useLanguage();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      const y = Math.min(window.scrollY * 0.35, 160);
      setParallaxY(y);

      const blogSection = document.getElementById('latest-blogs-parallax');
      if (blogSection) {
        const rect = blogSection.getBoundingClientRect();
        const offset = Math.max(-90, Math.min(90, -rect.top * 0.22));
        setBlogParallaxY(offset);
      }
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  useEffect(() => {
    if (isBlogPaused || latestBlogs.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveBlogSlide((prev) => (prev + 1) % latestBlogs.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isBlogPaused, latestBlogs.length]);

  useEffect(() => {
    let active = true;

    async function loadHomeData() {
      setLoading(true);
      setDbError(null);

      try {
        const supabase = getSupabaseBrowserClient();

        const [teachersRes, classesRes, productsRes, blogsRes] = await Promise.all([
          supabase.from('teachers').select('*').order('featured', { ascending: false }).limit(6),
          supabase.from('classes').select('*').order('featured', { ascending: false }).limit(6),
          supabase.from('products').select('*').order('featured', { ascending: false }).limit(12),
          supabase
            .from('blogs')
            .select('*')
            .eq('published', true)
            .order('published_at', { ascending: false })
            .limit(4),
        ]);

        if (!active) return;

        const firstError =
          teachersRes.error || classesRes.error || productsRes.error || blogsRes.error;
        if (firstError) {
          setDbError(firstError.message);
        }

        const teachers = (teachersRes.data ?? []).map((r) =>
          mapTeacherRow(r as Record<string, unknown>)
        );
        const featuredT = teachers.filter((item) => item.featured);
        setFeaturedTeachers((featuredT.length > 0 ? featuredT : teachers).slice(0, 3));

        const classes = (classesRes.data ?? []).map((r) =>
          mapClassRow(r as Record<string, unknown>)
        );
        const featuredC = classes.filter((item) => item.featured);
        setPopularClasses((featuredC.length > 0 ? featuredC : classes).slice(0, 3));

        const products = (productsRes.data ?? []).map((r) =>
          mapProductRow(r as Record<string, unknown>)
        );
        const featuredP = products.filter((item) => item.featured);
        setFeaturedProducts(featuredP.length > 0 ? featuredP : products);

        const blogs = (blogsRes.data ?? []).map((r) =>
          mapBlogRow(r as Record<string, unknown>)
        );
        setLatestBlogs(blogs.slice(0, 3));
        setActiveBlogSlide(0);
      } catch (err) {
        if (!active) return;
        setDbError(err instanceof Error ? err.message : 'Failed to load database records');
        setFeaturedTeachers([]);
        setPopularClasses([]);
        setFeaturedProducts([]);
        setLatestBlogs([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const visibleProducts = useMemo(() => {
    if (selectedProductCategory === 'ALL') return featuredProducts;
    return featuredProducts.filter((item) => item.category === selectedProductCategory);
  }, [featuredProducts, selectedProductCategory]);

  useEffect(() => {
    setActiveProductSlide(0);
  }, [selectedProductCategory, visibleProducts.length]);

  const spotlightProduct =
    visibleProducts[activeProductSlide] ?? visibleProducts[0] ?? null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(trimmed ? `/classes?q=${encodeURIComponent(trimmed)}` : '/classes');
  };

  return (
    <div>
      {/* Hero & Quick Discovery */}
      <section
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative overflow-hidden border-b border-[#DFD5C3] bg-[#F7F3EB] py-16 sm:py-24"
      >
        {/* 3-Slide Parallax Background Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -top-12 -bottom-12 will-change-transform transition-transform duration-150 ease-out"
          style={{ transform: `translate3d(0, ${parallaxY}px, 0)` }}
        >
          {HERO_SLIDES.map((slide, idx) => {
            const isActive = idx === activeSlide;
            return (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-all duration-1000 ease-out ${
                  isActive ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
                }`}
              >
                <img
                  src={slide.imageUrl}
                  alt={slide.alt}
                  className="h-full w-full object-cover object-center"
                />
              </div>
            );
          })}

          {/* Warm Cream & Gold Veil for High Contrast */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#F7F3EB]/85 via-[#F7F3EB]/75 to-[#F7F3EB]/92" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#F5ECDD]/65,transparent_65%)]" />
        </div>

        {/* Foreground Content */}
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-block rounded-full border border-[#DFD5C3] bg-[#F5ECDD]/95 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#8C5F20] shadow-2xs">
              {t.hero.eyebrow}
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#2B2118] sm:text-5xl lg:text-6xl">
              {t.hero.title}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-[#635447] sm:text-lg">
              {t.hero.subtitle}
            </p>

            {/* Discovery Search Form */}
            <form
              onSubmit={handleSearch}
              className="mx-auto mt-8 flex max-w-xl flex-col gap-2.5 rounded-2xl border border-[#DFD5C3] bg-white/95 p-2 shadow-sm backdrop-blur-xs sm:flex-row"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.hero.searchPlaceholder}
                className="flex-1 rounded-xl bg-transparent px-4 py-2.5 text-sm text-[#2B2118] placeholder:text-[#635447]/60 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#A8762E] px-6 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.02] hover:bg-[#8C5F20] active:scale-[0.99]"
              >
                {t.hero.searchBtn}
              </button>
            </form>

            <div className="mt-5">
              <Link
                href="/yogis"
                className="text-sm font-semibold text-[#8C5F20] hover:text-[#A8762E] hover:underline"
              >
                {t.hero.browseYogis} →
              </Link>
            </div>

            {/* Slide Indicators */}
            <div className="mt-7 flex items-center justify-center gap-2">
              {HERO_SLIDES.map((slide, idx) => {
                const active = idx === activeSlide;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      active ? 'w-7 bg-[#A8762E]' : 'w-2 bg-[#2B2118]/25 hover:bg-[#2B2118]/45'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {dbError && (
        <div className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#B85D43]/40 bg-[#B85D43]/10 px-4 py-3 text-xs font-medium text-[#B85D43]">
            Database query error: {dbError}
          </div>
        </div>
      )}

      {/* Newest Blog Entries — Hero-Style Interactive Parallax Slideshow */}
      <section
        id="latest-blogs-parallax"
        onMouseEnter={() => setIsBlogPaused(true)}
        onMouseLeave={() => setIsBlogPaused(false)}
        className="relative overflow-hidden border-b border-[#DFD5C3] bg-[#2B2118] py-16 text-[#F7F3EB] sm:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -top-14 -bottom-14 will-change-transform transition-transform duration-150 ease-out"
          style={{ transform: `translate3d(0, ${blogParallaxY}px, 0)` }}
        >
          {latestBlogs.length > 0 ? (
            latestBlogs.map((blog, idx) => {
              const isActive = idx === activeBlogSlide;
              return (
                <div
                  key={blog.id}
                  className={`absolute inset-0 transition-all duration-1000 ease-out ${
                    isActive ? 'opacity-65 scale-105' : 'opacity-0 scale-100'
                  }`}
                >
                  <img
                    src={blog.coverUrl}
                    alt={getLocalizedValue(blog.title, locale, blog.slug)}
                    className="h-full w-full object-cover object-center"
                  />
                </div>
              );
            })
          ) : (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-45"
              style={{ backgroundImage: `url(${HERO_SLIDES[2].imageUrl})` }}
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-r from-[#2B2118]/95 via-[#2B2118]/80 to-[#2B2118]/65" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,#A8762E]/25,transparent_60%)]" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <span className="inline-block rounded-full border border-[#A8762E]/50 bg-[#A8762E]/20 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#F5ECDD]">
                {locale === 'zh-TW'
                  ? '最新專欄文章'
                  : locale === 'es'
                    ? 'Últimas Entradas del Blog'
                    : 'Newest from the Journal'}
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {locale === 'zh-TW'
                  ? '瑜伽與靜修精選誌'
                  : locale === 'es'
                    ? 'Historias, Guías y Retiros'
                    : 'Practice Notes & Retreat Stories'}
              </h2>
            </div>

            <Link
              href="/blog"
              className="text-sm font-semibold text-[#F5ECDD] transition hover:text-white hover:underline"
            >
              {t.sections.viewAll} →
            </Link>
          </div>

          {loading ? (
            <div className="mt-8 h-64 animate-pulse rounded-3xl border border-white/15 bg-white/10" />
          ) : latestBlogs.length > 0 ? (
            <div className="mt-8 grid items-center gap-8 lg:grid-cols-12">
              {/* Active Parallax Slide Feature */}
              <div className="lg:col-span-7">
                {latestBlogs.map((blog, idx) => {
                  const isActive = idx === activeBlogSlide;
                  const title = getLocalizedValue(blog.title, locale, blog.slug);
                  const excerpt = getLocalizedValue(blog.excerpt, locale, '');

                  return (
                    <div
                      key={blog.id}
                      className={`transition-all duration-500 ${
                        isActive
                          ? 'block translate-y-0 opacity-100'
                          : 'hidden translate-y-2 opacity-0'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#F5ECDD]">
                        {blog.relatedCategory && (
                          <span className="rounded-full bg-[#A8762E] px-3 py-0.5 text-white">
                            {blog.relatedCategory}
                          </span>
                        )}
                        {blog.relatedLocation && (
                          <span className="rounded-full border border-white/20 bg-white/10 px-3 py-0.5">
                            {blog.relatedLocation}
                          </span>
                        )}
                        <span className="text-[#EDE6D8]/80">
                          {blog.readingTimeMinutes}{' '}
                          {locale === 'zh-TW'
                            ? '分鐘閱讀'
                            : locale === 'es'
                              ? 'min lectura'
                              : 'min read'}
                        </span>
                      </div>

                      <h3 className="mt-4 text-2xl font-bold leading-snug text-white sm:text-3xl">
                        {title}
                      </h3>

                      {excerpt && (
                        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#EDE6D8]/90 sm:text-base">
                          {excerpt}
                        </p>
                      )}

                      <div className="mt-6 flex flex-wrap items-center gap-4">
                        <Link
                          href={`/blog/${blog.slug}`}
                          className="inline-flex items-center gap-2 rounded-xl bg-[#A8762E] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:scale-[1.02] hover:bg-[#8C5F20]"
                        >
                          {locale === 'zh-TW'
                            ? '閱讀完整文章'
                            : locale === 'es'
                              ? 'Leer Artículo'
                              : 'Read Full Story'}{' '}
                          →
                        </Link>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            aria-label="Previous blog story"
                            onClick={() =>
                              setActiveBlogSlide(
                                (prev) => (prev - 1 + latestBlogs.length) % latestBlogs.length
                              )
                            }
                            className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            aria-label="Next blog story"
                            onClick={() =>
                              setActiveBlogSlide((prev) => (prev + 1) % latestBlogs.length)
                            }
                            className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                          >
                            →
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Slide Dots */}
                <div className="mt-7 flex items-center gap-2.5">
                  {latestBlogs.map((blog, idx) => {
                    const active = idx === activeBlogSlide;
                    return (
                      <button
                        key={blog.id}
                        type="button"
                        aria-label={`Blog slide ${idx + 1}`}
                        onClick={() => setActiveBlogSlide(idx)}
                        className={`h-2.5 rounded-full transition-all duration-300 ${
                          active ? 'w-8 bg-[#A8762E]' : 'w-2.5 bg-white/30 hover:bg-white/60'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Interactive Story Selector Stack */}
              <div className="space-y-3 lg:col-span-5">
                {latestBlogs.map((blog, idx) => {
                  const active = idx === activeBlogSlide;
                  const title = getLocalizedValue(blog.title, locale, blog.slug);
                  return (
                    <button
                      key={blog.id}
                      type="button"
                      onClick={() => setActiveBlogSlide(idx)}
                      className={`group flex w-full items-center gap-4 rounded-2xl border p-3.5 text-left transition-all duration-300 ${
                        active
                          ? 'translate-x-1 border-[#A8762E] bg-white/15 shadow-md'
                          : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10'
                      }`}
                    >
                      <img
                        src={blog.coverUrl}
                        alt={title}
                        className="h-16 w-20 shrink-0 rounded-xl object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#F5ECDD]">
                          0{idx + 1} · {blog.relatedLocation || blog.relatedCategory || 'Journal'}
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-sm font-bold text-white">
                          {title}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-white/15 bg-white/5 p-8 text-center text-sm text-[#EDE6D8]">
              {locale === 'zh-TW'
                ? '目前尚無已發布的文章。'
                : locale === 'es'
                  ? 'Aún no hay entradas publicadas en el blog.'
                  : 'No published blog stories yet.'}
            </div>
          )}
        </div>
      </section>
      {/* Featured Yogis */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#2B2118] sm:text-3xl">
              {t.sections.featuredYogis}
            </h2>
            <p className="mt-1 text-sm text-[#635447]">{t.sections.featuredYogisSub}</p>
          </div>
          <Link
            href="/yogis"
            className="text-sm font-semibold text-[#8C5F20] hover:text-[#2B2118]"
          >
            {t.sections.viewAll} →
          </Link>
        </div>

        {loading ? (
          <CardsSkeleton />
        ) : featuredTeachers.length > 0 ? (
          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredTeachers.map((teacher) => (
              <TeacherCard key={teacher.id} teacher={teacher} />
            ))}
          </div>
        ) : (
          <div className="mt-7 rounded-2xl border border-[#DFD5C3] bg-white p-8 text-center text-sm text-[#635447]">
            No instructors found in the database yet.
          </div>
        )}
      </section>

      {/* Popular Yoga Classes */}
      <section className="border-y border-[#DFD5C3] bg-[#EDE6D8]/50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#2B2118] sm:text-3xl">
                {t.sections.popularClasses}
              </h2>
              <p className="mt-1 text-sm text-[#635447]">{t.sections.popularClassesSub}</p>
            </div>
            <Link
              href="/classes"
              className="text-sm font-semibold text-[#8C5F20] hover:text-[#2B2118]"
            >
              {t.sections.viewAll} →
            </Link>
          </div>

          {loading ? (
            <CardsSkeleton />
          ) : popularClasses.length > 0 ? (
            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {popularClasses.map((yogaClass) => (
                <ClassCard key={yogaClass.id} yogaClass={yogaClass} />
              ))}
            </div>
          ) : (
            <div className="mt-7 rounded-2xl border border-[#DFD5C3] bg-white p-8 text-center text-sm text-[#635447]">
              No classes found in the database yet.
            </div>
          )}
        </div>
      </section>


      {/* Featured Affiliate Products — Interactive Category Filter & Animated Slideshow */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#2B2118] sm:text-3xl">
              {t.sections.featuredProducts}
            </h2>
            <p className="mt-1 text-sm text-[#635447]">{t.sections.featuredProductsSub}</p>
          </div>
          <Link
            href="/products"
            className="text-sm font-semibold text-[#8C5F20] hover:text-[#2B2118]"
          >
            {t.sections.viewAll} →
          </Link>
        </div>

        {/* Category Filter Pills */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {PRODUCT_CATEGORIES.map((cat) => {
            const active = selectedProductCategory === cat;
            const labelMap: Record<'ALL' | ProductCategory, string> = {
              ALL: t.productsPage.categories.allCategories,
              Mats: t.productsPage.categories.Mats,
              Props: t.productsPage.categories.Props,
              Apparel: t.productsPage.categories.Apparel,
              Meditation: t.productsPage.categories.Meditation,
            };

            const label = labelMap[cat];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedProductCategory(cat)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                  active
                    ? 'scale-[1.02] bg-[#2B2118] text-[#F7F3EB] shadow-xs'
                    : 'border border-[#DFD5C3] bg-white text-[#635447] hover:border-[#A8762E] hover:text-[#2B2118]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <CardsSkeleton />
        ) : visibleProducts.length > 0 ? (
          <>
            {/* Interactive Spotlight Slideshow Stage */}
            {spotlightProduct && (
              <div className="mt-7 overflow-hidden rounded-3xl border border-[#DFD5C3] bg-gradient-to-br from-white via-[#F7F3EB]/55 to-[#F5ECDD]/55 p-5 shadow-xs sm:p-7">
                <div className="grid items-center gap-6 md:grid-cols-12">
                  <div className="group relative overflow-hidden rounded-2xl border border-[#DFD5C3] bg-white md:col-span-5">
                    {spotlightProduct.imageUrl ? (
                      <img
                        key={spotlightProduct.id}
                        src={spotlightProduct.imageUrl}
                        alt={getLocalizedValue(
                          spotlightProduct.name,
                          locale,
                          spotlightProduct.slug
                        )}
                        className="h-60 w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-60 w-full items-center justify-center bg-[#F5ECDD] text-xs font-semibold text-[#8C5F20]">
                        {spotlightProduct.category}
                      </div>
                    )}
                    <span className="absolute top-3 left-3 rounded-full bg-[#2B2118]/90 px-3 py-1 text-[11px] font-semibold text-[#F7F3EB]">
                      {spotlightProduct.category}
                    </span>
                  </div>

                  <div className="md:col-span-7">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#8C5F20]">
                      <span>
                        {locale === 'zh-TW'
                          ? '精選焦點'
                          : locale === 'es'
                            ? 'Destacado del Carrusel'
                            : 'Spotlight Pick'}
                      </span>
                      {spotlightProduct.brand && (
                        <>
                          <span>·</span>
                          <span className="text-[#635447]">{spotlightProduct.brand}</span>
                        </>
                      )}
                    </div>

                    <h3 className="mt-2 text-2xl font-bold text-[#2B2118]">
                      {getLocalizedValue(
                        spotlightProduct.name,
                        locale,
                        spotlightProduct.slug
                      )}
                    </h3>

                    <div className="mt-3 flex items-center gap-4">
                      <span className="text-xl font-bold text-[#8C5F20]">
                        ${spotlightProduct.priceUsd}
                      </span>
                      <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[#2B2118] border border-[#DFD5C3]">
                        ★ {spotlightProduct.rating.toFixed(1)}
                      </span>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-2.5">
                        <Link
                          href={spotlightProduct.affiliateUrl || '/products'}
                          className="rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:scale-[1.02] hover:bg-[#8C5F20]"
                        >
                          {locale === 'zh-TW'
                            ? '查看商品詳情'
                            : locale === 'es'
                              ? 'Ver Producto'
                              : 'Explore Gear'}{' '}
                          →
                        </Link>
                        <button
                          type="button"
                          aria-label="Previous product slide"
                          onClick={() =>
                            setActiveProductSlide(
                              (prev) =>
                                (prev - 1 + visibleProducts.length) % visibleProducts.length
                            )
                          }
                          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold text-[#2B2118] transition hover:border-[#A8762E]"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          aria-label="Next product slide"
                          onClick={() =>
                            setActiveProductSlide(
                              (prev) => (prev + 1) % visibleProducts.length
                            )
                          }
                          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold text-[#2B2118] transition hover:border-[#A8762E]"
                        >
                          →
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {visibleProducts.map((prod, idx) => (
                          <button
                            key={prod.id}
                            type="button"
                            aria-label={`Product slide ${idx + 1}`}
                            onClick={() => setActiveProductSlide(idx)}
                            className={`h-2 rounded-full transition-all duration-300 ${
                              idx === activeProductSlide
                                ? 'w-6 bg-[#A8762E]'
                                : 'w-2 bg-[#2B2118]/25 hover:bg-[#2B2118]/50'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Animated Product Cards Grid */}
            <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleProducts.slice(0, 6).map((product, idx) => {
                const isSelected = idx === activeProductSlide;
                return (
                  <div
                    key={product.id}
                    onMouseEnter={() => setActiveProductSlide(idx)}
                    className={`rounded-2xl transition-all duration-300 hover:-translate-y-1 ${
                      isSelected ? 'ring-2 ring-[#A8762E]/60' : ''
                    }`}
                  >
                    <ProductCard product={product} />
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="mt-7 rounded-2xl border border-[#DFD5C3] bg-white p-8 text-center text-sm text-[#635447]">
            No products found in the database yet.
          </div>
        )}
      </section>

      {/* Instructor / Studio Partner CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#2B2118] px-6 py-12 text-center text-[#F7F3EB] sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">{t.cta.title}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#EDE6D8]/85 sm:text-base">
            {t.cta.subtitle}
          </p>
          <Link
            href="/contact"
            className="mt-6 inline-block rounded-xl bg-[#A8762E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#8C5F20]"
          >
            {t.cta.button}
          </Link>
        </div>
      </section>
    </div>
  );
}