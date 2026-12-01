'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { translations } from '@/lib/translations';
import { CertificationLevel, ClassFormat, Locale, TimeSlot } from '@/lib/types';

interface CountryOption {
  id: string;
  code: string;
  name: string;
}

interface CityOption {
  id: string;
  country_id: string;
  name: string;
  lat: number;
  lng: number;
}

interface DistrictOption {
  id: string;
  city_id: string;
  name: string;
}

interface StyleOption {
  id: string;
  name: string;
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${base || 'yogi'}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export default function YogiSignupPage() {
  const { locale } = useLanguage();
  const c = translations[locale].yogiSignup;
  const router = useRouter();

  // Reference options loaded from Supabase
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [districts, setDistricts] = useState<DistrictOption[]>([]);
  const [styleOptions, setStyleOptions] = useState<StyleOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hourlyRateUsd, setHourlyRateUsd] = useState(40);

  // Dependent Location & Styles state (in exact required order)
  const [selectedCountryId, setSelectedCountryId] = useState('');
  const [selectedCityId, setSelectedCityId] = useState('');
  const [selectedDistrictId, setSelectedDistrictId] = useState('');
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);

  const [certification, setCertification] = useState<CertificationLevel>('RYT-200');
  const [yearsExperience, setYearsExperience] = useState(3);
  const [languages, setLanguages] = useState<Locale[]>(['en', 'zh-TW']);
  const [availability, setAvailability] = useState<TimeSlot[]>(['Morning', 'Evening']);
  const [classFormats, setClassFormats] = useState<ClassFormat[]>(['In-Person']);
  const [bioText, setBioText] = useState('');
  const [paymentInstructions, setPaymentInstructions] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

useEffect(() => {
    let active = true;

    async function loadLookupTables() {
      try {
        const supabase = getSupabaseBrowserClient();
        const [countriesRes, citiesRes, districtsRes, stylesRes] = await Promise.all([
          supabase.from('countries').select('id, code, name').order('name'),
          supabase.from('cities').select('id, country_id, name, lat, lng').order('name'),
          supabase.from('districts').select('id, city_id, name').order('name'),
          supabase.from('yoga_styles').select('id, name').order('sort_order'),
        ]);

        if (!active) return;

        if (countriesRes.data) setCountries(countriesRes.data);
        if (citiesRes.data) setCities(citiesRes.data);
        if (districtsRes.data) setDistricts(districtsRes.data);
        if (stylesRes.data) setStyleOptions(stylesRes.data);
      } catch (err) {
        if (active) {
          const fallbackError =
            translations[locale]?.yogiSignup?.errLoadOptions ||
            'Could not load location and style lists.';
          setErrorMsg(err instanceof Error ? err.message : fallbackError);
        }
      } finally {
        if (active) setLoadingOptions(false);
      }
    }

    loadLookupTables();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Dependent cities for selected country
  const filteredCities = useMemo(() => {
    if (!selectedCountryId) return [];
    return cities.filter((item) => item.country_id === selectedCountryId);
  }, [cities, selectedCountryId]);

  // Dependent districts for selected city
  const filteredDistricts = useMemo(() => {
    if (!selectedCityId) return [];
    return districts.filter((item) => item.city_id === selectedCityId);
  }, [districts, selectedCityId]);

  const handleCountryChange = (nextCountryId: string) => {
    setSelectedCountryId(nextCountryId);
    setSelectedCityId('');
    setSelectedDistrictId('');
  };

  const handleCityChange = (nextCityId: string) => {
    setSelectedCityId(nextCityId);
    setSelectedDistrictId('');
  };

  const handleAddStyle = (styleName: string) => {
    if (!styleName || selectedStyles.includes(styleName)) return;
    setSelectedStyles((prev) => [...prev, styleName]);
  };

  const handleRemoveStyle = (styleName: string) => {
    setSelectedStyles((prev) => prev.filter((s) => s !== styleName));
  };

  const toggleItem = <T extends string>(arr: T[], item: T, setter: (v: T[]) => void) => {
    setter(arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item]);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    setInfoMsg('');

    try {
      const countryObj = countries.find((item) => item.id === selectedCountryId);
      const cityObj = cities.find((item) => item.id === selectedCityId);
      const districtObj = districts.find((item) => item.id === selectedDistrictId);

      if (!countryObj || !cityObj) {
        throw new Error(c.errLocationRequired);
      }

      if (selectedStyles.length === 0) {
        throw new Error(c.errStyleRequired);
      }

      const supabase = getSupabaseBrowserClient();
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: name.trim(), role: 'yogi' },
        },
      });

      if (authError) throw authError;

      const user = authData.user;
      if (!user) {
        throw new Error(c.errAccountCreate);
      }

      const bioPayload = {
        en: bioText.trim() || `Certified ${certification} yoga teacher in ${cityObj.name}.`,
        'zh-TW': bioText.trim() || `${cityObj.name} 認證 ${certification} 瑜伽導師。`,
        es: bioText.trim() || `Instructor/a certificado/a ${certification} en ${cityObj.name}.`,
      };

      const teacherRecord = {
        user_id: user.id,
        slug: slugify(name),
        name: name.trim(),
        avatar_url:
          'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=600&q=80',
        country: countryObj.name,
        city: cityObj.name,
        district: districtObj?.name || 'Central',
        lat: cityObj.lat,
        lng: cityObj.lng,
        specialties: selectedStyles,
        languages: languages.length > 0 ? languages : [locale],
        availability: availability.length > 0 ? availability : ['Morning'],
        class_formats: classFormats.length > 0 ? classFormats : ['In-Person'],
        certification,
        years_experience: Number(yearsExperience) || 1,
        rating: 5.0,
        review_count: 0,
        hourly_rate_usd: Number(hourlyRateUsd) || 35,
        bio: bioPayload,
        payment_instructions:
          paymentInstructions.trim() || 'Contact teacher for bank transfer details.',
        featured: false,
      };

      if (authData.session) {
        const { error: insertError } = await supabase.from('teachers').insert(teacherRecord);
        if (insertError) throw insertError;
        router.push('/dashboard');
        return;
      }

      window.localStorage.setItem('niraya_pending_teacher', JSON.stringify(teacherRecord));
      setInfoMsg(c.infoConfirmEmail);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : c.errSignupFailed);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6 shadow-xs sm:p-8">
        <span className="inline-block rounded-full bg-[#F5ECDD] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
          {c.badge}
        </span>
        <h1 className="mt-3 text-3xl font-bold text-[#2B2118]">{c.title}</h1>
        <p className="mt-1.5 text-sm text-[#635447]">{c.subtitle}</p>

        {errorMsg && (
          <div className="mt-5 rounded-xl bg-[#B85D43]/10 px-4 py-3 text-xs font-semibold text-[#B85D43]">
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div className="mt-5 rounded-xl bg-[#F5ECDD] px-4 py-3 text-xs font-semibold text-[#8C5F20]">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleSignup} className="mt-6 space-y-4">
          {/* Name & Email */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.fullName}</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={c.fullNamePlaceholder}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.email}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={c.emailPlaceholder}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118]"
              />
            </div>
          </div>

          {/* Password & Hourly Rate */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.password}</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.hourlyRate}</label>
              <input
                type="number"
                min={5}
                max={500}
                value={hourlyRateUsd}
                onChange={(e) => setHourlyRateUsd(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118]"
              />
            </div>
          </div>

          {/* Dependent Location Fields in Exact Order: Country -> City * -> District */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.country}</label>
              <select
                required
                disabled={loadingOptions}
                value={selectedCountryId}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2.5 text-sm text-[#2B2118] disabled:opacity-50"
              >
                <option value="">
                  {loadingOptions ? c.loadingCountries : c.selectCountry}
                </option>
                {countries.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.city}</label>
              <select
                required
                disabled={!selectedCountryId || filteredCities.length === 0}
                value={selectedCityId}
                onChange={(e) => handleCityChange(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2.5 text-sm text-[#2B2118] disabled:bg-[#F7F3EB]/60 disabled:opacity-60"
              >
                <option value="">
                  {!selectedCountryId ? c.selectCountryFirst : c.selectCity}
                </option>
                {filteredCities.map((cityItem) => (
                  <option key={cityItem.id} value={cityItem.id}>
                    {cityItem.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.district}</label>
              <select
                disabled={!selectedCityId || filteredDistricts.length === 0}
                value={selectedDistrictId}
                onChange={(e) => setSelectedDistrictId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2.5 text-sm text-[#2B2118] disabled:bg-[#F7F3EB]/60 disabled:opacity-60"
              >
                <option value="">
                  {!selectedCityId ? c.selectCityFirst : c.selectDistrict}
                </option>
                {filteredDistricts.map((dist) => (
                  <option key={dist.id} value={dist.id}>
                    {dist.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Styles Select List (immediately following District) + Certification & Experience */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.styles}</label>
              <select
                disabled={loadingOptions}
                value=""
                onChange={(e) => handleAddStyle(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2.5 text-sm text-[#2B2118] disabled:opacity-50"
              >
                <option value="">{loadingOptions ? c.loadingStyles : c.addStyle}</option>
                {styleOptions
                  .filter((st) => !selectedStyles.includes(st.name))
                  .map((st) => (
                    <option key={st.id} value={st.name}>
                      {st.name}
                    </option>
                  ))}
              </select>
              {selectedStyles.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {selectedStyles.map((st) => (
                    <span
                      key={st}
                      className="inline-flex items-center gap-1 rounded-md bg-[#F5ECDD] px-2 py-0.5 text-xs font-semibold text-[#8C5F20]"
                    >
                      {st}
                      <button
                        type="button"
                        onClick={() => handleRemoveStyle(st)}
                        className="ml-0.5 text-[#2B2118] hover:text-[#B85D43]"
                        aria-label={`${c.removeStyleAria} ${st}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">
                {c.certification}
              </label>
              <select
                value={certification}
                onChange={(e) => setCertification(e.target.value as CertificationLevel)}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2.5 text-sm text-[#2B2118]"
              >
                <option value="RYT-200">RYT-200</option>
                <option value="RYT-500">RYT-500</option>
                <option value="E-RYT 500">E-RYT 500</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.yearsExp}</label>
              <input
                type="number"
                min={0}
                max={60}
                value={yearsExperience}
                onChange={(e) => setYearsExperience(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118]"
              />
            </div>
          </div>

          {/* Languages, Schedule, Format Pills */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <span className="block text-xs font-semibold text-[#2B2118]">{c.languages}</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(['en', 'zh-TW', 'es'] as Locale[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleItem(languages, lang, setLanguages)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      languages.includes(lang)
                        ? 'bg-[#A8762E] text-white'
                        : 'bg-[#F7F3EB] text-[#635447]'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#2B2118]">{c.scheduleSlots}</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(['Morning', 'Afternoon', 'Evening', 'Weekends'] as TimeSlot[]).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleItem(availability, slot, setAvailability)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      availability.includes(slot)
                        ? 'bg-[#A8762E] text-white'
                        : 'bg-[#F7F3EB] text-[#635447]'
                    }`}
                  >
                    {c.scheduleLabels[slot]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#2B2118]">{c.formats}</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(['In-Person', 'Online', 'Private 1-on-1'] as ClassFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => toggleItem(classFormats, fmt, setClassFormats)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      classFormats.includes(fmt)
                        ? 'bg-[#A8762E] text-white'
                        : 'bg-[#F7F3EB] text-[#635447]'
                    }`}
                  >
                    {c.formatLabels[fmt]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2B2118]">{c.bio}</label>
            <textarea
              rows={3}
              value={bioText}
              onChange={(e) => setBioText(e.target.value)}
              placeholder={c.bioPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2B2118]">
              {c.paymentInstructions}
            </label>
            <input
              type="text"
              value={paymentInstructions}
              onChange={(e) => setPaymentInstructions(e.target.value)}
              placeholder={c.paymentPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#A8762E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#8C5F20] disabled:opacity-60"
          >
            {submitting ? c.submittingBtn : c.submitBtn}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[#DFD5C3]/70 pt-4 text-xs text-[#635447]">
          <span>
            {c.alreadyAccount}{' '}
            <Link href="/login" className="font-semibold text-[#8C5F20] hover:underline">
              {c.loginLink}
            </Link>
          </span>
          <Link href="/forgot-password" className="font-semibold text-[#8C5F20] hover:underline">
            {c.forgotPasswordLink}
          </Link>
        </div>
      </div>
    </div>
  );
}