'use client';

import { useState } from 'react';
import Link from 'next/link';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { translations } from '@/lib/translations';

export default function ForgotPasswordPage() {
  const { locale } = useLanguage();
  const c = translations[locale]?.forgotPassword ?? translations.en.forgotPassword;

  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setErrorMsg('');

    try {
      const supabase = getSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });
      if (error) throw error;
      setSent(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : c.errSendFailed);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6 shadow-xs sm:p-8">
        <h1 className="text-2xl font-bold text-[#2B2118]">{c.title}</h1>
        <p className="mt-1.5 text-xs text-[#635447]">{c.subtitle}</p>

        {errorMsg && (
          <div className="mt-4 rounded-xl bg-[#B85D43]/10 px-4 py-2.5 text-xs font-semibold text-[#B85D43]">
            {errorMsg}
          </div>
        )}

        {sent ? (
          <div className="mt-6 rounded-2xl bg-[#F5ECDD] p-4 text-xs font-medium text-[#8C5F20]">
            {c.sentMessage}
          </div>
        ) : (
          <form onSubmit={handleResetRequest} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B2118]">{c.emailLabel}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118]"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-xl bg-[#A8762E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#8C5F20] disabled:opacity-60"
            >
              {sending ? c.sendingBtn : c.submitBtn}
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-[#DFD5C3]/70 pt-4 text-xs">
          <Link href="/login" className="font-semibold text-[#8C5F20] hover:underline">
            {c.backToLogin}
          </Link>
        </div>
      </div>
    </div>
  );
}