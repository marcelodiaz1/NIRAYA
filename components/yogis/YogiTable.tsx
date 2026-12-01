'use client';

import { Teacher } from '@/lib/types';
import { useLanguage } from '@/components/LanguageProvider';

interface YogiTableProps {
  teachers: Teacher[];
  onSelectTeacher: (teacher: Teacher) => void;
}

export function YogiTable({ teachers, onSelectTeacher }: YogiTableProps) {
  const { t } = useLanguage();
  const yp = t.yogisPage;

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#DFD5C3] bg-white shadow-xs">
      <table className="min-w-full divide-y divide-[#DFD5C3] text-left text-sm">
        <thead className="bg-[#EDE6D8]/60 text-xs font-semibold uppercase tracking-wider text-[#2B2118]">
          <tr>
            <th className="px-4 py-3.5">{yp.table.yogi}</th>
            <th className="px-4 py-3.5">{yp.table.location}</th>
            <th className="px-4 py-3.5">{yp.table.styles}</th>
            <th className="px-4 py-3.5">{yp.table.schedule}</th>
            <th className="px-4 py-3.5">{yp.table.experience}</th>
            <th className="px-4 py-3.5">{yp.table.rate}</th>
            <th className="px-4 py-3.5 text-right">{yp.table.action}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#DFD5C3]/60">
          {teachers.map((teacher) => (
            <tr key={teacher.id} className="transition hover:bg-[#F7F3EB]/70">
              <td className="whitespace-nowrap px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src={teacher.avatarUrl}
                    alt={teacher.name}
                    className="h-10 w-10 rounded-full object-cover ring-1 ring-[#DFD5C3]"
                  />
                  <div>
                    <div className="font-semibold text-[#2B2118]">{teacher.name}</div>
                    <div className="text-xs text-[#8C5F20]">
                      ★ {teacher.rating.toFixed(1)} ({teacher.reviewCount}) · {teacher.certification}
                    </div>
                  </div>
                </div>
              </td>

              <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#635447]">
                <div className="font-medium text-[#2B2118]">{teacher.city}</div>
                <div>{teacher.district}</div>
              </td>

              <td className="px-4 py-3.5">
                <div className="flex flex-wrap gap-1">
                  {teacher.specialties.map((spec) => (
                    <span
                      key={spec}
                      className="rounded-md bg-[#F5ECDD] px-2 py-0.5 text-xs font-medium text-[#8C5F20]"
                    >
                      {spec}
                    </span>
                  ))}
                </div>
              </td>

              <td className="px-4 py-3.5 text-xs text-[#635447]">
                <div>{teacher.availability.map((s) => yp.scheduleLabels[s]).join(', ')}</div>
                <div className="mt-0.5 text-[11px] text-[#8C5F20]">
                  {teacher.classFormats.map((f) => yp.formatLabels[f]).join(' · ')}
                </div>
              </td>

              <td className="whitespace-nowrap px-4 py-3.5 text-xs font-medium text-[#2B2118]">
                {teacher.yearsExperience} {yp.yrsExp}
              </td>

              <td className="whitespace-nowrap px-4 py-3.5 font-bold text-[#2B2118]">
                ${teacher.hourlyRateUsd}
                <span className="text-xs font-normal text-[#635447]"> {t.cards.perHour}</span>
              </td>

              <td className="whitespace-nowrap px-4 py-3.5 text-right">
                <button
                  type="button"
                  onClick={() => onSelectTeacher(teacher)}
                  className="rounded-xl bg-[#2B2118] px-3.5 py-1.5 text-xs font-semibold text-[#F7F3EB] transition hover:bg-[#8C5F20]"
                >
                  {t.cards.viewProfile}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}