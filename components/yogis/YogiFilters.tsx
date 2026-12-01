'use client';

import { useLanguage } from '@/components/LanguageProvider';
import { CertificationLevel, ClassFormat, Locale, TimeSlot } from '@/lib/types';

export interface YogiFilterState {
  query: string;
  city: string;
  style: string;
  schedule: TimeSlot | '';
  format: ClassFormat | '';
  language: Locale | '';
  certification: CertificationLevel | '';
  maxRate: number;
}

export type YogiSortOption =
  | 'featured'
  | 'ratingDesc'
  | 'reviewsDesc'
  | 'experienceDesc'
  | 'rateAsc'
  | 'rateDesc';

interface YogiFiltersProps {
  filters: YogiFilterState;
  onChange: (next: YogiFilterState) => void;
  onReset: () => void;
  cities: string[];
  styles: string[];
  sortBy: YogiSortOption;
  onSortChange: (sort: YogiSortOption) => void;
  resultCount: number;
  viewMode: 'cards' | 'table' | 'map';
  onViewModeChange: (mode: 'cards' | 'table' | 'map') => void;
}

const SCHEDULES: TimeSlot[] = ['Morning', 'Afternoon', 'Evening', 'Weekends'];
const FORMATS: ClassFormat[] = ['In-Person', 'Online', 'Private 1-on-1'];
const CERTIFICATIONS: CertificationLevel[] = ['RYT-200', 'RYT-500', 'E-RYT 500'];

export function YogiFilters({
  filters,
  onChange,
  onReset,
  cities,
  styles,
  sortBy,
  onSortChange,
  resultCount,
  viewMode,
  onViewModeChange,
}: YogiFiltersProps) {
  const { t } = useLanguage();
  const yp = t.yogisPage;

  const update = <K extends keyof YogiFilterState>(key: K, value: YogiFilterState[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="rounded-2xl border border-[#DFD5C3] bg-white p-5 shadow-xs">
      {/* Top Row: Free Text Search + Max Rate Slider */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <input
            type="text"
            value={filters.query}
            onChange={(e) => update('query', e.target.value)}
            placeholder={yp.searchPlaceholder}
            className="w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/60 px-4 py-2.5 text-sm text-[#2B2118] placeholder:text-[#635447]/60 focus:border-[#A8762E] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col justify-center rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/40 px-4 py-2 lg:col-span-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#2B2118]">
            <span>{yp.maxRate}</span>
            <span className="font-bold text-[#8C5F20]">${filters.maxRate} {t.cards.perHour}</span>
          </div>
          <input
            type="range"
            min={20}
            max={80}
            step={5}
            value={filters.maxRate}
            onChange={(e) => update('maxRate', Number(e.target.value))}
            className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#A8762E]"
          />
        </div>
      </div>

      {/* Middle Row: 6 Dropdown Filters */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        {/* Location */}
        <select
          value={filters.city}
          onChange={(e) => update('city', e.target.value)}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{yp.allLocations}</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        {/* Teaching Style */}
        <select
          value={filters.style}
          onChange={(e) => update('style', e.target.value)}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{yp.allStyles}</option>
          {styles.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>

        {/* Schedule */}
        <select
          value={filters.schedule}
          onChange={(e) => update('schedule', e.target.value as TimeSlot | '')}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{yp.allSchedules}</option>
          {SCHEDULES.map((slot) => (
            <option key={slot} value={slot}>{yp.scheduleLabels[slot]}</option>
          ))}
        </select>

        {/* Format */}
        <select
          value={filters.format}
          onChange={(e) => update('format', e.target.value as ClassFormat | '')}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{yp.allFormats}</option>
          {FORMATS.map((fmt) => (
            <option key={fmt} value={fmt}>{yp.formatLabels[fmt]}</option>
          ))}
        </select>

        {/* Spoken Language */}
        <select
          value={filters.language}
          onChange={(e) => update('language', e.target.value as Locale | '')}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{yp.allLanguages}</option>
          <option value="en">English (EN)</option>
          <option value="zh-TW">繁體中文 (ZH)</option>
          <option value="es">Español (ES)</option>
        </select>

        {/* Certification */}
        <select
          value={filters.certification}
          onChange={(e) => update('certification', e.target.value as CertificationLevel | '')}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{yp.allCertifications}</option>
          {CERTIFICATIONS.map((cert) => (
            <option key={cert} value={cert}>{cert}</option>
          ))}
        </select>
      </div>

      {/* Bottom Toolbar: Result Count, Reset, Sort, View Switcher */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#DFD5C3]/70 pt-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-[#2B2118]">
            {resultCount} {yp.showingResults}
          </span>
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-semibold text-[#A8762E] hover:text-[#8C5F20] hover:underline"
          >
            {yp.resetFilters}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sort Selector */}
          <div className="flex items-center gap-2">
            <label htmlFor="yogi-sort" className="text-xs text-[#635447]">
              {yp.sortBy}:
            </label>
            <select
              id="yogi-sort"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as YogiSortOption)}
              className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/60 px-3 py-1.5 text-xs font-semibold text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
            >
              <option value="featured">{yp.sortOptions.featured}</option>
              <option value="ratingDesc">{yp.sortOptions.ratingDesc}</option>
              <option value="reviewsDesc">{yp.sortOptions.reviewsDesc}</option>
              <option value="experienceDesc">{yp.sortOptions.experienceDesc}</option>
              <option value="rateAsc">{yp.sortOptions.rateAsc}</option>
              <option value="rateDesc">{yp.sortOptions.rateDesc}</option>
            </select>
          </div>

          {/* Cards / Table / Map Switcher */}
          <div
            role="group"
            aria-label="Directory View Switcher"
            className="flex items-center rounded-xl border border-[#DFD5C3] bg-[#F7F3EB] p-1"
          >
            {(['cards', 'table', 'map'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onViewModeChange(mode)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  viewMode === mode
                    ? 'bg-[#A8762E] text-white shadow-xs'
                    : 'text-[#635447] hover:text-[#2B2118]'
                }`}
              >
                {yp.views[mode]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}