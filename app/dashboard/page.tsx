'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { translations } from '@/lib/translations';
import { CertificationLevel, ClassFormat, Locale, TimeSlot, YogaLevel, YogaStyle } from '@/lib/types';

const WEEKDAY_KEYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

type WeekdayKey = (typeof WEEKDAY_KEYS)[number];

interface TeacherRow {
  id: string;
  user_id: string;
  slug: string;
  name: string;
  city: string;
  district: string;
  country: string;
  avatar_url: string | null;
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

interface LocationRow {
  id: string;
  teacher_user_id: string;
  location_name: string;
  address: string;
  city: string;
  district: string | null;
  country: string;
  created_at: string;
  updated_at: string;
}

interface ClassRow {
  studio_name: string;
  city: string;
  location_id: string | null;
  image_path: string | null;
  cover_url: string | null;
  id: string;
  slug: string;
  title: { en: string; 'zh-TW': string; es: string };
  description: { en: string; 'zh-TW': string; es: string };
  style: YogaStyle;
  level: YogaLevel;
  class_format: 'In-Person' | 'Online';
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
  // Reusable locations
  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [locationName, setLocationName] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [locationCity, setLocationCity] = useState('Taipei');
  const [locationDistrict, setLocationDistrict] = useState('');
  const [locationCountry, setLocationCountry] = useState('Taiwan');
  const [editingLocationId, setEditingLocationId] = useState<string | null>(null);
  const [editLocName, setEditLocName] = useState('');
  const [editLocAddress, setEditLocAddress] = useState('');
  const [editLocCity, setEditLocCity] = useState('Taipei');
  const [editLocDistrict, setEditLocDistrict] = useState('');
  const [editLocCountry, setEditLocCountry] = useState('Taiwan');
  const [savingEditedLocation, setSavingEditedLocation] = useState(false);
  // Class image
  const [classImage, setClassImage] = useState<File | null>(null);
  const [existingImagePath, setExistingImagePath] = useState<string | null>(null);
  const { locale } = useLanguage();
  const c: any = translations[locale]?.yogiDashboard ?? translations.en.yogiDashboard;
const startEditLocation = (loc: LocationRow) => {
    setEditingLocationId(loc.id);
    setEditLocName(loc.location_name);
    setEditLocAddress(loc.address);
    setEditLocCity(loc.city);
    setEditLocDistrict(loc.district || '');
    setEditLocCountry(loc.country);
  };

  const cancelEditLocation = () => {
    setEditingLocationId(null);
    setEditLocName('');
    setEditLocAddress('');
    setEditLocCity(teacher?.city || 'Taipei');
    setEditLocDistrict('');
    setEditLocCountry('Taiwan');
  };

  const handleUpdateLocation = async (e: React.FormEvent, locationId: string) => {
    e.preventDefault();
    if (!userId) return;

    if (!editLocName.trim() || !editLocAddress.trim() || !editLocCity.trim() || !editLocCountry.trim()) {
      setStatusBanner(c.locationRequired || 'Please complete the location name, address, city and country.');
      return;
    }

    setSavingEditedLocation(true);
    setStatusBanner('');
    const supabase = getSupabaseBrowserClient();

    try {
      const payload = {
        location_name: editLocName.trim(),
        address: editLocAddress.trim(),
        city: editLocCity.trim(),
        district: editLocDistrict.trim() || null,
        country: editLocCountry.trim(),
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('teacher_locations')
        .update(payload)
        .eq('id', locationId)
        .eq('teacher_user_id', userId)
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(error?.message || 'Location could not be updated.');
      }

      const updated = data as LocationRow;
      setLocations((prev) =>
        [...prev.filter((item) => item.id !== updated.id), updated].sort((a, b) =>
          a.location_name.localeCompare(b.location_name)
        )
      );

      // Keep class form fields synced if this location is currently selected in the class form
      if (selectedLocationId === updated.id) {
        setLocationName(updated.location_name);
        setLocationAddress(updated.address);
        setLocationCity(updated.city);
        setLocationDistrict(updated.district || '');
        setLocationCountry(updated.country);
      }

      setEditingLocationId(null);
      setStatusBanner(c.locationSaved || 'Location updated successfully.');
    } catch (error) {
      setStatusBanner(
        `${c.errPrefix || 'Error:'} ${
          error instanceof Error ? error.message : 'Location could not be updated.'
        }`
      );
    } finally {
      setSavingEditedLocation(false);
    }
  };
  const weekdayLabels: Record<WeekdayKey, string> = {
    Monday: (c.weekdayLabels as Partial<Record<WeekdayKey, string>> | undefined)?.Monday ?? 'Monday',
    Tuesday: (c.weekdayLabels as Partial<Record<WeekdayKey, string>> | undefined)?.Tuesday ?? 'Tuesday',
    Wednesday: (c.weekdayLabels as Partial<Record<WeekdayKey, string>> | undefined)?.Wednesday ?? 'Wednesday',
    Thursday: (c.weekdayLabels as Partial<Record<WeekdayKey, string>> | undefined)?.Thursday ?? 'Thursday',
    Friday: (c.weekdayLabels as Partial<Record<WeekdayKey, string>> | undefined)?.Friday ?? 'Friday',
    Saturday: (c.weekdayLabels as Partial<Record<WeekdayKey, string>> | undefined)?.Saturday ?? 'Saturday',
    Sunday: (c.weekdayLabels as Partial<Record<WeekdayKey, string>> | undefined)?.Sunday ?? 'Sunday',
  };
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
  const [scheduleDay, setScheduleDay] = useState('Mon & Wed');
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('Morning');
  const [scheduleTime, setScheduleTime] = useState('08:00 AM');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [priceUsd, setPriceUsd] = useState(20);
  const [maxCapacity, setMaxCapacity] = useState(15);
  const [spotsLeft, setSpotsLeft] = useState(15);
  const [savingClass, setSavingClass] = useState(false);
  const [deletingLocationId, setDeletingLocationId] = useState<string | null>(null);
  const [deletingClassId, setDeletingClassId] = useState<string | null>(null);

  const selectedDays = scheduleDay
    .split(',')
    .map((d) => d.trim())
    .filter(Boolean);

  const handleToggleDay = (day: WeekdayKey) => {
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
    const { data: locationRows, error: locationError } = await supabase
      .from('teacher_locations')
      .select('*')
      .eq('teacher_user_id', uid)
      .order('location_name', { ascending: true });

    if (locationError) {
      setStatusBanner(`${c.errPrefix} ${locationError.message}`);
    }

    setLocations((locationRows as LocationRow[]) || []);
    const { data: tRow } = await supabase
      .from('teachers')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();

    if (tRow) {
      setTeacher(tRow as TeacherRow);
      setSpecialtiesInput((tRow.specialties || []).join(', '));
      setLocationCity(tRow.city || 'Taipei');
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

  const handleSelectLocation = (locationId: string) => {
    setSelectedLocationId(locationId);

    if (locationId === 'new') {
      setSelectedLocationId('');
      setLocationName('');
      setLocationAddress('');
      setLocationCity('Taipei');
      setLocationDistrict('');
      setLocationCountry('Taiwan');
      return;
    }

    const location = locations.find((item) => item.id === locationId);

    if (location) {
      setLocationName(location.location_name);
      setLocationAddress(location.address);
      setLocationCity(location.city);
      setLocationDistrict(location.district || '');
      setLocationCountry(location.country);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!teacher || !userId) return;

    setSavingProfile(true);
    setStatusBanner('');

    const supabase = getSupabaseBrowserClient();

    try {
      const specialties = specialtiesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      let avatarUrl = teacher.avatar_url || null;

      // Upload a new profile image if one was selected
      if (avatarFile) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(avatarFile.type)) {
          throw new Error('Please select a JPG, PNG or WebP image.');
        }

        if (avatarFile.size > 5 * 1024 * 1024) {
          throw new Error('The profile image must be smaller than 5 MB.');
        }

        const extension =
          avatarFile.type === 'image/jpeg'
            ? 'jpg'
            : avatarFile.type === 'image/png'
              ? 'png'
              : 'webp';

        const filePath = `${userId}/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from('teacher-photos')
          .upload(filePath, avatarFile, {
            cacheControl: '3600',
            upsert: false,
            contentType: avatarFile.type,
          });

        if (uploadError) {
          throw new Error(`Image upload failed: ${uploadError.message}`);
        }

        const { data: publicUrlData } = supabase.storage
          .from('teacher-photos')
          .getPublicUrl(filePath);

        avatarUrl = publicUrlData.publicUrl;
      }

      // Save teacher profile information
      const { data: updatedTeacher, error: updateError } = await supabase
        .from('teachers')
        .update({
          name: teacher.name,
          city: teacher.city,
          district: teacher.district,
          country: teacher.country,
          avatar_url: avatarUrl,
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
        .eq('user_id', userId)
        .select('*')
        .single();

      if (updateError) {
        throw new Error(`Profile could not be saved: ${updateError.message}`);
      }

      if (!updatedTeacher) {
        throw new Error('The profile update returned no data.');
      }

      // Update local state with the saved profile
      setTeacher(updatedTeacher as TeacherRow);
      setSpecialtiesInput(specialties.join(', '));

      // Clear selected file after successful upload
      setAvatarFile(null);

      if (avatarUrl) {
        setAvatarPreview(avatarUrl);
      }

      setStatusBanner(c.profileSaved || 'Profile saved successfully.');
    } catch (error) {
      console.error('Profile save error:', error);

      setStatusBanner(
        `${c.errPrefix || 'Error:'} ${
          error instanceof Error ? error.message : 'Something went wrong.'
        }`
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const resetClassForm = () => {
    setEditingClassId(null);
    setClassTitleEn('');
    setClassTitleZh('');
    setClassTitleEs('');
    setClassStyle('Vinyasa');
    setClassLevel('All Levels');
    setClassFormat('In-Person');
    setSelectedLocationId('');
    setLocationName('');
    setLocationAddress('');
    setLocationCity(teacher?.city || 'Taipei');
    setLocationDistrict('');
    setLocationCountry('Taiwan');
    setClassImage(null);
    setExistingImagePath(null);
    setScheduleDay('Mon & Wed');
    setTimeSlot('Morning');
    setScheduleTime('08:00 AM');
    setDurationMinutes(60);
    setPriceUsd(20);
    setMaxCapacity(15);
    setSpotsLeft(15);
  };

  const handleSaveLocation = async () => {
    if (!userId) return;
    if (!locationName.trim() || !locationAddress.trim() || !locationCity.trim() || !locationCountry.trim()) {
      setStatusBanner(c.locationRequired || 'Please complete the location name, address, city and country.');
      return;
    }

    const supabase = getSupabaseBrowserClient();
    const locationPayload = {
      teacher_user_id: userId,
      location_name: locationName.trim(),
      address: locationAddress.trim(),
      city: locationCity.trim(),
      district: locationDistrict.trim() || null,
      country: locationCountry.trim(),
      updated_at: new Date().toISOString(),
    };

    const result = selectedLocationId
      ? await supabase
          .from('teacher_locations')
          .update(locationPayload)
          .eq('id', selectedLocationId)
          .eq('teacher_user_id', userId)
          .select('*')
          .single()
      : await supabase.from('teacher_locations').insert(locationPayload).select('*').single();

    if (result.error || !result.data) {
      setStatusBanner(`${c.errPrefix} ${result.error?.message || 'Location could not be saved.'}`);
      return;
    }

    const savedLocation = result.data as LocationRow;
    setLocations((previous) =>
      [...previous.filter((item) => item.id !== savedLocation.id), savedLocation].sort((a, b) =>
        a.location_name.localeCompare(b.location_name)
      )
    );
    setSelectedLocationId(savedLocation.id);
    setStatusBanner(c.locationSaved || 'Location saved successfully.');
  };

  const startEditClass = (item: ClassRow) => {
    setEditingClassId(item.id);
    setClassTitleEn(item.title?.en || '');
    setClassTitleZh(item.title?.['zh-TW'] || '');
    setClassTitleEs(item.title?.es || '');
    setClassStyle(item.style);
    setClassLevel(item.level);
    setClassFormat(item.class_format);
    setScheduleDay(
      (item.schedule_day || '')
        .split(/[,&]+/)
        .map((day) => day.trim())
        .filter(Boolean)
        .join(', ') || 'Mon, Wed'
    );
    setTimeSlot(item.time_slot);
    setScheduleTime(item.schedule_time || '08:00 AM');
    setDurationMinutes(item.duration_minutes || 60);
    setPriceUsd(item.price_usd || 20);
    setMaxCapacity(item.max_capacity || 15);
    setSpotsLeft(item.spots_left ?? item.max_capacity ?? 15);
    setSelectedLocationId(item.location_id || '');
    setClassImage(null);
    setExistingImagePath(item.image_path || null);

    const savedLocation = locations.find((location) => location.id === item.location_id);
    if (savedLocation) {
      setLocationName(savedLocation.location_name);
      setLocationAddress(savedLocation.address);
      setLocationCity(savedLocation.city);
      setLocationDistrict(savedLocation.district || '');
      setLocationCountry(savedLocation.country);
    } else {
      setLocationName(item.studio_name || '');
      setLocationAddress('');
      setLocationCity(item.city || teacher?.city || 'Taipei');
      setLocationDistrict('');
      setLocationCountry('Taiwan');
    }
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (!classTitleEn.trim()) {
      setStatusBanner('Please enter the class title in English.');
      return;
    }

    const isInPerson = classFormat === 'In-Person';
    if (isInPerson && (!locationName.trim() || !locationAddress.trim() || !locationCity.trim() || !locationCountry.trim())) {
      setStatusBanner(c.locationRequired || 'Please complete the location name, address, city and country.');
      return;
    }

    setSavingClass(true);
    setStatusBanner('');
    const supabase = getSupabaseBrowserClient();

    let savedLocation: LocationRow | null = null;
    if (isInPerson) {
      const locationPayload = {
        teacher_user_id: userId,
        location_name: locationName.trim(),
        address: locationAddress.trim(),
        city: locationCity.trim(),
        district: locationDistrict.trim() || null,
        country: locationCountry.trim(),
        updated_at: new Date().toISOString(),
      };

      const locationResult = selectedLocationId
        ? await supabase
            .from('teacher_locations')
            .update(locationPayload)
            .eq('id', selectedLocationId)
            .eq('teacher_user_id', userId)
            .select('*')
            .single()
        : await supabase.from('teacher_locations').insert(locationPayload).select('*').single();

      if (locationResult.error || !locationResult.data) {
        setSavingClass(false);
        setStatusBanner(`${c.errPrefix} ${locationResult.error?.message || 'Location could not be saved.'}`);
        return;
      }

      savedLocation = locationResult.data as LocationRow;
      setSelectedLocationId(savedLocation.id);
      setLocations((previous) =>
        [...previous.filter((item) => item.id !== savedLocation!.id), savedLocation!].sort((a, b) =>
          a.location_name.localeCompare(b.location_name)
        )
      );
    }

    let imagePath = existingImagePath;
    let uploadedImagePath: string | null = null;
    if (classImage) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(classImage.type)) {
        setSavingClass(false);
        setStatusBanner(c.imageInvalid || 'Please select a valid JPG, PNG or WebP image.');
        return;
      }
      if (classImage.size > 5 * 1024 * 1024) {
        setSavingClass(false);
        setStatusBanner(c.imageTooLarge || 'The image must be smaller than 5 MB.');
        return;
      }

      const extension = classImage.type === 'image/jpeg' ? 'jpg' : classImage.type === 'image/png' ? 'png' : 'webp';
      const newPath = `${userId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from('class-images').upload(newPath, classImage, {
        cacheControl: '3600',
        upsert: false,
        contentType: classImage.type,
      });

      if (uploadError) {
        setSavingClass(false);
        setStatusBanner(`${c.errPrefix} ${uploadError.message}`);
        return;
      }
      imagePath = newPath;
      uploadedImagePath = newPath;
    }

    const existingClass = editingClassId
      ? classes.find((item) => item.id === editingClassId)
      : undefined;

    const imageUrl = imagePath
      ? supabase.storage.from('class-images').getPublicUrl(imagePath).data.publicUrl
      : existingClass?.cover_url ?? null;

    const safeMax = Math.max(1, Number(maxCapacity) || 1);
    const safeSpots = Math.max(0, Math.min(safeMax, Number(spotsLeft) || 0));
    const payload = {
      teacher_user_id: userId,
      teacher_slug: teacher?.slug ?? null,
      teacher_name: teacher?.name ?? 'Instructor',
      teacher_id: teacher?.id ?? null,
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
      studio_name: isInPerson ? savedLocation!.location_name : 'Online',
      city: isInPerson ? savedLocation!.city : teacher?.city || 'Online',
      location_id: savedLocation?.id ?? null,
      image_path: imagePath,
      district: isInPerson ? savedLocation!.district || teacher?.district || 'Central' : teacher?.district || 'Central',
      lat: 25.033,
      lng: 121.5654,
      schedule_day: scheduleDay.trim(),
      time_slot: timeSlot,
      schedule_time: scheduleTime.trim(),
      duration_minutes: Number(durationMinutes) || 60,
      price_usd: Number(priceUsd) || 15,
      max_capacity: safeMax,
      spots_left: safeSpots,
      cover_url: imageUrl,
      featured: false,
    };

    const result = editingClassId
      ? await supabase.from('classes').update(payload).eq('id', editingClassId).eq('teacher_user_id', userId)
      : await supabase.from('classes').insert({
          ...payload,
          slug: `${classTitleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now()}`,
        });

    if (result.error) {
      if (uploadedImagePath) await supabase.storage.from('class-images').remove([uploadedImagePath]);
      setSavingClass(false);
      setStatusBanner(`${c.errSaveClassPrefix} ${result.error.message}`);
      return;
    }

    if (uploadedImagePath && existingImagePath) {
      await supabase.storage.from('class-images').remove([existingImagePath]);
    }

    setSavingClass(false);
    resetClassForm();
    setStatusBanner(c.classSaved);
    await loadDashboard();
  };

  const handleDeleteLocation = async (locationId: string) => {
    if (!userId || !locationId) return;

    const locationToDelete = locations.find((loc) => loc.id === locationId);
    const label = locationToDelete?.location_name || 'this location';

    if (
      !window.confirm(
        c.confirmDeleteLocation ||
          `Are you sure you want to delete "${label}"? Classes linked to it will keep their studio name.`
      )
    ) {
      return;
    }

    setDeletingLocationId(locationId);
    setStatusBanner('');
    const supabase = getSupabaseBrowserClient();

    try {
      const { error: unlinkError } = await supabase
        .from('classes')
        .update({ location_id: null })
        .eq('location_id', locationId)
        .eq('teacher_user_id', userId);

      if (unlinkError) {
        throw new Error(unlinkError.message);
      }

      const { error: deleteError } = await supabase
        .from('teacher_locations')
        .delete()
        .eq('id', locationId)
        .eq('teacher_user_id', userId);

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      setLocations((prev) => prev.filter((item) => item.id !== locationId));
      setClasses((prev) =>
        prev.map((cls) => (cls.location_id === locationId ? { ...cls, location_id: null } : cls))
      );

      if (selectedLocationId === locationId) {
        setSelectedLocationId('');
        setLocationName('');
        setLocationAddress('');
        setLocationCity(teacher?.city || 'Taipei');
        setLocationDistrict('');
        setLocationCountry('Taiwan');
      }

      setStatusBanner(c.locationDeleted || 'Location deleted successfully.');
    } catch (error) {
      setStatusBanner(
        `${c.errPrefix || 'Error:'} ${
          error instanceof Error ? error.message : 'Location could not be deleted.'
        }`
      );
    } finally {
      setDeletingLocationId(null);
    }
  };

  const handleDeleteClass = async (item: ClassRow) => {
    if (!userId) return;

    const title = item.title?.[locale] || item.title?.en || 'this class';
    if (!window.confirm(c.confirmDeleteClass || `Are you sure you want to delete "${title}"?`)) {
      return;
    }

    setDeletingClassId(item.id);
    setStatusBanner('');
    const supabase = getSupabaseBrowserClient();

    try {
      const { error: deleteError } = await supabase
        .from('classes')
        .delete()
        .eq('id', item.id)
        .eq('teacher_user_id', userId);

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      if (item.image_path) {
        await supabase.storage.from('class-images').remove([item.image_path]);
      }

      setClasses((prev) => prev.filter((cls) => cls.id !== item.id));

      if (editingClassId === item.id) {
        resetClassForm();
      }

      setStatusBanner(c.classDeleted || 'Class deleted successfully.');
    } catch (error) {
      setStatusBanner(
        `${c.errPrefix || 'Error:'} ${
          error instanceof Error ? error.message : 'Class could not be deleted.'
        }`
      );
    } finally {
      setDeletingClassId(null);
    }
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
              <label className="block text-xs font-semibold text-[#2B2118]">
                Teacher profile image
              </label>

              <div className="mt-3 flex items-center gap-4">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border border-[#DFD5C3] bg-[#F7F3EB]">
                  {avatarPreview || teacher.avatar_url ? (
                    <img
                      src={avatarPreview || teacher.avatar_url || ''}
                      alt={`${teacher.name} profile`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-center text-xs text-[#8C5F20]">
                      No photo
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;

                      if (!file) return;

                      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                        setStatusBanner('Please select a JPG, PNG or WebP image.');
                        e.target.value = '';
                        return;
                      }

                      if (file.size > 5 * 1024 * 1024) {
                        setStatusBanner('The image must be smaller than 5 MB.');
                        e.target.value = '';
                        return;
                      }

                      if (avatarPreview?.startsWith('blob:')) {
                        URL.revokeObjectURL(avatarPreview);
                      }

                      setAvatarFile(file);
                      setAvatarPreview(URL.createObjectURL(file));
                      setStatusBanner('');
                    }}
                    className="block w-full text-xs text-[#2B2118] file:mr-3 file:rounded-lg file:border-0 file:bg-[#EDE5D8] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#2B2118]"
                  />

                  <p className="mt-2 text-[11px] text-[#8C8175]">
                    JPG, PNG or WebP. Maximum 5 MB.
                  </p>

                  {avatarFile && (
                    <p className="mt-2 break-all text-xs font-semibold text-[#8C5F20]">
                      Selected: {avatarFile.name}
                    </p>
                  )}
                </div>
              </div>
            </div>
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

            <div className="grid gap-3 sm:grid-cols-1">
              {/* Reusable Location Manager: only required for in-person classes */}
              {classFormat === 'In-Person' && (
                <div className="space-y-4 rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB]/50 p-4">
                  <h3 className="text-sm font-bold text-[#2B2118]">
                    {c.locationSectionTitle || 'Class Location'}
                  </h3>

                  {/* Select saved location */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#635447]">
                      {c.selectLocation || 'Choose a saved location'}
                    </label>

                    <select
                      value={selectedLocationId || ''}
                      onChange={(e) => handleSelectLocation(e.target.value)}
                      className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-2.5 text-sm"
                    >
                      <option value="">
                        {c.selectLocationPlaceholder || 'Select a location...'}
                      </option>

                      {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.location_name} — {location.city}
                        </option>
                      ))}

                      <option value="new">
                        + {c.newLocation || 'Add a new location'}
                      </option>
                    </select>
                  </div>

                  {/* Location name */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#635447]">
                      {c.locationNameLabel || 'Location name'}
                    </label>

                    <input
                      type="text"
                      required={classFormat === 'In-Person'}
                      placeholder={c.locationNamePlaceholder || 'Yoga Studio, Park, Beach...'}
                      value={locationName}
                      onChange={(e) => setLocationName(e.target.value)}
                      className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  {/* Address */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#635447]">
                      {c.locationAddressLabel || 'Full address'}
                    </label>

                    <input
                      type="text"
                      required={classFormat === 'In-Person'}
                      placeholder={c.locationAddressPlaceholder || 'Street, building and number'}
                      value={locationAddress}
                      onChange={(e) => setLocationAddress(e.target.value)}
                      className="w-full rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  {/* City / District */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required={classFormat === 'In-Person'}
                      placeholder={c.locationCityPlaceholder || 'City'}
                      value={locationCity}
                      onChange={(e) => setLocationCity(e.target.value)}
                      className="rounded-xl border border-[#DFD5C5] bg-white px-3.5 py-2.5 text-sm"
                    />

                    <input
                      type="text"
                      placeholder={c.locationDistrictPlaceholder || 'District (optional)'}
                      value={locationDistrict}
                      onChange={(e) => setLocationDistrict(e.target.value)}
                      className="rounded-xl border border-[#DFD5C5] bg-white px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  {/* Country */}
                  <input
                    type="text"
                    required={classFormat === 'In-Person'}
                    placeholder={c.locationCountryPlaceholder || 'Country'}
                    value={locationCountry}
                    onChange={(e) => setLocationCountry(e.target.value)}
                    className="w-full rounded-xl border border-[#DFD5C5] bg-white px-3.5 py-2.5 text-sm"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[11px] text-[#635447]">
                      {c.locationHelp || 'Save locations to reuse them in future classes.'}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      {selectedLocationId && (
                        <button
                          type="button"
                          onClick={() => handleDeleteLocation(selectedLocationId)}
                          disabled={deletingLocationId === selectedLocationId}
                          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          {deletingLocationId === selectedLocationId
                            ? c.deleting || 'Deleting...'
                            : c.deleteLocationBtn || 'Delete location'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleSaveLocation}
                        className="rounded-xl border border-[#A8762E] px-4 py-2 text-xs font-semibold text-[#8C5F20] hover:bg-[#F5ECDD]"
                      >
                        {selectedLocationId
                          ? c.updateLocationBtn || 'Update location'
                          : c.saveLocationBtn || 'Save location'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Class Image */}
            <div className="rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB]/50 p-4">
              <label className="mb-2 block text-xs font-semibold text-[#2B2118]">
                {c.classImageLabel || 'Class cover image'}
              </label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;

                  if (!file) return;

                  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                    setStatusBanner(c.imageInvalid || 'Please select a valid JPG, PNG or WebP image.');
                    e.target.value = '';
                    return;
                  }

                  if (file.size > 5 * 1024 * 1024) {
                    setStatusBanner(c.imageTooLarge || 'The image must be smaller than 5 MB.');
                    e.target.value = '';
                    return;
                  }

                  setClassImage(file);
                  setStatusBanner('');
                }}
                className="w-full text-xs text-[#635447] file:mr-3 file:rounded-lg file:border-0 file:bg-[#A8762E] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
              />

              <p className="mt-2 text-[11px] text-[#635447]">
                {c.classImageHelp || 'JPG, PNG or WebP. Maximum 5 MB.'}
              </p>

              {classImage && (
                <p className="mt-2 text-xs font-semibold text-[#8C5F20]">{classImage.name}</p>
              )}

              {!classImage && existingImagePath && (
                <p className="mt-2 text-xs text-[#635447]">
                  {c.existingImage || 'An image is already saved for this class.'}
                </p>
              )}
            </div>

            <div className="grid rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2.5 sm:col-span-2 sm:grid-cols-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {WEEKDAY_KEYS.map((day) => {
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
                      <span>{weekdayLabels[day]}</span>
                    </label>
                  );
                })}
              </div>
              <div>
                <input
                  type="text"
                  placeholder={c.timePlaceholder}
                  value={scheduleTime}
                  onChange={(e) => setScheduleTime(e.target.value)}
                  className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-3.5 py-2 text-sm"
                />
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
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditClass(item)}
                      className="rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-1.5 font-semibold text-[#2B2118] hover:border-[#A8762E]"
                    >
                      {c.editBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteClass(item)}
                      disabled={deletingClassId === item.id}
                      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      {deletingClassId === item.id
                        ? c.deleting || 'Deleting...'
                        : c.deleteBtn || 'Delete'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
     
          </div>
           {/* Saved Locations Manager */}
          <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6 mt-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-[#2B2118]">
                {c.savedLocationsTitle || 'Saved Locations'} ({locations.length})
              </h3>
            </div>

            <div className="mt-4 space-y-3">
              {locations.length === 0 ? (
                <p className="text-xs text-[#635447]">
                  {c.noLocations || 'No saved locations yet.'}
                </p>
              ) : (
                locations.map((loc) => {
                  const isEditing = editingLocationId === loc.id;

                  return (
                    <div
                      key={loc.id}
                      className="rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB]/50 p-4 text-xs"
                    >
                      {isEditing ? (
                        <form
                          onSubmit={(e) => handleUpdateLocation(e, loc.id)}
                          className="space-y-3"
                        >
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <input
                              type="text"
                              required
                              placeholder={c.locationNamePlaceholder || 'Location name'}
                              value={editLocName}
                              onChange={(e) => setEditLocName(e.target.value)}
                              className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs"
                            />
                            <input
                              type="text"
                              required
                              placeholder={c.locationAddressPlaceholder || 'Full address'}
                              value={editLocAddress}
                              onChange={(e) => setEditLocAddress(e.target.value)}
                              className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs"
                            />
                          </div>

                          <div className="grid gap-2.5 sm:grid-cols-3">
                            <input
                              type="text"
                              required
                              placeholder={c.locationCityPlaceholder || 'City'}
                              value={editLocCity}
                              onChange={(e) => setEditLocCity(e.target.value)}
                              className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs"
                            />
                            <input
                              type="text"
                              placeholder={c.locationDistrictPlaceholder || 'District (optional)'}
                              value={editLocDistrict}
                              onChange={(e) => setEditLocDistrict(e.target.value)}
                              className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs"
                            />
                            <input
                              type="text"
                              required
                              placeholder={c.locationCountryPlaceholder || 'Country'}
                              value={editLocCountry}
                              onChange={(e) => setEditLocCountry(e.target.value)}
                              className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-2 text-xs"
                            />
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={cancelEditLocation}
                              className="rounded-xl border border-[#DFD5C3] bg-white px-3 py-1.5 font-semibold text-[#635447] hover:border-[#A8762E]"
                            >
                              {c.cancelEdit || 'Cancel'}
                            </button>
                            <button
                              type="submit"
                              disabled={savingEditedLocation}
                              className="rounded-xl bg-[#A8762E] px-3.5 py-1.5 font-semibold text-white hover:bg-[#8C5F20] disabled:opacity-50"
                            >
                              {savingEditedLocation
                                ? c.saving || 'Saving...'
                                : c.updateLocationBtn || 'Save changes'}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-bold text-[#2B2118]">
                              {loc.location_name}
                            </div>
                            <div className="text-[#635447]">{loc.address}</div>
                            <div className="mt-0.5 font-semibold text-[#8C5F20]">
                              {[loc.city, loc.district, loc.country].filter(Boolean).join(' · ')}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditLocation(loc)}
                              className="rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-1.5 font-semibold text-[#2B2118] hover:border-[#A8762E]"
                            >
                              {c.editBtn || 'Edit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLocation(loc.id)}
                              disabled={deletingLocationId === loc.id}
                              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              {deletingLocationId === loc.id
                                ? c.deleting || 'Deleting...'
                                : c.deleteBtn || 'Delete'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}