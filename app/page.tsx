'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { FEATURED_TEACHERS, POPULAR_CLASSES, FEATURED_PRODUCTS } from '@/lib/mock-data';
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
    featured: Boolean(row.featured ?? true),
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
    featured: Boolean(row.featured ?? true),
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
    name: toLocalizedText(row.name as Partial<LocalizedText> | string | null, slug),
    category,
    brand: String(row.brand ?? ''),
    priceUsd: Number(row.price_usd ?? row.priceUsd ?? 0),
    rating: Number(row.rating ?? 5),
    imageUrl: String(row.image_url ?? row.imageUrl ?? ''),
    affiliateUrl: String(row.affiliate_url ?? row.affiliateUrl ?? '/products'),
    badge: row.badge
      ? toLocalizedText(row.badge as Partial<LocalizedText> | string | null, '')
      : undefined,
    featured: Boolean(row.featured ?? true),
  };
}

export default function HomePage() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [parallaxY, setParallaxY] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const [featuredTeachers, setFeaturedTeachers] = useState<Teacher[]>(FEATURED_TEACHERS);
  const [popularClasses, setPopularClasses] = useState<YogaClass[]>(POPULAR_CLASSES);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>(FEATURED_PRODUCTS);

  const { t } = useLanguage();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleScroll = () => {
      const y = Math.min(window.scrollY * 0.35, 160);
      setParallaxY(y);
    };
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
    let active = true;

    async function loadHomeData() {
      try {
        const supabase = getSupabaseBrowserClient();

        const [teachersRes, classesRes, productsRes] = await Promise.all([
          supabase.from('teachers').select('*').limit(6),
          supabase.from('classes').select('*').limit(6),
          supabase.from('products').select('*').limit(6),
        ]);

        if (!active) return;

        if (!teachersRes.error && teachersRes.data && teachersRes.data.length > 0) {
          const mapped = teachersRes.data.map((r) => mapTeacherRow(r as Record<string, unknown>));
          const featured = mapped.filter((item) => item.featured);
          setFeaturedTeachers((featured.length > 0 ? featured : mapped).slice(0, 3));
        }

        if (!classesRes.error && classesRes.data && classesRes.data.length > 0) {
          const mapped = classesRes.data.map((r) => mapClassRow(r as Record<string, unknown>));
          const featured = mapped.filter((item) => item.featured);
          setPopularClasses((featured.length > 0 ? featured : mapped).slice(0, 3));
        }

        if (!productsRes.error && productsRes.data && productsRes.data.length > 0) {
          const mapped = productsRes.data.map((r) => mapProductRow(r as Record<string, unknown>));
          const featured = mapped.filter((item) => item.featured);
          setFeaturedProducts((featured.length > 0 ? featured : mapped).slice(0, 3));
        }
      } catch {
        // Keep initial mock fallback arrays on network/client errors
      }
    }

    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(trimmed ? `/classes?q=${encodeURIComponent(trimmed)}` : '/classes');
  };

  return (
    <div>
      <h1>ddddd</h1>
    </div>
  );
}