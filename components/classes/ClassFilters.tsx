'use client';

import { useLanguage } from '@/components/LanguageProvider';
import { TimeSlot, YogaLevel, YogaStyle } from '@/lib/types';

export interface ClassFilterState {
  query: string;
  city: string;
  style: YogaStyle | '';
  level: YogaLevel | '';
  timeSlot: TimeSlot | '';
  format: 'In-Person' | 'Online' | '';
  maxPrice: number;
}

export type ClassSortOption =
  | 'featured'
  | 'priceAsc'
  | 'priceDesc'
  | 'spotsAsc'
  | 'durationDesc';

interface ClassFiltersProps {
  filters: ClassFilterState;
  onChange: (next: ClassFilterState) => void;
  onReset: () => void;
  cities: string[];
  sortBy: ClassSortOption;
  onSortChange: (sort: ClassSortOption) => void;
  resultCount: number;
  viewMode: 'cards' | 'table' | 'map';
  onViewModeChange: (mode: 'cards' | 'table' | 'map') => void;
}

const STYLES: YogaStyle[] = [
  'Vinyasa',
  'Hatha',
  'Yin',
  'Ashtanga',
  'Restorative',
  'Power Yoga',
  'Prenatal',
];
const LEVELS: YogaLevel[] = ['Beginner', 'Intermediate', 'All Levels'];
const SCHEDULES: TimeSlot[] = ['Morning', 'Afternoon', 'Evening', 'Weekends'];

export function ClassFilters({
  filters,
  onChange,
  onReset,
  cities,
  sortBy,
  onSortChange,
  resultCount,
  viewMode,
  onViewModeChange,
}: ClassFiltersProps) {
  const { t } = useLanguage();
  const cp = t.classesPage;
  const yp = t.yogisPage;

  const update = <K extends keyof ClassFilterState>(key: K, value: ClassFilterState[K]) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="rounded-2xl border border-[#DFD5C3] bg-white p-5 shadow-xs">
      {/* Top Row: Search + Max Drop-in Price */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <input
            type="text"
            value={filters.query}
            onChange={(e) => update('query', e.target.value)}
            placeholder={cp.searchPlaceholder}
            className="w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/60 px-4 py-2.5 text-sm text-[#2B2118] placeholder:text-[#635447]/60 focus:border-[#A8762E] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col justify-center rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/40 px-4 py-2 lg:col-span-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#2B2118]">
            <span>{cp.maxPrice}</span>
            <span className="font-bold text-[#8C5F20]">
              ${filters.maxPrice} {t.cards.perSession}
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={40}
            step={2}
            value={filters.maxPrice}
            onChange={(e) => update('maxPrice', Number(e.target.value))}
            className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#A8762E]"
          />
        </div>
      </div>

      {/* Middle Row: 5 Dropdown Filters */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {/* City */}
        <select
          value={filters.city}
          onChange={(e) => update('city', e.target.value)}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{cp.allLocations}</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        {/* Style */}
        <select
          value={filters.style}
          onChange={(e) => update('style', e.target.value as YogaStyle | '')}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{cp.allStyles}</option>
          {STYLES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>

        {/* Level */}
        <select
          value={filters.level}
          onChange={(e) => update('level', e.target.value as YogaLevel | '')}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{cp.allLevels}</option>
          {LEVELS.map((lvl) => (
            <option key={lvl} value={lvl}>{lvl}</option>
          ))}
        </select>

        {/* Time Slot */}
        <select
          value={filters.timeSlot}
          onChange={(e) => update('timeSlot', e.target.value as TimeSlot | '')}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{cp.allSchedules}</option>
          {SCHEDULES.map((slot) => (
            <option key={slot} value={slot}>{yp.scheduleLabels[slot]}</option>
          ))}
        </select>

        {/* Format */}
        <select
          value={filters.format}
          onChange={(e) => update('format', e.target.value as 'In-Person' | 'Online' | '')}
          className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
        >
          <option value="">{cp.allFormats}</option>
          <option value="In-Person">{yp.formatLabels['In-Person']}</option>
          <option value="Online">{yp.formatLabels.Online}</option>
        </select>
      </div>

      {/* Bottom Toolbar: Count, Reset, Sort, View Switcher */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#DFD5C3]/70 pt-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-[#2B2118]">
            {resultCount} {cp.showingResults}
          </span>
          <button
            type="button"
            onClick={onReset}
            className="text-xs font-semibold text-[#A8762E] hover:text-[#8C5F20] hover:underline"
          >
            {cp.resetFilters}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="class-sort" className="text-xs text-[#635447]">
              {cp.sortBy}:
            </label>
            <select
              id="class-sort"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as ClassSortOption)}
              className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/60 px-3 py-1.5 text-xs font-semibold text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
            >
              <option value="featured">{cp.sortOptions.featured}</option>
              <option value="priceAsc">{cp.sortOptions.priceAsc}</option>
              <option value="priceDesc">{cp.sortOptions.priceDesc}</option>
              <option value="spotsAsc">{cp.sortOptions.spotsAsc}</option>
              <option value="durationDesc">{cp.sortOptions.durationDesc}</option>
            </select>
          </div>

          <div
            role="group"
            aria-label="Classes View Switcher"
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
                {cp.views[mode]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}