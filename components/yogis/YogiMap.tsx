'use client';

import { useEffect, useRef } from 'react';
import { Teacher } from '@/lib/types';
import { useLanguage } from '@/components/LanguageProvider';
import 'leaflet/dist/leaflet.css';

interface YogiMapProps {
  teachers: Teacher[];
  onSelectTeacher: (teacher: Teacher) => void;
}

export function YogiMap({ teachers, onSelectTeacher }: YogiMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<import('leaflet').Map | null>(null);
  const { t, pick } = useLanguage();

  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      const L = (await import('leaflet')).default;
      if (!isMounted || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const defaultCenter: [number, number] =
        teachers.length > 0 ? [teachers[0].lat, teachers[0].lng] : [23.6978, 120.9605];

      const map = L.map(mapContainerRef.current).setView(defaultCenter, 3);
      mapInstanceRef.current = map;

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      }).addTo(map);

      const bounds: [number, number][] = [];

      teachers.forEach((teacher) => {
        bounds.push([teacher.lat, teacher.lng]);

        const marker = L.circleMarker([teacher.lat, teacher.lng], {
          radius: 10,
          fillColor: '#A8762E',
          color: '#2B2118',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9,
        }).addTo(map);

        marker.bindPopup(`
          <div style="font-family: sans-serif; min-width: 180px;">
            <strong style="color:#2B2118; font-size:14px;">${teacher.name}</strong><br/>
            <span style="color:#635447; font-size:12px;">${teacher.district}, ${teacher.city}</span><br/>
            <span style="color:#8C5F20; font-size:12px; font-weight:600;">${teacher.specialties.join(' · ')}</span><br/>
            <span style="color:#2B2118; font-size:12px; font-weight:700;">$${teacher.hourlyRateUsd}/hr · ★ ${teacher.rating.toFixed(1)}</span>
          </div>
        `);

        marker.on('dblclick', () => onSelectTeacher(teacher));
      });

      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
      } else if (bounds.length === 1) {
        map.setView(bounds[0], 13);
      }
    }

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [teachers, onSelectTeacher]);

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* Interactive Map */}
      <div className="overflow-hidden rounded-2xl border border-[#DFD5C3] bg-white shadow-xs lg:col-span-8">
        <div ref={mapContainerRef} className="h-[480px] w-full z-10" />
      </div>

      {/* Quick Sidebar List */}
      <div className="flex max-h-[480px] flex-col gap-3 overflow-y-auto pr-1 lg:col-span-4">
        {teachers.map((teacher) => (
          <div
            key={teacher.id}
            onClick={() => onSelectTeacher(teacher)}
            className="cursor-pointer rounded-2xl border border-[#DFD5C3] bg-white p-4 transition hover:border-[#A8762E] hover:shadow-xs"
          >
            <div className="flex items-center gap-3">
              <img
                src={teacher.avatarUrl}
                alt={teacher.name}
                className="h-12 w-12 rounded-full object-cover"
              />
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-sm font-bold text-[#2B2118]">{teacher.name}</h4>
                <p className="text-xs text-[#635447]">
                  {teacher.district}, {teacher.city} · ${teacher.hourlyRateUsd}{t.cards.perHour}
                </p>
              </div>
            </div>
            <p className="mt-2 line-clamp-2 text-xs text-[#635447]">{pick(teacher.bio)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}