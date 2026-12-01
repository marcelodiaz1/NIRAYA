'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { translations } from '@/lib/translations';
import { CertificationLevel, ClassFormat, Locale, TimeSlot, YogaLevel, YogaStyle } from '@/lib/types';
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
type Weekday = (typeof WEEKDAYS)[number];

interface TeacherRow {
  id: string;
  user_id: string;
  slug: string;
  name: string;
  city: string;
  district: string;
  country: string;
  hourly_rate_usd: number;
  years_experience: number;
  certification: CertificationLevel;
  specialties: string[];
  languages: Locale[];
  availability: TimeSlot[];
  class_formats: ClassFormat[];
  payment_instructions: string;
  bio: { en: string; 'zh-TW': string; es: string };
}

interface ClassRow {
  id: string;
  slug: string;
  title: { en: string; 'zh-TW': string; es: string };
  description: { en: string; 'zh-TW': string; es: string };
  style: YogaStyle;
  level: YogaLevel;
  class_format: 'In-Person' | 'Online';
  studio_name: string;
  city: string;
  schedule_day: string;
  time_slot: TimeSlot;
  schedule_time: string;
  duration_minutes: number;
  price_usd: number;
  max_capacity: number;
  spots_left: number;
}

interface AlertRow {
  id: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

interface ReservationRow {
  receipt_code: string;
  id: string;
  student_name: string;
  student_email: string;
  seats_requested: number;
  amount_usd: number;
  payment_method: string;
  transfer_reference: string;
  status: 'pending_verification' | 'confirmed' | 'cancelled';
  created_at: string;
}

export default function YogiDashboardPage() {
  
  const { locale } = useLanguage();
  const c = translations[locale]?.yogiDashboard ?? translations.en.yogiDashboard;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [teacher, setTeacher] = useState<TeacherRow | null>(null);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [reservations, setReservations] = useState<ReservationRow[]>([]);

  const [specialtiesInput, setSpecialtiesInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');

  // New / Edit Class form state
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [classTitleEn, setClassTitleEn] = useState('');
  const [classTitleZh, setClassTitleZh] = useState('');
  const [classTitleEs, setClassTitleEs] = useState('');
  const [classStyle, setClassStyle] = useState<YogaStyle>('Vinyasa');
  const [classLevel, setClassLevel] = useState<YogaLevel>('All Levels');
  const [classFormat, setClassFormat] = useState<'In-Person' | 'Online'>('In-Person');
  const [studioName, setStudioName] = useState('');
  const [classCity, setClassCity] = useState('Taipei');
  const [scheduleDay, setScheduleDay] = useState('Mon & Wed');
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('Morning');
  const [scheduleTime, setScheduleTime] = useState('08:00 AM');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [priceUsd, setPriceUsd] = useState(20);
  const [maxCapacity, setMaxCapacity] = useState(15);
  const [spotsLeft, setSpotsLeft] = useState(15);
  const [savingClass, setSavingClass] = useState(false);
 const selectedDays = scheduleDay
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean);

  const handleToggleDay = (day: Weekday) => {
    const exists = selectedDays.includes(day);
    const next = exists ? selectedDays.filter((d) => d !== day) : [...selectedDays, day];
    setScheduleDay(next.join(', '));
  };
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const supabase = getSupabaseBrowserClient();
    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
      router.push('/login');
      return;
    }

    const uid = authData.user.id;
    setUserId(uid);

    const { data: tRow } = await supabase
      .from('teachers')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();

    if (tRow) {
      setTeacher(tRow as TeacherRow);
      setSpecialtiesInput((tRow.specialties || []).join(', '));
      setClassCity(tRow.city || 'Taipei');
    }

    const { data: cRows } = await supabase
      .from('classes')
      .select('*')
      .eq('teacher_user_id', uid)
      .order('created_at', { ascending: false });
    setClasses((cRows as ClassRow[]) || []);

    const { data: aRows } = await supabase
      .from('teacher_alerts')
      .select('*')
      .eq('teacher_user_id', uid)
      .order('created_at', { ascending: false });
    setAlerts((aRows as AlertRow[]) || []);

    const { data: rRows } = await supabase
      .from('seat_reservations')
      .select('*')
      .eq('teacher_user_id', uid)
      .order('created_at', { ascending: false });
    setReservations((rRows as ReservationRow[]) || []);

    setLoading(false);
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher || !userId) return;
    setSavingProfile(true);
    setStatusBanner('');

    const supabase = getSupabaseBrowserClient();
    const specialties = specialtiesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const { error } = await supabase
      .from('teachers')
      .update({
        name: teacher.name,
        city: teacher.city,
        district: teacher.district,
        country: teacher.country,
        hourly_rate_usd: Number(teacher.hourly_rate_usd),
        years_experience: Number(teacher.years_experience),
        certification: teacher.certification,
        specialties,
        languages: teacher.languages,
        availability: teacher.availability,
        class_formats: teacher.class_formats,
        payment_instructions: teacher.payment_instructions,
        bio: teacher.bio,
      })
      .eq('id', teacher.id)
      .eq('user_id', userId);

    setSavingProfile(false);
    setStatusBanner(error ? `${c.errPrefix} ${error.message}` : c.profileSaved);
  };

  const resetClassForm = () => {
    setEditingClassId(null);
    setClassTitleEn('');
    setClassTitleZh('');
    setClassTitleEs('');
    setStudioName('');
    setScheduleDay('Mon & Wed');
    setScheduleTime('08:00 AM');
    setDurationMinutes(60);
    setPriceUsd(20);
    setMaxCapacity(15);
    setSpotsLeft(15);
  };

 const startEditClass = (item: ClassRow) => {
    setEditingClassId(item.id);
    setClassTitleEn(item.title.en);
    setClassTitleZh(item.title['zh-TW']);
    setClassTitleEs(item.title.es);
    setClassStyle(item.style);
    setClassLevel(item.level);
    setClassFormat(item.class_format);
    setStudioName(item.studio_name);
    setClassCity(item.city);

    const normalizedDays = (item.schedule_day || '')
      .split(/[,&]+/)
      .map((d) => d.trim())
      .filter(Boolean)
      .join(', ');
    setScheduleDay(normalizedDays || 'Mon, Wed');

    setTimeSlot(item.time_slot);
    setScheduleTime(item.schedule_time);
    setDurationMinutes(item.duration_minutes);
    setPriceUsd(item.price_usd);
    setMaxCapacity(item.max_capacity);
    setSpotsLeft(item.spots_left);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSavingClass(true);
    setStatusBanner('');

    const supabase = getSupabaseBrowserClient();
    const safeMax = Math.max(1, Number(maxCapacity));
    const safeSpots = Math.max(0, Math.min(safeMax, Number(spotsLeft)));

    const payload = {
      teacher_user_id: userId,
      teacher_slug: teacher?.slug ?? null,
      teacher_name: teacher?.name ?? 'Instructor', 
      teacher_id: teacher?.id ?? null, 
      slug: editingClassId
        ? undefined
        : `${classTitleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      title: {
        en: classTitleEn.trim(),
        'zh-TW': classTitleZh.trim() || classTitleEn.trim(),
        es: classTitleEs.trim() || classTitleEn.trim(),
      },
      description: {
        en: `${classStyle} class (${classLevel}) led by ${teacher?.name ?? 'instructor'}.`,
        'zh-TW': `${classStyle} 課程（${classLevel}）。`,
        es: `Clase de ${classStyle} (${classLevel}).`,
      },
      style: classStyle,
      level: classLevel,
      class_format: classFormat,
      studio_name: studioName.trim() || `${classCity} Yoga Shala`,
      city: classCity.trim() || 'Taipei',
      district: teacher?.district || 'Central',
      lat: 25.033,
      lng: 121.5654,
      schedule_day: scheduleDay.trim(),
      time_slot: timeSlot,
      schedule_time: scheduleTime.trim(),
      duration_minutes: Number(durationMinutes) || 60,
      price_usd: Number(priceUsd) || 15,
      max_capacity: safeMax,
      spots_left: safeSpots,
      cover_url:
        'https://images.unsplash.com/photo-1599901860904-17e6ed7083a0?auto=format&fit=crop&w=800&q=80',
      featured: false,
    };

    const { error } = editingClassId
      ? await supabase
          .from('classes')
          .update(payload)
          .eq('id', editingClassId)
          .eq('teacher_user_id', userId)
      : await supabase.from('classes').insert(payload);

    setSavingClass(false);
    if (error) {
      setStatusBanner(`${c.errSaveClassPrefix} ${error.message}`);
      return;
    }

    resetClassForm();
    setStatusBanner(c.classSaved);
    await loadDashboard();
  };

  const handleMarkAlertRead = async (alertId: string) => {
    const supabase = getSupabaseBrowserClient();
    await supabase.from('teacher_alerts').update({ is_read: true }).eq('id', alertId);
    setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, is_read: true } : a)));
  };

  const handleConfirmReservation = async (resId: string) => {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from('seat_reservations')
      .update({ status: 'confirmed' })
      .eq('id', resId);

    if (!error) {
      setReservations((prev) =>
        prev.map((r) => (r.id === resId ? { ...r, status: 'confirmed' } : r))
      );
      await supabase
        .from('teacher_alerts')
        .update({ is_read: true })
        .eq('reservation_id', resId);
      setAlerts((prev) => prev.map((a) => (a.is_read ? a : { ...a, is_read: true })));
      setStatusBanner(c.reservationApproved);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-sm text-[#635447]">{c.loading}</div>;
  }

  const unreadCount = alerts.filter((a) => !a.is_read).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block rounded-full bg-[#F5ECDD] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
            {c.badge}
          </span>
          <h1 className="mt-2 text-3xl font-bold text-[#2B2118]">
            {teacher ? `${c.welcomePrefix} ${teacher.name}` : c.fallbackTitle}
          </h1>
        </div>
 
      </div>

      {statusBanner && (
        <div className="mt-5 rounded-xl border border-[#DFD5C3] bg-[#F5ECDD] px-4 py-3 text-xs font-semibold text-[#8C5F20]">
          {statusBanner}
        </div>
      )}

      {/* Alerts & Seat Transfers Section */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#2B2118]">{c.alertsTitle}</h2>
            <span className="rounded-full bg-[#A8762E] px-2.5 py-0.5 text-xs font-bold text-white">
              {unreadCount} {c.unreadBadge}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {alerts.length === 0 ? (
              <p className="text-xs text-[#635447]">{c.noAlerts}</p>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`rounded-2xl border p-3.5 text-xs ${
                    alert.is_read
                      ? 'border-[#DFD5C3]/60 bg-[#F7F3EB]/40 text-[#635447]'
                      : 'border-[#A8762E] bg-[#F5ECDD]/70 text-[#2B2118]'
                  }`}
                >
                  <div className="font-bold">{alert.title}</div>
                  <p className="mt-1">{alert.body}</p>
                  {!alert.is_read && (
                    <button
                      type="button"
                      onClick={() => handleMarkAlertRead(alert.id)}
                      className="mt-2 font-semibold text-[#8C5F20] underline"
                    >
                      {c.markAsRead}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6 lg:col-span-7">
          <h2 className="text-lg font-bold text-[#2B2118]">{c.reservationsTitle}</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-[#DFD5C3] text-left text-xs">
              <thead>
                <tr className="text-[#635447]">
                  <th className="py-2 pr-3">{c.tableStudent}</th>
                  <th className="px-3 py-2">{c.tableSeats}</th>
                  <th className="px-3 py-2">{c.tableAmount}</th>
                  <th className="px-3 py-2">{c.tableTransferRef}</th>
                  <th className="px-3 py-2">{c.tableStatus}</th>
                  <th className="py-2 pl-3 text-right">{c.tableAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFD5C3]/60">
                {reservations.map((res) => (
                  <tr key={res.id}>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold text-[#2B2118]">{res.student_name}</div>
                      <div className="text-[#635447]">{res.student_email}</div>
                    </td>
                    <td className="px-3 py-2.5 font-semibold">{res.seats_requested}</td>
                    <td className="px-3 py-2.5 font-bold">${res.amount_usd}</td>
                    <td className="px-3 py-2.5 font-mono text-[#8C5F20]">
                      {res.receipt_code || res.transfer_reference}
                    </td>
                    <td className="px-3 py-2.5">
                      {res.status === 'confirmed' ? (
                        <span className="rounded-full bg-[#F5ECDD] px-2 py-0.5 font-semibold text-[#8C5F20]">
                          {c.statusApproved}
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#EDE6D8] px-2 py-0.5 font-medium text-[#635447]">
                          {c.statusPending}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 text-right">
                      {res.status !== 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => handleConfirmReservation(res.id)}
                          className="rounded-lg bg-[#A8762E] px-2.5 py-1 font-semibold text-white hover:bg-[#8C5F20]"
                        >
                          {c.approveBtn}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Profile Editor & Class Manager */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Profile Form */}
        {teacher && (
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-3xl border border-[#DFD5C3] bg-white p-6 lg:col-span-5"
          >
            <h2 className="text-xl font-bold text-[#2B2118]">{c.editProfileTitle}</h2>

            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.displayName}</label>
              <input
                type="text"
                value={teacher.name}
                onChange={(e) => setTeacher({ ...teacher, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">{c.city}</label>
                <input
                  type="text"
                  value={teacher.city}
                  onChange={(e) => setTeacher({ ...teacher, city: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">{c.district}</label>
                <input
                  type="text"
                  value={teacher.district}
                  onChange={(e) => setTeacher({ ...teacher, district: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">
                  {c.hourlyRateUsd}
                </label>
                <input
                  type="number"
                  value={teacher.hourly_rate_usd}
                  onChange={(e) =>
                    setTeacher({ ...teacher, hourly_rate_usd: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">{c.yearsExp}</label>
                <input
                  type="number"
                  value={teacher.years_experience}
                  onChange={(e) =>
                    setTeacher({ ...teacher, years_experience: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.specialties}</label>
              <input
                type="text"
                value={specialtiesInput}
                onChange={(e) => setSpecialtiesInput(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.bioEn}</label>
              <textarea
                rows={3}
                value={teacher.bio?.en || ''}
                onChange={(e) =>
                  setTeacher({
                    ...teacher,
                    bio: { ...teacher.bio, en: e.target.value },
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">
                {c.paymentInstructions}
              </label>
              <input
                type="text"
                value={teacher.payment_instructions || ''}
                onChange={(e) =>
                  setTeacher({ ...teacher, payment_instructions: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full rounded-xl bg-[#2B2118] px-5 py-2.5 text-xs font-semibold text-[#F7F3EB] hover:bg-[#8C5F20]"
            >
              {savingProfile ? c.savingProfileBtn : c.saveProfileBtn}
            </button>
          </form>
        )}

        {/* Class Builder + List */}
        <div className="space-y-6 lg:col-span-7">
          <form
            onSubmit={handleSaveClass}
            className="space-y-4 rounded-3xl border border-[#DFD5C3] bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#2B2118]">
                {editingClassId ? c.editClassTitle : c.addClassTitle}
              </h2>
              {editingClassId && (
                <button
                  type="button"
                  onClick={resetClassForm}
                  className="text-xs font-semibold text-[#8C5F20] underline"
                >
                  {c.cancelEdit}
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder={c.titleEnPlaceholder}
                value={classTitleEn}
                onChange={(e) => setClassTitleEn(e.target.value)}
                className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                placeholder={c.titleZhPlaceholder}
                value={classTitleZh}
                onChange={(e) => setClassTitleZh(e.target.value)}
                className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                placeholder={c.titleEsPlaceholder}
                value={classTitleEs}
                onChange={(e) => setClassTitleEs(e.target.value)}
                className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <select
                value={classStyle}
                onChange={(e) => setClassStyle(e.target.value as YogaStyle)}
                className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium"
              >
                {(
                  [
                    'Vinyasa',
                    'Hatha',
                    'Yin',
                    'Ashtanga',
                    'Restorative',
                    'Power Yoga',
                    'Prenatal',
                  ] as YogaStyle[]
                ).map((st) => (
                  <option key={st} value={st}>
                    {c.styleLabels?.[st] ?? st}
                  </option>
                ))}
              </select>

              <select
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value as YogaLevel)}
                className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium"
              >
                {(['Beginner', 'Intermediate', 'All Levels'] as YogaLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {c.levelLabels?.[lvl] ?? lvl}
                  </option>
                ))}
              </select>

              <select
                value={classFormat}
                onChange={(e) => setClassFormat(e.target.value as 'In-Person' | 'Online')}
                className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium"
              >
                {(['In-Person', 'Online'] as const).map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {c.classFormatLabels?.[fmt] ?? fmt}
                  </option>
                ))}
              </select>

              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value as TimeSlot)}
                className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-medium"
              >
                {(['Morning', 'Afternoon', 'Evening', 'Weekends'] as TimeSlot[]).map((slot) => (
                  <option key={slot} value={slot}>
                    {c.timeSlotLabels?.[slot] ?? slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder={c.studioPlaceholder}
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                placeholder={c.timePlaceholder}
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
              />
            </div>

              <div className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2.5 sm:col-span-2">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {WEEKDAYS.map((day) => {
                    const checked = selectedDays.includes(day);
                    return (
                      <label
                        key={day}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#2B2118]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleDay(day)}
                          className="h-3.5 w-3.5 rounded border-[#DFD5C3] text-[#A8762E] focus:ring-[#A8762E]"
                        />
                        <span>{day}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="block text-[11px] font-semibold text-[#635447]">
                  {c.priceLabel}
                </label>
                <input
                  type="number"
                  min={1}
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#635447]">
                  {c.durationLabel}
                </label>
                <input
                  type="number"
                  min={15}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#8C5F20]">
                  {c.maxSeatsLabel}
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={maxCapacity}
                  onChange={(e) => setMaxCapacity(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3 py-2 text-sm font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#2B2118]">
                  {c.spotsLeftLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={maxCapacity}
                  value={spotsLeft}
                  onChange={(e) => setSpotsLeft(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingClass}
              className="rounded-xl bg-[#A8762E] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#8C5F20]"
            >
              {savingClass
                ? c.savingClassBtn
                : editingClassId
                  ? c.updateClassBtn
                  : c.publishClassBtn}
            </button>
          </form>

          {/* Existing Teacher Classes */}
          <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6">
            <h3 className="text-lg font-bold text-[#2B2118]">
              {c.scheduledClassesPrefix} ({classes.length})
            </h3>
            <div className="mt-4 space-y-3">
              {classes.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB]/50 p-4 text-xs"
                >
                  <div>
                    <div className="text-sm font-bold text-[#2B2118]">
                      {item.title?.[locale] || item.title?.en}
                    </div>
                    <div className="text-[#635447]">
                      {item.style} · {item.schedule_day} {item.schedule_time} · ${item.price_usd}
                    </div>
                    <div className="mt-0.5 font-semibold text-[#8C5F20]">
                      {c.seatsLeftLabel} {item.spots_left} {c.leftOfLabel} {item.max_capacity}{' '}
                      {c.maxLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startEditClass(item)}
                    className="rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-1.5 font-semibold text-[#2B2118] hover:border-[#A8762E]"
                  >
                    {c.editBtn}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}