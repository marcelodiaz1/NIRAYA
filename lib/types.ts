export type Locale = 'en' | 'zh-TW' | 'es';

export interface LocalizedText {
  en: string;
  'zh-TW': string;
  es: string;
}

export type TimeSlot = 'Morning' | 'Afternoon' | 'Evening' | 'Weekends';
export type ClassFormat = 'In-Person' | 'Online' | 'Private 1-on-1';
export type CertificationLevel = 'RYT-200' | 'RYT-500' | 'E-RYT 500';
export type ProductCategory = 'Mats' | 'Props' | 'Apparel' | 'Meditation' |  "Block" | 
  "Straps"|
  "Bolster"|
  "Wheel"|
  "Towels"|
  "Matbag"|
  "Recovery"|
  "Cork"|
  "Bamboo"|
  "Cotton"|
  "Matcleaner"|
  "Kneepad"|
  "Roomdecor"|
  "Timer"|
  "Blanket";
export type CategoryLabels = Record<ProductCategory, string>;

export interface Teacher {
  id: string;
  slug: string;
  name: string;
  avatarUrl: string;
  city: string;
  district: string;
  country: string;
  lat: number;
  lng: number;
  specialties: string[];
  languages: Locale[];
  availability: TimeSlot[];
  classFormats: ClassFormat[];
  certification: CertificationLevel;
  yearsExperience: number;
  rating: number;
  reviewCount: number;
  hourlyRateUsd: number;
  bio: LocalizedText;
  featured: boolean;
}
export interface Product {
  id: string;
  slug: string;
  name_en?: string;
  name: LocalizedText;
  category: ProductCategory;
  brand: string;
  priceUsd: number;
  rating: number;
  imageUrl: string;
  affiliateUrl: string;
  badge?: LocalizedText;
  featured: boolean;
}

export type YogaStyle =
  | 'Vinyasa'
  | 'Hatha'
  | 'Yin'
  | 'Ashtanga'
  | 'Restorative'
  | 'Power Yoga'
  | 'Prenatal';

export type YogaLevel = 'Beginner' | 'Intermediate' | 'All Levels';

export interface YogaClass {
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  style: YogaStyle;
  level: YogaLevel;
  classFormat: 'In-Person' | 'Online';
  teacherId: string;
  teacherSlug: string;
  teacherName: string;
  studioName: string;
  city: string;
  district: string;
  lat: number;
  lng: number;
  scheduleDay: string;
  timeSlot: TimeSlot;
  scheduleTime: string;
  durationMinutes: number;
  priceUsd: number;
  spotsLeft: number;
  maxCapacity: number;
  coverUrl: string;
  featured: boolean;
}