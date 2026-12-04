'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { YogaFindLogo } from '@/components/YogaFindLogo';
import { Locale } from '@/lib/types';

interface HeaderUserProfile {
  name: string;
  avatarUrl: string | null;
}

const LOCALE_OPTIONS: { code: Locale; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'zh-TW', label: '中文' },
  { code: 'es', label: 'ES' },
];

export function SiteHeader() {
  const { locale, setLocale, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<HeaderUserProfile | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const loginLabel = t.nav?.login ?? t.loginPage?.submitBtn ?? 'Log in';
  const logoutLabel = t.nav?.logout ?? 'Log out';

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();

    async function hydrateUser(user: User | null) {
      if (!active) return;
      setAuthUser(user);

      if (!user) {
        setProfile(null);
        return;
      }

      const fallbackName =
        (user.user_metadata?.full_name as string | undefined)?.trim() ||
        user.email?.split('@')[0] ||
        'Yogi';
      const fallbackAvatar =
        (user.user_metadata?.avatar_url as string | undefined) || null;

      setProfile({ name: fallbackName, avatarUrl: fallbackAvatar });

      const { data: teacherRow } = await supabase
        .from('teachers')
        .select('name, avatar_url')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!active) return;

      if (teacherRow) {
        setProfile({
          name: teacherRow.name?.trim() || fallbackName,
          avatarUrl: teacherRow.avatar_url || fallbackAvatar,
        });
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      hydrateUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      hydrateUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
      setMobileOpen(false);
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/yogis', label: t.nav.yogis },
    { href: '/classes', label: t.nav.classes },
    { href: '/products', label: t.nav.products },
    { href: '/retreats', label: t.nav.retreats },
    { href: '/blog', label: t.nav.blog },
    { href: '/contact', label: t.nav.contact },
  ];

  const renderUserIdentity = () => {
    if (!authUser) return null;
    const displayName = profile?.name || authUser.email?.split('@')[0] || 'Yogi';

    return (
      <Link
        href="/dashboard"
        onClick={() => setMobileOpen(false)}
        className="flex items-center gap-2 rounded-xl border border-[#DFD5C3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2B2118] transition hover:border-[#A8762E] hover:text-[#8C5F20]"
      >
        {profile?.avatarUrl ? (
          <img
            src={profile.avatarUrl}
            alt={displayName}
            className="h-6 w-6 rounded-full object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F5ECDD] text-[#8C5F20]"
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2.25c-4.14 0-7.5 2.01-7.5 4.5v.75a.75.75 0 0 0 .75.75h13.5a.75.75 0 0 0 .75-.75v-.75c0-2.49-3.36-4.5-7.5-4.5Z" />
            </svg>
          </span>
        )}
        <span className="max-w-28 truncate">{displayName}</span>
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DFD5C3] bg-[#F7F3EB]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5">
          <YogaFindLogo className="h-9 w-11" />
          <span className="text-xl font-bold tracking-tight text-[#2B2118]">
            NI<span className="text-[#A8762E]">RAYA</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition ${
                  active
                    ? 'text-[#8C5F20] underline decoration-[#A8762E] decoration-2 underline-offset-8'
                    : 'text-[#635447] hover:text-[#2B2118]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-3 md:flex">
          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center rounded-xl border border-[#DFD5C3] bg-white p-1"
          >
            {LOCALE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLocale(opt.code)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  locale === opt.code
                    ? 'bg-[#A8762E] text-white shadow-xs'
                    : 'text-[#635447] hover:text-[#2B2118]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {authUser ? (
            <>
              {renderUserIdentity()}
              <button
                type="button"
                disabled={signingOut}
                onClick={handleLogout}
                className="rounded-xl bg-[#2B2118] px-4 py-2 text-xs font-semibold text-[#F7F3EB] transition hover:bg-[#8C5F20] disabled:opacity-60"
              >
                {logoutLabel}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  pathname === '/login'
                    ? 'border-[#A8762E] bg-[#F5ECDD] text-[#8C5F20]'
                    : 'border-[#DFD5C3] bg-white text-[#2B2118] hover:border-[#A8762E] hover:text-[#8C5F20]'
                }`}
              >
                {loginLabel}
              </Link>

              <Link
                href="/signup"
                className="rounded-xl bg-[#2B2118] px-4 py-2 text-xs font-semibold text-[#F7F3EB] transition hover:bg-[#8C5F20]"
              >
                {t.nav.listStudio}
              </Link>
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          className="inline-flex items-center justify-center rounded-xl border border-[#DFD5C3] bg-white p-2 text-[#2B2118] md:hidden"
        >
          <span className="text-sm font-semibold">{mobileOpen ? '✕' : '☰'}</span>
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#DFD5C3] bg-[#F7F3EB] px-4 py-4 md:hidden">
          <nav className="flex flex-col space-y-3">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                  pathname === link.href
                    ? 'bg-[#F5ECDD] text-[#8C5F20]'
                    : 'text-[#635447] hover:bg-[#EDE6D8]'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#DFD5C3] pt-4">
            <div className="flex items-center gap-1 rounded-xl border border-[#DFD5C3] bg-white p-1">
              {LOCALE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLocale(opt.code)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    locale === opt.code ? 'bg-[#A8762E] text-white' : 'text-[#635447]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {authUser ? (
              <div className="flex items-center gap-2">
                {renderUserIdentity()}
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={handleLogout}
                  className="rounded-xl bg-[#2B2118] px-4 py-2 text-xs font-semibold text-[#F7F3EB] disabled:opacity-60"
                >
                  {logoutLabel}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-[#DFD5C3] bg-white px-3.5 py-2 text-xs font-semibold text-[#2B2118]"
                >
                  {loginLabel}
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#2B2118] px-4 py-2 text-xs font-semibold text-[#F7F3EB]"
                >
                  {t.nav.listStudio}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}