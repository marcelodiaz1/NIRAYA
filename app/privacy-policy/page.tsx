'use client';

import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';
import { YogaFindLogo } from '@/components/YogaFindLogo';

interface PolicySection {
  id: string;
  heading: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
}

export default function PrivacyPolicyPage() {
  const { t } = useLanguage();

  const pp = t.privacyPage;

  const sections: PolicySection[] = [
    {
      id: 'information-we-collect',
      heading: pp.sections.collect.heading,
      paragraphs: [pp.sections.collect.intro],
      bullets: pp.sections.collect.bullets,
    },
    {
      id: 'how-we-use-data',
      heading: pp.sections.use.heading,
      paragraphs: [pp.sections.use.intro],
      bullets: pp.sections.use.bullets,
    },
    {
      id: 'authentication-and-third-parties',
      heading: pp.sections.thirdParties.heading,
      paragraphs: [pp.sections.thirdParties.intro],
      bullets: pp.sections.thirdParties.bullets,
    },
    {
      id: 'cookies-and-storage',
      heading: pp.sections.cookies.heading,
      paragraphs: [pp.sections.cookies.intro],
      bullets: pp.sections.cookies.bullets,
    },
    {
      id: 'retention-and-security',
      heading: pp.sections.security.heading,
      paragraphs: [pp.sections.security.intro],
      bullets: pp.sections.security.bullets,
    },
    {
      id: 'international-transfers',
      heading: pp.sections.transfers.heading,
      paragraphs: [pp.sections.transfers.intro],
      bullets: pp.sections.transfers.bullets,
    },
    {
      id: 'your-rights',
      heading: pp.sections.rights.heading,
      paragraphs: [pp.sections.rights.intro],
      bullets: pp.sections.rights.bullets,
    },
    {
      id: 'changes-and-contact',
      heading: pp.sections.contact.heading,
      paragraphs: [pp.sections.contact.intro, pp.sections.contact.closing],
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
              {pp.eyebrow}
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#2B2118] sm:text-4xl">
            {pp.title}
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#635447]">
            {pp.subtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#DFD5C3] pt-5 text-xs font-medium text-[#635447]">
            <span>
              <strong className="font-semibold text-[#2B2118]">{pp.effectiveLabel}:</strong>{' '}
              {pp.effectiveDate}
            </span>
            <span>
              <strong className="font-semibold text-[#2B2118]">{pp.updatedLabel}:</strong>{' '}
              {pp.lastUpdated}
            </span>
            <span>
              <strong className="font-semibold text-[#2B2118]">{pp.controllerLabel}:</strong>{' '}
              NIRAYA
            </span>
          </div>
        </div>
      </section>

      {/* Main Layout: Table of Contents + Policy Body */}
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-2xl border border-[#DFD5C3] bg-white p-5 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#8C5F20]">
              {pp.tocTitle}
            </h2>
            <nav aria-label={pp.tocTitle} className="mt-4">
              <ol className="space-y-2.5 text-sm">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="group flex items-start gap-2 text-[#635447] transition hover:text-[#2B2118]"
                    >
                      <span className="mt-0.5 text-xs font-semibold text-[#A8762E]">
                        0{index + 1}.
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
              <p>{pp.relatedNote}</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Link
                  href="/terms-and-conditions"
                  className="font-semibold text-[#8C5F20] underline decoration-[#A8762E]/50 underline-offset-4 hover:text-[#2B2118]"
                >
                  {t.footer?.terms ?? 'Terms & Conditions'}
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
          <div className="rounded-2xl border border-[#A8762E]/30 bg-[#F5ECDD] p-5 text-sm leading-relaxed text-[#2B2118]">
            <p className="font-semibold text-[#8C5F20]">{pp.summaryTitle}</p>
            <p className="mt-1.5 text-[#2B2118]/90">{pp.summaryBody}</p>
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