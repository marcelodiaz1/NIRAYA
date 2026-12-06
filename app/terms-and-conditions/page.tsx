'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { YogaFindLogo } from '@/components/YogaFindLogo';

interface TermsSection {
  id: string;
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
}

export default function TermsAndConditionsPage() {
  const { t } = useLanguage();

  const tc = t.termsPage;

  const sections: TermsSection[] = [
    {
      id: 'platform-role',
      heading: tc.sections.role.heading,
      paragraphs: [tc.sections.role.intro, tc.sections.role.closing],
      bullets: tc.sections.role.bullets,
    },
    {
      id: 'providers-and-bookings',
      heading: tc.sections.providers.heading,
      paragraphs: [tc.sections.providers.intro],
      bullets: tc.sections.providers.bullets,
    },
    {
      id: 'affiliate-disclosure',
      heading: tc.sections.affiliates.heading,
      paragraphs: [tc.sections.affiliates.intro, tc.sections.affiliates.closing],
      bullets: tc.sections.affiliates.bullets,
    },
    {
      id: 'health-and-safety',
      heading: tc.sections.health.heading,
      paragraphs: [tc.sections.health.intro],
      bullets: tc.sections.health.bullets,
    },
    {
      id: 'accounts-and-listings',
      heading: tc.sections.accounts.heading,
      paragraphs: [tc.sections.accounts.intro],
      bullets: tc.sections.accounts.bullets,
    },
    {
      id: 'intellectual-property',
      heading: tc.sections.ip.heading,
      paragraphs: [tc.sections.ip.intro],
      bullets: tc.sections.ip.bullets,
    },
    {
      id: 'disclaimer-of-warranties',
      heading: tc.sections.warranties.heading,
      paragraphs: [tc.sections.warranties.intro],
      bullets: tc.sections.warranties.bullets,
    },
    {
      id: 'limitation-of-liability',
      heading: tc.sections.liability.heading,
      paragraphs: [tc.sections.liability.intro, tc.sections.liability.closing],
      bullets: tc.sections.liability.bullets,
    },
    {
      id: 'indemnification',
      heading: tc.sections.indemnification.heading,
      paragraphs: [tc.sections.indemnification.intro],
      bullets: tc.sections.indemnification.bullets,
    },
    {
      id: 'governing-law-and-changes',
      heading: tc.sections.governing.heading,
      paragraphs: [tc.sections.governing.intro, tc.sections.governing.closing],
    },
  ];

  return (
    <main className="min-h-screen bg-[#F7F3EB] text-[#2B2118]">
      {/* Top Banner */}
      <section className="border-b border-[#DFD5C3] bg-[#EFE9DC]">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#A8762E]/30 bg-[#F7F3EB]">
              <YogaFindLogo className="h-5 w-7" strokeColor="#A8762E" />
            </span>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#8C5F20]">
              {tc.eyebrow}
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#2B2118] sm:text-4xl">
            {tc.title}
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#635447]">
            {tc.subtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#DFD5C3] pt-5 text-xs font-medium text-[#635447]">
            <span>
              <strong className="font-semibold text-[#2B2118]">{tc.effectiveLabel}:</strong>{' '}
              {tc.effectiveDate}
            </span>
            <span>
              <strong className="font-semibold text-[#2B2118]">{tc.updatedLabel}:</strong>{' '}
              {tc.lastUpdated}
            </span>
            <span>
              <strong className="font-semibold text-[#2B2118]">{tc.platformLabel}:</strong>{' '}
              NIRAYA
            </span>
          </div>
        </div>
      </section>

      {/* Main Layout: Table of Contents + Terms Body */}
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-[#DFD5C3] bg-white p-5 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#8C5F20]">
              {tc.tocTitle}
            </h2>
            <nav aria-label={tc.tocTitle} className="mt-4">
              <ol className="space-y-2.5 text-sm">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="group flex items-start gap-2 text-[#635447] transition hover:text-[#2B2118]"
                    >
                      <span className="mt-0.5 text-xs font-semibold text-[#A8762E]">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <span className="group-hover:underline group-hover:decoration-[#A8762E] group-hover:underline-offset-4">
                        {section.heading}
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="mt-6 border-t border-[#DFD5C3] pt-4 text-xs text-[#635447]">
              <p>{tc.relatedNote}</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Link
                  href="/privacy-policy"
                  className="font-semibold text-[#8C5F20] underline decoration-[#A8762E]/50 underline-offset-4 hover:text-[#2B2118]"
                >
                  {t.footer?.privacy ?? 'Privacy Policy'}
                </Link>
                <Link
                  href="/contact"
                  className="font-semibold text-[#8C5F20] underline decoration-[#A8762E]/50 underline-offset-4 hover:text-[#2B2118]"
                >
                  {t.nav.contact}
                </Link>
              </div>
            </div>
          </div>
        </aside>

        <article className="space-y-8 lg:col-span-8">
          {/* Critical Notice Box */}
          <div className="rounded-2xl border border-[#A8762E]/35 bg-[#F5ECDD] p-5 text-sm leading-relaxed text-[#2B2118]">
            <p className="font-semibold text-[#8C5F20]">{tc.noticeTitle}</p>
            <p className="mt-1.5 text-[#2B2118]/90">{tc.noticeBody}</p>
          </div>

          {sections.map((section, idx) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-24 rounded-2xl border border-[#DFD5C3] bg-white p-6 shadow-xs sm:p-8"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="text-xs font-bold tracking-wider text-[#A8762E]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h2 className="text-xl font-bold tracking-tight text-[#2B2118]">
                  {section.heading}
                </h2>
              </div>

              <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-[#635447] sm:text-[15px]">
                {section.paragraphs.map((text, pIdx) => (
                  <p key={pIdx}>{text}</p>
                ))}
              </div>

              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-4 space-y-2.5 border-t border-[#EFE9DC] pt-4 text-sm leading-relaxed text-[#2B2118]/90">
                  {section.bullets.map((bullet, bIdx) => (
                    <li key={bIdx} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A8762E]"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}