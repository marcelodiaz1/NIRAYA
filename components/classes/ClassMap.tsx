'use client';

import { useEffect, useRef } from 'react';
import { YogaClass } from '@/lib/types';
import { useLanguage } from '@/components/LanguageProvider';
import 'leaflet/dist/leaflet.css';

interface ClassMapProps {
  classes: YogaClass[];
  onSelectClass: (yogaClass: YogaClass) => void;
}

export function ClassMap({ classes, onSelectClass }: ClassMapProps) {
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
        classes.length > 0 ? [classes[0].lat, classes[0].lng] : [23.6978, 120.9605];

      const map = L.map(mapContainerRef.current).setView(defaultCenter, 3);
      mapInstanceRef.current = map;

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      }).addTo(map);

      const bounds: [number, number][] = [];

      classes.forEach((item) => {
        bounds.push([item.lat, item.lng]);

        const marker = L.circleMarker([item.lat, item.lng], {
          radius: 10,
          fillColor: '#A8762E',
          color: '#2B2118',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9,
        }).addTo(map);

        marker.bindPopup(`
          <div style="font-family: sans-serif; min-width: 190px;">
            <strong style="color:#2B2118; font-size:14px;">${pick(item.title)}</strong><br/>
            <span style="color:#635447; font-size:12px;">${item.studioName} (${item.city})</span><br/>
            <span style="color:#8C5F20; font-size:12px; font-weight:600;">${item.style} · ${item.scheduleDay} ${item.scheduleTime}</span><br/>
            <span style="color:#2B2118; font-size:12px; font-weight:700;">$${item.priceUsd} · ${item.spotsLeft} spots left</span>
          </div>
        `);

        marker.on('dblclick', () => onSelectClass(item));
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
  }, [classes, onSelectClass, pick]);

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="overflow-hidden rounded-2xl border border-[#DFD5C3] bg-white shadow-xs lg:col-span-8">
        <div ref={mapContainerRef} className="z-10 h-[480px] w-full" />
      </div>

      <div className="flex max-h-[480px] flex-col gap-3 overflow-y-auto pr-1 lg:col-span-4">
        {classes.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelectClass(item)}
            className="cursor-pointer rounded-2xl border border-[#DFD5C3] bg-white p-4 transition hover:border-[#A8762E] hover:shadow-xs"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-[#8C5F20]">
              <span>{item.style} · {item.level}</span>
              <span>${item.priceUsd}{t.cards.perSession}</span>
            </div>
            <h4 className="mt-1 text-sm font-bold text-[#2B2118]">{pick(item.title)}</h4>
            <p className="mt-0.5 text-xs text-[#635447]">
              {item.teacherName} · {item.studioName}, {item.city}
            </p>
            <p className="mt-1 text-[11px] text-[#635447]/80">
              {item.scheduleDay} · {item.scheduleTime} ({item.spotsLeft} {t.cards.spotsLeft})
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}