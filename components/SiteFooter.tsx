'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { YogaFindLogo } from '@/components/YogaFindLogo';
import { Locale } from '@/lib/types';

const LOCALE_OPTIONS: { code: Locale; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'zh-TW', label: '中文' },
  { code: 'es', label: 'ES' },
];

export function SiteFooter() {
  const { locale, setLocale, t } = useLanguage();

  const privacyLabel = t.footer?.privacy ?? 'Privacy Policy';
  const termsLabel = t.footer?.terms ?? 'Terms & Conditions';
  const studioCtaTitle =
    t.footer?.studioCtaTitle ?? 'Share your practice with the NIRAYA community';
  const studioCtaSub =
    t.footer?.studioCtaSub ??
    'List your studio, host retreats, and connect with mindful practitioners.';

  const practiceLinks = [
    { href: '/', label: t.nav.home },
    { href: '/yogis', label: t.nav.yogis },
    { href: '/classes', label: t.nav.classes },
    { href: '/retreats', label: t.nav.retreats },
    { href: '/products', label: t.nav.products },
  ];

  const companyLinks = [
    { href: '/blog', label: t.nav.blog },
    { href: '/contact', label: t.nav.contact },
    { href: '/signup', label: t.footer.partner },
    { href: '/login', label: t.nav?.login ?? 'Log in' },
  ];

  return (
    <footer className="border-t border-[#DFD5C3] bg-[#2B2118] text-[#EDE6D8]/85">
      {/* Top Studio / Partner Banner */}
      <div className="border-b border-[#EDE6D8]/10 bg-[#231A13]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4A359]">
              {t.nav.listStudio}
            </p>
            <h3 className="mt-1.5 text-xl font-bold tracking-tight text-[#F7F3EB] sm:text-2xl">
              {studioCtaTitle}
            </h3>
            <p className="mt-1 text-sm text-[#EDE6D8]/65">{studioCtaSub}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className="rounded-xl bg-[#D4A359] px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#2B2118] transition hover:bg-[#e0b36c]"
            >
              {t.nav.listStudio}
            </Link>
            <Link
              href="/classes"
              className="rounded-xl border border-[#EDE6D8]/20 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-[#F7F3EB] transition hover:border-[#D4A359] hover:text-[#D4A359]"
            >
              {t.nav.classes}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Big Footer Body with Centered Emblem */}
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* Left Navigation Columns (4 cols) */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:col-span-4">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4A359]">
                {t.footer.explore}
              </h4>
              <ul className="mt-4 space-y-3 text-sm">
                {practiceLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-[#EDE6D8]/75 transition hover:translate-x-0.5 hover:text-[#D4A359] inline-block"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4A359]">
                {t.footer.company}
              </h4>
              <ul className="mt-4 space-y-3 text-sm">
                {companyLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-[#EDE6D8]/75 transition hover:translate-x-0.5 hover:text-[#D4A359] inline-block"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Center Brand Anchor (4 cols) */}
          <div className="order-first flex flex-col items-center text-center lg:order-none lg:col-span-4 lg:px-4">
            <Link
              href="/"
              className="group flex flex-col items-center focus:outline-none"
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#D4A359]/35 bg-[#36291E] shadow-lg shadow-black/25 transition duration-300 group-hover:scale-105 group-hover:border-[#D4A359]">
                <YogaFindLogo className="h-11 w-14" strokeColor="#D4A359" />
              </div>
              <span className="mt-4 text-2xl font-bold tracking-[0.22em] text-[#F7F3EB]">
                NI<span className="text-[#D4A359]">RAYA</span>
              </span>
            </Link>

            <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#EDE6D8]/70">
              {t.footer.tagline}
            </p>

            {/* Social / Community Links */}
            <div className="mt-6 flex items-center gap-3">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EDE6D8]/15 text-[#EDE6D8]/75 transition hover:border-[#D4A359] hover:text-[#D4A359]"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <rect width="18" height="18" x="3" y="3" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EDE6D8]/15 text-[#EDE6D8]/75 transition hover:border-[#D4A359] hover:text-[#D4A359]"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <rect width="20" height="14" x="2" y="5" rx="4" />
                  <path d="m10 9 5 3-5 3V9Z" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <Link
                href="/contact"
                aria-label={t.nav.contact}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#EDE6D8]/15 text-[#EDE6D8]/75 transition hover:border-[#D4A359] hover:text-[#D4A359]"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <rect width="18" height="14" x="3" y="5" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </Link>
            </div>
          </div>

          {/* Right Legal & Language Column (4 cols) */}
          <div className="flex flex-col justify-between gap-8 lg:col-span-4 lg:items-end lg:text-right">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D4A359]">
                {t.footer?.legal ?? 'Legal & Trust'}
              </h4>
              <ul className="mt-4 space-y-3 text-sm">
                <li>
                  <Link
                    href="/privacy-policy"
                    className="text-[#EDE6D8]/75 transition hover:text-[#D4A359]"
                  >
                    {privacyLabel}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terms-and-conditions"
                    className="text-[#EDE6D8]/75 transition hover:text-[#D4A359]"
                  >
                    {termsLabel}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Synced Language Switcher */}
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#EDE6D8]/50">
                {t.footer.language}
              </p>
              <div
                role="group"
                aria-label="Footer language switcher"
                className="inline-flex items-center rounded-xl border border-[#EDE6D8]/15 bg-[#231A13] p-1"
              >
                {LOCALE_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLocale(opt.code)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      locale === opt.code
                        ? 'bg-[#D4A359] text-[#2B2118]'
                        : 'text-[#EDE6D8]/70 hover:text-[#F7F3EB]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal & Copyright Bar */}
      <div className="border-t border-[#EDE6D8]/12 bg-[#231A13]/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-5 text-xs text-[#EDE6D8]/55 sm:flex-row sm:px-6 lg:px-8">
          <p>© 2026 NIRAYA. {t.footer.rights}</p>

          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/privacy-policy"
              className="transition hover:text-[#D4A359]"
            >
              {privacyLabel}
            </Link>
            <span aria-hidden="true" className="text-[#EDE6D8]/25">
              •
            </span>
            <Link
              href="/terms-and-conditions"
              className="transition hover:text-[#D4A359]"
            >
              {termsLabel}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}