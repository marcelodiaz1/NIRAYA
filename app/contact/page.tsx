'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLanguage } from '@/components/LanguageProvider';
import { ALL_CLASSES, ALL_TEACHERS } from '@/lib/mock-data';
import Link from 'next/link';

type InquiryKey =
  | 'general'
  | 'classBooking'
  | 'yogiSession'
  | 'studioPartner'
  | 'affiliate';

function ContactPageContent() {
  const { locale, t, pick } = useLanguage();
  const cp = t.contactPage;
  const searchParams = useSearchParams();

  const yogiSlug = searchParams.get('yogi');
  const classSlug = searchParams.get('class');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [inquiryType, setInquiryType] = useState<InquiryKey>('general');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (yogiSlug) {
      const yogi = ALL_TEACHERS.find((item) => item.slug === yogiSlug);
      if (yogi) {
        setInquiryType('yogiSession');
        setSubject(`Private Session with ${yogi.name}`);
      }
    } else if (classSlug) {
      const yogaClass = ALL_CLASSES.find((item) => item.slug === classSlug);
      if (yogaClass) {
        setInquiryType('classBooking');
        setSubject(`Spot Inquiry: ${pick(yogaClass.title)}`);
      }
    }
  }, [yogiSlug, classSlug, pick]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('submitting');
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          inquiryType: cp.types[inquiryType],
          subject,
          message,
          locale,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || cp.errorGeneric);
      }

      setStatus('success');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : cp.errorGeneric);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-2xl">
        <span className="inline-block rounded-full bg-[#F5ECDD] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
          {cp.eyebrow}
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#2B2118] sm:text-4xl">
          {cp.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#635447] sm:text-base">
          {cp.subtitle}
        </p>
      </div>

      {/* Main Grid */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Form Card */}
        <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6 shadow-xs sm:p-8 lg:col-span-7">
          <h2 className="text-xl font-bold text-[#2B2118]">{cp.formTitle}</h2>

          {status === 'success' ? (
            <div className="mt-6 rounded-2xl border border-[#DFD5C3] bg-[#F5ECDD]/60 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#A8762E] text-lg font-bold text-white">
                ✓
              </div>
              <h3 className="mt-4 text-lg font-bold text-[#2B2118]">{cp.successTitle}</h3>
              <p className="mt-1.5 text-sm text-[#635447]">{cp.successBody}</p>
              <button
                type="button"
                onClick={() => setStatus('idle')}
                className="mt-5 rounded-xl bg-[#2B2118] px-5 py-2.5 text-xs font-semibold text-[#F7F3EB] transition hover:bg-[#8C5F20]"
              >
                {cp.sendAnother}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#2B2118]">
                    {cp.nameLabel} *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={cp.namePlaceholder}
                    className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118] placeholder:text-[#635447]/60 focus:border-[#A8762E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2B2118]">
                    {cp.emailLabel} *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={cp.emailPlaceholder}
                    className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118] placeholder:text-[#635447]/60 focus:border-[#A8762E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#2B2118]">
                    {cp.typeLabel}
                  </label>
                  <select
                    value={inquiryType}
                    onChange={(e) => setInquiryType(e.target.value as InquiryKey)}
                    className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-white px-4 py-2.5 text-sm text-[#2B2118] focus:border-[#A8762E] focus:outline-none"
                  >
                    <option value="general">{cp.types.general}</option>
                    <option value="classBooking">{cp.types.classBooking}</option>
                    <option value="yogiSession">{cp.types.yogiSession}</option>
                    <option value="studioPartner">{cp.types.studioPartner}</option>
                    <option value="affiliate">{cp.types.affiliate}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2B2118]">
                    {cp.subjectLabel}
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={cp.subjectPlaceholder}
                    className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118] placeholder:text-[#635447]/60 focus:border-[#A8762E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#2B2118]">
                  {cp.messageLabel} *
                </label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={cp.messagePlaceholder}
                  className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118] placeholder:text-[#635447]/60 focus:border-[#A8762E] focus:bg-white focus:outline-none"
                />
              </div>

              {status === 'error' && (
                <p className="rounded-xl bg-[#B85D43]/10 px-4 py-2.5 text-xs font-medium text-[#B85D43]">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={status === 'submitting'}
                className="w-full rounded-xl bg-[#A8762E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#8C5F20] disabled:opacity-60 sm:w-auto"
              >
                {status === 'submitting' ? cp.sendingBtn : cp.submitBtn}
              </button>
            </form>
          )}
        </div>

        {/* Sidebar Info */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6 shadow-xs sm:p-8">
            <h3 className="text-lg font-bold text-[#2B2118]">{cp.infoTitle}</h3>
            <p className="mt-1.5 text-sm text-[#635447]">{cp.infoSubtitle}</p>

            <div className="mt-6 space-y-4 border-t border-[#DFD5C3]/70 pt-5 text-sm">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
                  {cp.directEmailLabel}
                </span>
                <a
                  href="mailto:marcelo.diaz.santis@gmail.com"
                  className="mt-0.5 inline-block font-semibold text-[#2B2118] hover:text-[#A8762E]"
                >
                  marcelo.diaz.santis@gmail.com
                </a>
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
                  {cp.languagesLabel}
                </span>
                <span className="mt-0.5 block font-medium text-[#2B2118]">
                  {cp.languagesValue}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-[#2B2118] p-6 text-[#F7F3EB] sm:p-8">
            <h3 className="text-lg font-bold">{cp.partnerCardTitle}</h3>
            <p className="mt-2 mb-6 text-sm leading-relaxed text-[#EDE6D8]/80">
              {cp.partnerCardBody}
            </p> 
            <Link
              href="/signup"
                className="w-full rounded-xl bg-[#A8762E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#8C5F20] disabled:opacity-60 sm:w-auto"
            >
              {t.nav.listStudio}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#635447]">Loading Contact...</div>}>
      <ContactPageContent />
    </Suspense>
  );
}