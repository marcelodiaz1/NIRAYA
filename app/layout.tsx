import type { Metadata } from 'next';
import './globals.css';
import { LanguageProvider } from '@/components/LanguageProvider';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
export const instant = false;
export const metadata: Metadata = {
  title: 'NIRAYA — Discover Yoga Teachers, Classes & Mindful Gear',
  description:
    'Find certified yoga instructors, explore local classes, and shop curated yoga products in English, Traditional Chinese, and Spanish.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#faf8f5] text-stone-900 antialiased">
        <LanguageProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}