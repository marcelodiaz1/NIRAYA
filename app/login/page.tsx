'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { translations } from '@/lib/translations';

export default function LoginPage() {
  const { locale } = useLanguage();
  const c = translations[locale]?.loginPage ?? translations.en.loginPage;
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      // Complete pending teacher row creation if user confirmed email after signup
      const pendingRaw = window.localStorage.getItem('niraya_pending_teacher');
      if (pendingRaw && data.user) {
        const pending = JSON.parse(pendingRaw);
        pending.user_id = data.user.id;
        await supabase.from('teachers').upsert(pending, { onConflict: 'user_id' });
        window.localStorage.removeItem('niraya_pending_teacher');
      }

      router.push('/dashboard');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : c.errInvalidCredentials);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-[#DFD5C3] bg-white p-6 shadow-xs sm:p-8">
        <span className="inline-block rounded-full bg-[#F5ECDD] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#8C5F20]">
          {c.badge}
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#2B2118]">{c.title}</h1>
        <p className="mt-1 text-xs text-[#635447]">{c.subtitle}</p>

        {errorMsg && (
          <div className="mt-4 rounded-xl bg-[#B85D43]/10 px-4 py-2.5 text-xs font-semibold text-[#B85D43]">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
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

          <div>
            <label className="block text-xs font-semibold text-[#2B2118]">
              {c.passwordLabel}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#DFD5C3] bg-[#F7F3EB]/50 px-4 py-2.5 text-sm text-[#2B2118]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#A8762E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#8C5F20] disabled:opacity-60"
          >
            {loading ? c.loadingBtn : c.submitBtn}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[#DFD5C3]/70 pt-4 text-xs text-[#635447]">
          <Link href="/forgot-password" className="font-semibold text-[#8C5F20] hover:underline">
            {c.forgotPasswordLink}
          </Link>
          <Link href="/signup" className="font-semibold text-[#2B2118] hover:underline">
            {c.createAccountLink}
          </Link>
        </div>
      </div>
    </div>
  );
}