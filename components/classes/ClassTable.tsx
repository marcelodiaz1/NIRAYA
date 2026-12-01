'use client';

import { YogaClass } from '@/lib/types';
import { useLanguage } from '@/components/LanguageProvider';

interface ClassTableProps {
  classes: YogaClass[];
  onSelectClass: (yogaClass: YogaClass) => void;
}

export function ClassTable({ classes, onSelectClass }: ClassTableProps) {
  const { t, pick } = useLanguage();
  const cp = t.classesPage;

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#DFD5C3] bg-white shadow-xs">
      <table className="min-w-full divide-y divide-[#DFD5C3] text-left text-sm">
        <thead className="bg-[#EDE6D8]/60 text-xs font-semibold uppercase tracking-wider text-[#2B2118]">
          <tr>
            <th className="px-4 py-3.5">{cp.table.className}</th>
            <th className="px-4 py-3.5">{cp.table.teacherStudio}</th>
            <th className="px-4 py-3.5">{cp.table.styleLevel}</th>
            <th className="px-4 py-3.5">{cp.table.schedule}</th>
            <th className="px-4 py-3.5">{cp.table.availability}</th>
            <th className="px-4 py-3.5">{cp.table.price}</th>
            <th className="px-4 py-3.5 text-right">{cp.table.action}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#DFD5C3]/60">
          {classes.map((item) => (
            <tr key={item.id} className="transition hover:bg-[#F7F3EB]/70">
              <td className="px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src={item.coverUrl}
                    alt={pick(item.title)}
                    className="h-11 w-14 rounded-lg object-cover ring-1 ring-[#DFD5C3]"
                  />
                  <div>
                    <div className="font-semibold text-[#2B2118]">{pick(item.title)}</div>
                    <div className="text-[11px] font-medium text-[#8C5F20]">{item.classFormat}</div>
                  </div>
                </div>
              </td>

              <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#635447]">
                <div className="font-semibold text-[#2B2118]">{item.teacherName}</div>
                <div>
                  {item.studioName} · {item.city}
                </div>
              </td>

              <td className="whitespace-nowrap px-4 py-3.5">
                <span className="rounded-md bg-[#F5ECDD] px-2 py-0.5 text-xs font-semibold text-[#8C5F20]">
                  {item.style}
                </span>
                <span className="ml-1.5 text-xs text-[#635447]">{item.level}</span>
              </td>

              <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#635447]">
                <div className="font-medium text-[#2B2118]">
                  {item.scheduleDay} · {item.scheduleTime}
                </div>
                <div>
                  {item.durationMinutes} {t.cards.mins}
                </div>
              </td>

              <td className="whitespace-nowrap px-4 py-3.5">
                <span className="rounded-full bg-[#F5ECDD] px-2.5 py-0.5 text-xs font-semibold text-[#8C5F20]">
                  {item.spotsLeft} / {item.maxCapacity} {t.cards.spotsLeft}
                </span>
              </td>

              <td className="whitespace-nowrap px-4 py-3.5 font-bold text-[#2B2118]">
                ${item.priceUsd}
                <span className="text-xs font-normal text-[#635447]"> {t.cards.perSession}</span>
              </td>

              <td className="whitespace-nowrap px-4 py-3.5 text-right">
                <button
                  type="button"
                  onClick={() => onSelectClass(item)}
                  className="rounded-xl bg-[#A8762E] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#8C5F20]"
                >
                  {t.cards.bookClass}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}