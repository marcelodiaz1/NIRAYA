'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { YogaFindLogo } from '@/components/YogaFindLogo';

export function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-[#DFD5C3] bg-[#2B2118] text-[#EDE6D8]/85">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="sm:col-span-2">
          <div className="flex items-center gap-2.5">
            <YogaFindLogo className="h-9 w-11" strokeColor="#D4A359" />
            <span className="text-lg font-bold tracking-wide text-[#F7F3EB]">NIRAYA</span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#EDE6D8]/70">
            {t.footer.tagline}
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F7F3EB]">
            {t.footer.explore}
          </h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/yogis" className="transition hover:text-[#D4A359]">
                {t.nav.yogis}
              </Link>
            </li>
            <li>
              <Link href="/classes" className="transition hover:text-[#D4A359]">
                {t.nav.classes}
              </Link>
            </li>
            <li>
              <Link href="/products" className="transition hover:text-[#D4A359]">
                {t.nav.products}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#F7F3EB]">
            {t.footer.company}
          </h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/contact" className="transition hover:text-[#D4A359]">
                {t.nav.contact}
              </Link>
            </li>
            <li>
              <Link href="/signup" className="transition hover:text-[#D4A359]">
                {t.footer.partner}
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#EDE6D8]/15 px-4 py-5 text-center text-xs text-[#EDE6D8]/55">
        © 2026 NIRAYA. {t.footer.rights}
      </div>
    </footer>
  );
}