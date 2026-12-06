
'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Link from 'next/link';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { ALL_CLASSES, ALL_TEACHERS } from '@/lib/mock-data';
import { useLanguage } from '@/components/LanguageProvider';
import { DAY_KEYS, translations } from '@/lib/translations';

const RECEIPTS_BUCKET = 'payment-receipts';
const MAX_RECEIPT_SIZE = 5 * 1024 * 1024;

interface YogiProfileView {
  id: string;
  user_id?: string | null;
  slug: string;
  name: string;
  avatar_url: string;
  city: string;
  district: string;
  country: string;
  specialties: string[];
  languages: string[];
  availability: string[];
  class_formats: string[];
  certification: string;
  years_experience: number;
  rating: number;
  review_count: number;
  hourly_rate_usd: number;
  bio: { en?: string; 'zh-TW'?: string; es?: string };
  bank_details: string;
}

interface YogiClassEvent {
  id: string;
  slug: string;
  title: { en?: string; 'zh-TW'?: string; es?: string };
  style: string;
  level: string;
  class_format: string;
  studio_name: string;
  schedule_day: string;
  schedule_time: string;
  duration_minutes: number;
  price_usd: number;
  spots_left: number;
  max_capacity: number;
}

interface ReservationRecord {
  id: string;
  student_name: string;
  student_email: string;
  seats_requested: number;
  amount_usd: number;
  receipt_code: string;
  status: 'pending_verification' | 'confirmed' | 'cancelled';
}

const isUuid = (value: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export default function YogiDetailClient({ slug }: { slug: string }) {
  const { locale, pick } = useLanguage();
  const c = translations[locale].yogiProfile;

  const [yogi, setYogi] = useState<YogiProfileView | null>(null);
  const [classes, setClasses] = useState<YogiClassEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedDay, setSelectedDay] = useState('ALL');
  const [activeClass, setActiveClass] = useState<YogiClassEvent | null>(null);
  const [step, setStep] = useState<1 | 2>(1);

  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [receiptCode, setReceiptCode] = useState('');

  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptFileName, setReceiptFileName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submittedReservation, setSubmittedReservation] =
    useState<ReservationRecord | null>(null);

  // Load teacher and classes
  useEffect(() => {
    let active = true;

    async function loadYogiAndClasses() {
      setLoading(true);

      try {
        const supabase = getSupabaseBrowserClient();

        const { data: dbYogi } = await supabase
          .from('teachers')
          .select('*')
          .eq('slug', slug)
          .maybeSingle();

        if (!active) return;

        if (dbYogi) {
          setYogi({
            id: dbYogi.id,
            user_id: dbYogi.user_id,
            slug: dbYogi.slug,
            name: dbYogi.name,
            avatar_url: dbYogi.avatar_url,
            city: dbYogi.city,
            district: dbYogi.district,
            country: dbYogi.country,
            specialties: dbYogi.specialties || [],
            languages: dbYogi.languages || ['en'],
            availability: dbYogi.availability || [],
            class_formats: dbYogi.class_formats || ['In-Person'],
            certification: dbYogi.certification || 'RYT-200',
            years_experience: dbYogi.years_experience || 3,
            rating: Number(dbYogi.rating) || 5,
            review_count: dbYogi.review_count || 0,
            hourly_rate_usd: dbYogi.hourly_rate_usd || 40,
            bio: dbYogi.bio || {},
            bank_details:
              dbYogi.bank_details ||
              dbYogi.payment_instructions ||
              'Bank Transfer: Contact instructor for account number.',
          });

          const { data: dbClasses } = await supabase
            .from('classes')
            .select('*')
            .eq('teacher_slug', slug);

          if (active && dbClasses && dbClasses.length > 0) {
            setClasses(dbClasses as YogiClassEvent[]);
            return;
          }
        }

        const mockYogi = ALL_TEACHERS.find((t) => t.slug === slug);

        if (mockYogi && active) {
          setYogi({
            id: mockYogi.id,
            slug: mockYogi.slug,
            name: mockYogi.name,
            avatar_url: mockYogi.avatarUrl,
            city: mockYogi.city,
            district: mockYogi.district,
            country: mockYogi.country,
            specialties: mockYogi.specialties,
            languages: mockYogi.languages,
            availability: mockYogi.availability,
            class_formats: mockYogi.classFormats,
            certification: mockYogi.certification,
            years_experience: mockYogi.yearsExperience,
            rating: mockYogi.rating,
            review_count: mockYogi.reviewCount,
            hourly_rate_usd: mockYogi.hourlyRateUsd,
            bio: mockYogi.bio,
            bank_details: `Bank Transfer (${mockYogi.city}): Account #NIRAYA-${mockYogi.slug.toUpperCase()}`,
          });

          const mockClasses: YogiClassEvent[] = ALL_CLASSES
            .filter((item) => item.teacherSlug === slug)
            .map((item) => ({
              id: item.id,
              slug: item.slug,
              title: item.title,
              style: item.style,
              level: item.level,
              class_format: item.classFormat,
              studio_name: item.studioName,
              schedule_day: item.scheduleDay,
              schedule_time: item.scheduleTime,
              duration_minutes: item.durationMinutes,
              price_usd: item.priceUsd,
              spots_left: item.spotsLeft,
              max_capacity: item.maxCapacity,
            }));

          if (mockClasses.length > 0) {
            setClasses(mockClasses);
          } else {
            setClasses([
              {
                id: `sample-${mockYogi.slug}-1`,
                slug: `${mockYogi.slug}-morning-flow`,
                title: {
                  en: `${mockYogi.specialties[0] || 'Vinyasa'} Morning Session`,
                  'zh-TW': `${mockYogi.specialties[0] || 'Vinyasa'} 晨間課程`,
                  es: `Sesión Matinal de ${mockYogi.specialties[0] || 'Vinyasa'}`,
                },
                style: mockYogi.specialties[0] || 'Vinyasa',
                level: 'All Levels',
                class_format: mockYogi.classFormats[0] || 'In-Person',
                studio_name: `${mockYogi.city} Shala`,
                schedule_day: 'Tue & Thu',
                schedule_time: '08:00 AM',
                duration_minutes: 60,
                price_usd: Math.max(15, Math.round(mockYogi.hourlyRateUsd * 0.45)),
                spots_left: 6,
                max_capacity: 14,
              },
              {
                id: `sample-${mockYogi.slug}-2`,
                slug: `${mockYogi.slug}-evening-unwind`,
                title: {
                  en: 'Evening Alignment & Breathwork',
                  'zh-TW': '晚間正位與呼吸練習',
                  es: 'Alineación Vespertina y Respiración',
                },
                style: mockYogi.specialties[1] || 'Hatha',
                level: 'Beginner',
                class_format: 'In-Person',
                studio_name: `${mockYogi.district} Studio`,
                schedule_day: 'Wed & Fri',
                schedule_time: '06:30 PM',
                duration_minutes: 60,
                price_usd: Math.max(15, Math.round(mockYogi.hourlyRateUsd * 0.45)),
                spots_left: 5,
                max_capacity: 12,
              },
            ]);
          }
        }
      } catch (error) {
        console.error('Error loading teacher:', error);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadYogiAndClasses();

    return () => {
      active = false;
    };
  }, [slug]);

  // Check reservation approval status
  useEffect(() => {
    if (!submittedReservation || submittedReservation.status === 'confirmed') return;
    if (!isUuid(submittedReservation.id)) return;

    const reservationId = submittedReservation.id;

    const timer = window.setInterval(async () => {
      const supabase = getSupabaseBrowserClient();

      const { data } = await supabase
        .from('seat_reservations')
        .select('status')
        .eq('id', reservationId)
        .maybeSingle();

      if (data?.status === 'confirmed') {
        setSubmittedReservation((prev) =>
          prev ? { ...prev, status: 'confirmed' } : null
        );
      }

      if (data?.status === 'cancelled') {
        setSubmittedReservation((prev) =>
          prev ? { ...prev, status: 'cancelled' } : null
        );
      }
    }, 4000);

    return () => window.clearInterval(timer);
  }, [submittedReservation]);

  const filteredClasses = useMemo(() => {
    if (selectedDay === 'ALL') return classes;

    return classes.filter((item) =>
      item.schedule_day.toLowerCase().includes(selectedDay.toLowerCase())
    );
  }, [classes, selectedDay]);

  const handleSelectClass = (ev: YogiClassEvent) => {
    setActiveClass(ev);
    setStep(1);
    setSeatsRequested(1);
    setErrorMsg('');
    setSuccessMsg('');
    setSubmittedReservation(null);
    setReceiptFile(null);
    setReceiptFileName('');
    setReceiptCode('');
    setStudentName('');
    setStudentEmail('');
  };

  // Select and validate receipt
  const handleReceiptFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
    ];

    if (!allowedTypes.includes(file.type)) {
      setErrorMsg('Please upload a JPG, PNG, WebP image, or PDF file.');
      setReceiptFile(null);
      setReceiptFileName('');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_RECEIPT_SIZE) {
      setErrorMsg('The receipt file must be smaller than 5 MB.');
      setReceiptFile(null);
      setReceiptFileName('');
      e.target.value = '';
      return;
    }

    setErrorMsg('');
    setReceiptFile(file);
    setReceiptFileName(file.name);

    if (!receiptCode.trim()) {
      setReceiptCode(`FILE-${file.name.replace(/\s+/g, '-').slice(0, 24)}`);
    }
  };

  // Upload receipt to private Supabase Storage bucket
  const uploadReceipt = async (
    supabase: ReturnType<typeof getSupabaseBrowserClient>,
    classId: string
  ): Promise<string | null> => {
    if (!receiptFile) return null;

    const extension = receiptFile.name.split('.').pop()?.toLowerCase() || 'file';
    const safeExtension = extension.replace(/[^a-z0-9]/g, '') || 'file';

    const filePath = `${classId}/${crypto.randomUUID()}.${safeExtension}`;

    const { error } = await supabase.storage
      .from(RECEIPTS_BUCKET)
      .upload(filePath, receiptFile, {
        cacheControl: '3600',
        upsert: false,
        contentType: receiptFile.type,
      });

    if (error) throw error;

    return filePath;
  };

  // Submit reservation, receipt, and teacher notification
  const handleSubmitReceipt = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!activeClass || !yogi) return;

    if (!studentName.trim() || !studentEmail.trim() || !receiptCode.trim()) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    if (seatsRequested < 1 || seatsRequested > activeClass.spots_left) {
      setErrorMsg('The requested number of seats is not available.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    const totalAmount = seatsRequested * activeClass.price_usd;
    const finalReceipt = receiptCode.trim();

    let uploadedReceiptPath: string | null = null;

    try {
      const isDatabaseClass = isUuid(activeClass.id);

      if (!isDatabaseClass) {
        if (receiptFile) {
          throw new Error(
            'Receipt uploads are only available for published classes. Please select a published class.'
          );
        }

        // Mock classes do not have a database reservation.
        setClasses((prev) =>
          prev.map((item) =>
            item.id === activeClass.id
              ? {
                  ...item,
                  spots_left: Math.max(0, item.spots_left - seatsRequested),
                }
              : item
          )
        );

        setActiveClass((prev) =>
          prev
            ? {
                ...prev,
                spots_left: Math.max(0, prev.spots_left - seatsRequested),
              }
            : null
        );

        setSubmittedReservation({
          id: `local-${Date.now()}`,
          student_name: studentName.trim(),
          student_email: studentEmail.trim(),
          seats_requested: seatsRequested,
          amount_usd: totalAmount,
          receipt_code: finalReceipt,
          status: 'pending_verification',
        });

        setSuccessMsg('Your reservation was submitted successfully.');
        return;
      }

      const supabase = getSupabaseBrowserClient();

      // 1. Upload the receipt first, if a file was selected.
      uploadedReceiptPath = await uploadReceipt(supabase, activeClass.id);

      // 2. Create the reservation and retrieve its actual database ID.
      const { data: reservation, error: reservationError } = await supabase
        .from('seat_reservations')
        .insert({
          class_id: activeClass.id,
          student_name: studentName.trim(),
          student_email: studentEmail.trim(),
          seats_requested: seatsRequested,
          amount_usd: totalAmount,
          payment_method: 'Bank Transfer',
          transfer_reference: finalReceipt,
          receipt_code: finalReceipt,
          receipt_image_path: uploadedReceiptPath,
          notes: receiptFileName
            ? `Uploaded receipt: ${receiptFileName}`
            : null,
        })
        .select('id, status')
        .single();

      if (reservationError) {
        throw reservationError;
      }

      if (!reservation?.id) {
        throw new Error('The reservation was created, but its ID was not returned.');
      }

      // 3. Create the teacher alert using the real reservation ID.
      // teacher_user_id references auth.users(id), so use yogi.user_id.
      if (yogi.user_id && isUuid(yogi.user_id)) {
          
      } else {
        console.error(
          'Teacher alert was not created: the teacher profile has no valid user_id.',
          yogi.user_id
        );
      }

      // 4. Update available seats in the UI.
      setClasses((prev) =>
        prev.map((item) =>
          item.id === activeClass.id
            ? {
                ...item,
                spots_left: Math.max(0, item.spots_left - seatsRequested),
              }
            : item
        )
      );

      setActiveClass((prev) =>
        prev
          ? {
              ...prev,
              spots_left: Math.max(0, prev.spots_left - seatsRequested),
            }
          : null
      );

      // 5. Display the reservation confirmation/pending state.
      setSubmittedReservation({
        id: reservation.id,
        student_name: studentName.trim(),
        student_email: studentEmail.trim(),
        seats_requested: seatsRequested,
        amount_usd: totalAmount,
        receipt_code: finalReceipt,
        status:
          (reservation.status as ReservationRecord['status']) ||
          'pending_verification',
      });

      setSuccessMsg('Your reservation was submitted successfully.');
    } catch (err) {
      console.error('Reservation submission error:', err);

      // If a receipt was uploaded but reservation creation failed,
      // remove the unused file from Storage.
      if (uploadedReceiptPath) {
        try {
          const supabase = getSupabaseBrowserClient();

          const { error: cleanupError } = await supabase.storage
            .from(RECEIPTS_BUCKET)
            .remove([uploadedReceiptPath]);

          if (cleanupError) {
            console.error('Receipt cleanup failed:', cleanupError);
          }
        } catch (cleanupError) {
          console.error('Receipt cleanup exception:', cleanupError);
        }
      }

      setErrorMsg(err instanceof Error ? err.message : c.errorGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-sm text-[#635447]">
        {c.loading}
      </div>
    );
  }

  if (!yogi) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#2B2118]">{c.notFound}</h1>
        <Link
          href="/yogis"
          className="mt-4 inline-block rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white"
        >
          {c.backToYogis}
        </Link>
      </div>
    );
  }

  const localizedBio =
    yogi.bio?.[locale] ||
    yogi.bio?.en ||
    yogi.bio?.['zh-TW'] ||
    yogi.bio?.es ||
    '';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/yogis"
        className="inline-block text-xs font-semibold text-[#8C5F20] hover:underline"
      >
        {c.backToYogis}
      </Link>

      {/* Yogi Profile Header */}
      <div className="mt-4 rounded-3xl border border-[#DFD5C3] bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-5">
            <img
              src={yogi.avatar_url}
              alt={yogi.name}
              className="h-20 w-20 rounded-full object-cover ring-2 ring-[#A8762E]"
            />

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-[#2B2118] sm:text-3xl">
                  {yogi.name}
                </h1>

                <span className="rounded-full bg-[#F5ECDD] px-3 py-0.5 text-xs font-semibold text-[#8C5F20]">
                  {yogi.certification} · {yogi.years_experience} {c.yrs}
                </span>
              </div>

              <p className="mt-1 text-sm text-[#635447]">
                {yogi.district}, {yogi.city}, {yogi.country} · ★{' '}
                {yogi.rating.toFixed(1)} ({yogi.review_count})
              </p>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#2B2118]">
                {localizedBio}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {yogi.specialties.map((spec) => (
                  <span
                    key={spec}
                    className="rounded-md bg-[#F5ECDD] px-2.5 py-0.5 text-xs font-semibold text-[#8C5F20]"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB] p-4 text-right">
            <span className="block text-xs text-[#635447]">
              {c.privateRate}
            </span>
            <span className="text-2xl font-bold text-[#2B2118]">
              ${yogi.hourly_rate_usd}
            </span>
            <span className="text-xs text-[#635447]"> {c.perHr}</span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Class List */}
        <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6 shadow-xs lg:col-span-7">
          <h2 className="text-xl font-bold text-[#2B2118]">
            {c.classesHeading}
          </h2>
          <p className="mt-1 text-xs text-[#635447]">{c.classesHint}</p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedDay('ALL')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedDay === 'ALL'
                  ? 'bg-[#2B2118] text-[#F7F3EB]'
                  : 'bg-[#F7F3EB] text-[#635447] hover:bg-[#EDE6D8]'
              }`}
            >
              {c.allDays}
            </button>

            {DAY_KEYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedDay === day
                    ? 'bg-[#A8762E] text-white'
                    : 'bg-[#F7F3EB] text-[#635447] hover:bg-[#EDE6D8]'
                }`}
              >
                {c.days[day]}
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-3">
            {filteredClasses.length === 0 ? (
              <div className="rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB]/50 p-6 text-center text-xs text-[#635447]">
                {c.noClassesForDay}
              </div>
            ) : (
              filteredClasses.map((ev) => {
                const isSelected = activeClass?.id === ev.id;

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handleSelectClass(ev)}
                    className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-[#A8762E] bg-[#F5ECDD]'
                        : 'border-[#DFD5C3] bg-[#F7F3EB]/40 hover:border-[#A8762E] hover:bg-white'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-[#2B2118]">
                        {pick({
                          en: ev.title.en || ev.slug,
                          'zh-TW': ev.title['zh-TW'] || ev.title.en || ev.slug,
                          es: ev.title.es || ev.title.en || ev.slug,
                        })}
                      </div>

                      <div className="mt-0.5 text-xs text-[#635447]">
                        {ev.schedule_day} · {ev.schedule_time} (
                        {ev.duration_minutes} {c.min}) · {ev.studio_name}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-sm font-bold text-[#2B2118]">
                        ${ev.price_usd}
                      </div>
                      <div className="text-xs font-semibold text-[#8C5F20]">
                        {ev.spots_left} / {ev.max_capacity} {c.seatsLeft}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Reservation Form */}
        <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="text-xl font-bold text-[#2B2118]">
            {c.reservationTitle}
          </h2>

          {!activeClass ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[#DFD5C3] bg-[#F7F3EB]/60 p-6 text-center text-xs text-[#635447]">
              {c.selectClassPrompt}
            </div>
          ) : submittedReservation ? (
            <div className="mt-5 space-y-4">
              {submittedReservation.status === 'confirmed' ? (
                <div className="rounded-2xl border border-[#A8762E] bg-[#F5ECDD] p-5">
                  <div className="text-sm font-bold text-[#2B2118]">
                    {c.approvedTitle}
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#2B2118]">
                    {c.approvedBody}{' '}
                    <span className="font-mono font-semibold">
                      ({submittedReservation.receipt_code})
                    </span>
                  </p>

                  <p className="mt-3 text-xs font-medium text-[#8C5F20]">
                    {c.gearInvite}
                  </p>

                  <Link
                    href="/products"
                    className="mt-4 inline-block rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
                  >
                    {c.gearCta}
                  </Link>
                </div>
              ) : submittedReservation.status === 'cancelled' ? (
                <div className="rounded-2xl border border-[#B85D43]/40 bg-[#B85D43]/10 p-5">
                  <div className="text-sm font-bold text-[#B85D43]">
                    Reservation cancelled
                  </div>
                  <p className="mt-1.5 text-xs text-[#635447]">
                    Your reservation was cancelled. Please contact the instructor if you need assistance.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB] p-5">
                  <div className="text-sm font-bold text-[#2B2118]">
                    {c.pendingTitle}
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#635447]">
                    {c.pendingBody}{' '}
                    <span className="font-mono font-bold text-[#2B2118]">
                      ({submittedReservation.receipt_code})
                    </span>
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      setSubmittedReservation((prev) =>
                        prev ? { ...prev, status: 'confirmed' } : null
                      )
                    }
                    className="mt-4 rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-2 text-[11px] font-semibold text-[#635447] hover:border-[#A8762E] hover:text-[#2B2118]"
                  >
                    {c.previewApproved}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB] p-4 text-xs">
                <div className="font-bold text-[#2B2118]">
                  {pick({
                    en: activeClass.title.en || activeClass.slug,
                    'zh-TW':
                      activeClass.title['zh-TW'] ||
                      activeClass.title.en ||
                      activeClass.slug,
                    es:
                      activeClass.title.es ||
                      activeClass.title.en ||
                      activeClass.slug,
                  })}
                </div>

                <div className="mt-0.5 text-[#635447]">
                  {activeClass.schedule_day} · {activeClass.schedule_time} ·{' '}
                  {activeClass.spots_left} {c.seatsLeft}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={`rounded-xl py-2 text-center ${
                    step === 1
                      ? 'bg-[#A8762E] text-white'
                      : 'bg-[#F7F3EB] text-[#635447]'
                  }`}
                >
                  {c.step1Tab}
                </button>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className={`rounded-xl py-2 text-center ${
                    step === 2
                      ? 'bg-[#A8762E] text-white'
                      : 'bg-[#F7F3EB] text-[#635447]'
                  }`}
                >
                  {c.step2Tab}
                </button>
              </div>

              {step === 1 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#2B2118]">
                        {c.seatsLabel} ({activeClass.spots_left})
                      </label>

                      <input
                        type="number"
                        min={1}
                        max={Math.max(1, activeClass.spots_left)}
                        value={seatsRequested}
                        onChange={(e) =>
                          setSeatsRequested(
                            Math.max(
                              1,
                              Math.min(
                                Math.max(1, activeClass.spots_left),
                                Number(e.target.value)
                              )
                            )
                          )
                        }
                        className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#2B2118]">
                        {c.totalLabel}
                      </label>

                      <div className="mt-1 rounded-xl border border-[#DFD5C3] bg-[#F5ECDD] px-3 py-2 text-xs font-bold text-[#2B2118]">
                        ${seatsRequested * activeClass.price_usd} USD
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#DFD5C3] bg-[#F5ECDD]/60 p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#8C5F20]">
                      {yogi.name} · {c.bankHeading}
                    </div>

                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[#2B2118]">
                      {yogi.bank_details}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={activeClass.spots_left <= 0}
                    onClick={() => setStep(2)}
                    className="w-full rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20] disabled:opacity-50"
                  >
                    {activeClass.spots_left <= 0 ? c.classFull : c.step1Next}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitReceipt} className="space-y-3.5">
                  {errorMsg && (
                    <div className="rounded-xl bg-[#B85D43]/10 px-3.5 py-2 text-xs font-semibold text-[#B85D43]">
                      {errorMsg}
                    </div>
                  )}

                  {successMsg && (
                    <div className="rounded-xl bg-green-50 px-3.5 py-2 text-xs font-semibold text-green-700">
                      {successMsg}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#2B2118]">
                      {c.nameLabel}
                    </label>

                    <input
                      type="text"
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B2118]">
                      {c.emailLabel}
                    </label>

                    <input
                      type="email"
                      required
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B2118]">
                      {c.receiptCodeLabel}
                    </label>

                    <input
                      type="text"
                      required
                      value={receiptCode}
                      onChange={(e) => setReceiptCode(e.target.value)}
                      placeholder={c.receiptCodePlaceholder}
                      className="mt-1 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-[#2B2118]">
                      {c.uploadLabel}
                    </span>

                    <label className="mt-1.5 flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-dashed border-[#A8762E]/70 bg-[#F7F3EB]/60 px-4 py-3 transition hover:border-[#A8762E] hover:bg-[#F5ECDD]/50">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#2B2118]">
                          {receiptFileName
                            ? `${c.attachedPrefix} ${receiptFileName}`
                            : c.uploadHint}
                        </div>
                        <div className="mt-1 text-[10px] text-[#635447]">
                          JPG, PNG, WebP or PDF · Max 5 MB
                        </div>
                      </div>

                      <span className="shrink-0 rounded-xl bg-[#A8762E] px-3 py-1.5 text-[11px] font-semibold text-white">
                        {receiptFileName ? c.changeFile : c.chooseFile}
                      </span>

                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={handleReceiptFileChange}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="rounded-xl border border-[#DFD5C3] bg-white px-4 py-2.5 text-xs font-semibold text-[#2B2118]"
                    >
                      {c.backBtn}
                    </button>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 rounded-xl bg-[#A8762E] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20] disabled:opacity-60"
                    >
                      {submitting
                        ? c.submittingBtn
                        : `${c.submitBtn} ($${seatsRequested * activeClass.price_usd})`}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
