'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useLanguage } from '@/components/LanguageProvider';
import { translations } from '@/lib/translations';
import { Locale } from '@/lib/types';

interface LocalizedText {
  en: string;
  'zh-TW'?: string;
  es?: string;
}

interface BlogEntry {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  content: LocalizedText;
  cover_url: string | null; 
  author_name: string;
  related_product_category: string;
  related_retreat_location: string;
  tags?: string[];
  reading_time_minutes: number;
  published_at: string;
}

interface ProductItem {
  id: string;
  slug?: string;
  name: string | LocalizedText;
  category: string;
  price_usd?: number;
  image_url?: string | null;
}

interface RetreatItem {
  affiliate_url: any;
  id: string;
  slug?: string;
  title: string | LocalizedText;
  location: string;
  start_date?: string;
  price_usd?: number;
  cover_url?: string | null;
  image_url?: string | null;
  images?: string[] | null;
}

function resolveText(val: string | LocalizedText | undefined, locale: Locale): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  return val[locale] || val.en || '';
}

function rankRelatedBlogs(current: BlogEntry, candidates: BlogEntry[]): BlogEntry[] {
  const currentCat = current.related_product_category?.trim().toLowerCase() || '';
  const currentLoc = current.related_retreat_location?.trim().toLowerCase() || '';
  const currentTags = new Set((current.tags || []).map((t) => t.toLowerCase()));

  const scored = candidates.map((item) => {
    let score = 0;
    if (currentCat && item.related_product_category?.trim().toLowerCase() === currentCat) {
      score += 3;
    }
    if (currentLoc && item.related_retreat_location?.trim().toLowerCase() === currentLoc) {
      score += 3;
    }
    const overlap = (item.tags || []).filter((t) => currentTags.has(t.toLowerCase())).length;
    score += overlap * 2;
    return { item, score };
  });

  const matching = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  return (matching.length > 0 ? matching : scored).slice(0, 3).map((s) => s.item);
}

function renderInline(text: string) {
  const tokens = text.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g);

  return tokens.map((part, i) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-[#2B2118]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all font-medium text-[#8C5F20] underline hover:text-[#A8762E]"
        >
          {part}
        </a>
      );
    }

    return <span key={i}>{part}</span>;
  });
}

function BlogContentRenderer({ content }: { content: string }) {
  const normalized = content
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n');

  const rawLines = normalized.split('\n');
  const elements: React.ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (keyPrefix: string) => {
    if (bulletBuffer.length === 0) return;
    elements.push(
      <ul
        key={`${keyPrefix}-ul`}
        className="my-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#2B2118]"
      >
        {bulletBuffer.map((item, idx) => (
          <li key={idx}>{renderInline(item)}</li>
        ))}
      </ul>
    );
    bulletBuffer = [];
  };

  rawLines.forEach((rawLine, index) => {
    const line = rawLine.trim();

    if (!line) {
      flushBullets(`empty-${index}`);
      return;
    }

    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      flushBullets(`img-${index}`);
      elements.push(
        <figure
          key={`img-${index}`}
          className="my-5 overflow-hidden rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB]/40"
        >
          <img
            src={imgMatch[2]}
            alt={imgMatch[1] || 'Retreat view'}
            loading="lazy"
            onError={(e) => {
              const fig = e.currentTarget.closest('figure');
              if (fig) fig.style.display = 'none';
            }}
            className="h-64 w-full object-cover sm:h-72"
          />
          {imgMatch[1] && (
            <figcaption className="border-t border-[#DFD5C3]/60 px-4 py-2 text-xs text-[#635447]">
              {imgMatch[1]}
            </figcaption>
          )}
        </figure>
      );
      return;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushBullets(`h-${index}`);
      const level = headingMatch[1].length;
      const headingText = headingMatch[2].trim();

      if (level === 1 || level === 2) {
        elements.push(
          <h2
            key={`h2-${index}`}
            className="mt-6 text-xl font-bold tracking-tight text-[#2B2118]"
          >
            {renderInline(headingText)}
          </h2>
        );
      } else {
        elements.push(
          <h3
            key={`h3-${index}`}
            className="mt-5 text-lg font-bold tracking-tight text-[#2B2118]"
          >
            {renderInline(headingText)}
          </h3>
        );
      }
      return;
    }

    if (line.startsWith('- ')) {
      bulletBuffer.push(line.slice(2).trim());
      return;
    }

    flushBullets(`p-${index}`);
    elements.push(
      <p
        key={`p-${index}`}
        className="mt-3 text-sm leading-relaxed text-[#2B2118]"
      >
        {renderInline(line)}
      </p>
    );
  });

  flushBullets('end');

  return <div className="mt-6 space-y-2">{elements}</div>;
}

export default function BlogDetailClient() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const { locale } = useLanguage();
  const copy = translations[locale]?.blogDetailPage ?? translations.en.blogDetailPage;

  const [post, setPost] = useState<BlogEntry | null>(null);
  const [relatedBlogs, setRelatedBlogs] = useState<BlogEntry[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<ProductItem[]>([]);
  const [relatedRetreats, setRelatedRetreats] = useState<RetreatItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;

    async function loadDetail() {
      setLoading(true);
      setNotFound(false);
      const supabase = getSupabaseBrowserClient();

      const { data: blogData, error } = await supabase
        .from('blogs')
        .select('*')
        .eq('slug', slug)
        .eq('published', true)
        .maybeSingle();

      if (!active) return;

      if (error || !blogData) {
        setPost(null);
        setNotFound(true);
        setLoading(false);
        return;
      }

      const entry = blogData as BlogEntry;
      setPost(entry);

      const promises: PromiseLike<void>[] = [];

      // Fetch candidate published blogs (excluding current post) to link related articles
      promises.push(
        supabase
          .from('blogs')
          .select('*')
          .eq('published', true)
          .neq('id', entry.id)
          .order('published_at', { ascending: false })
          .limit(12)
          .then(({ data }) => {
            if (!active) return;
            const candidates = (data as BlogEntry[]) || [];
            setRelatedBlogs(rankRelatedBlogs(entry, candidates));
          })
      );

      if (entry.related_product_category?.trim()) {
        promises.push(
          supabase
            .from('products')
            .select('*')
            .eq('category', entry.related_product_category.trim())
            .limit(6)
            .then(({ data }) => {
              if (active) setRelatedProducts((data as ProductItem[]) || []);
            })
        );
      } else {
        setRelatedProducts([]);
      }

      if (entry.related_retreat_location?.trim()) {
        promises.push(
          supabase
            .from('retreats')
            .select('*')
            .eq('location', entry.related_retreat_location.trim())
            .limit(6)
            .then(({ data }) => {
              if (active) setRelatedRetreats((data as RetreatItem[]) || []);
            })
        );
      } else {
        setRelatedRetreats([]);
      }

      await Promise.all(promises);
      if (active) setLoading(false);
    }

    loadDetail();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <div className="p-12 text-center text-sm text-[#635447]">{copy.loading}</div>;
  }

  if (notFound || !post) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#2B2118]">{copy.notFoundTitle}</h1>
        <Link
          href="/blog"
          className="mt-4 inline-block rounded-xl bg-[#2B2118] px-4 py-2 text-xs font-semibold text-[#F7F3EB]"
        >
          {copy.backToBlog}
        </Link>
      </div>
    );
  }

  const title = resolveText(post.title, locale);
  const content = resolveText(post.content, locale);

  return (
    <>
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/blog"
        className="text-xs font-semibold text-[#8C5F20] hover:underline"
      >
        {copy.backToBlog}
      </Link>

      <article className="mt-4 rounded-3xl border border-[#DFD5C3] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#635447]">
          <span className="font-semibold text-[#2B2118]">{post.author_name}</span>
          <span>·</span>
          <span>
            {post.reading_time_minutes || 5} {copy.minRead}
          </span>
          {post.published_at && (
            <>
              <span>·</span>
              <span>{new Date(post.published_at).toLocaleDateString()}</span>
            </>
          )}
        </div>

        <h1 className="mt-3 text-3xl font-bold text-[#2B2118]">{title}</h1>

        {post.cover_url && (
          <img
            src={post.cover_url}
            alt={title}
            className="mt-6 h-72 w-full rounded-2xl object-cover"
          />
        )}

        <BlogContentRenderer content={content} />
      </article>

      <section className="mt-10 rounded-3xl border border-[#DFD5C3] bg-white p-6 sm:p-8">
        <h2 className="text-xl font-bold text-[#2B2118]">Related Articles</h2>

        {relatedBlogs.length === 0 ? (
          <p className="mt-4 text-xs text-[#635447]">No related articles found.</p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedBlogs.map((item) => {
              const itemTitle = resolveText(item.title, locale);
              const itemExcerpt = resolveText(item.excerpt, locale);
              return (
                <Link
                  key={item.id}
                  href={`/blog/${item.slug}`}
                  className="group block overflow-hidden rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB]/40 transition hover:border-[#8C5F20]"
                >
                  {item.cover_url && (
                    <img
                      src={item.cover_url}
                      alt={itemTitle}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="h-36 w-full object-cover"
                    />
                  )}
                  <div className="p-4">
                    <div className="text-sm font-bold text-[#2B2118] group-hover:text-[#8C5F20]">
                      {itemTitle}
                    </div>
                    {itemExcerpt && (
                      <p className="mt-1 line-clamp-2 text-xs text-[#635447]">
                        {itemExcerpt}
                      </p>
                    )}
                    <div className="mt-2 text-xs font-semibold text-[#8C5F20]">
                      {item.reading_time_minutes || 5} {copy.minRead}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-8 rounded-3xl border border-[#DFD5C3] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-[#2B2118]">{copy.relatedProductsTitle}</h2>
          {post.related_product_category && (
            <span className="rounded-full bg-[#F5ECDD] px-3 py-1 text-xs font-semibold text-[#8C5F20]">
              {post.related_product_category}
            </span>
          )}
        </div>

        {relatedProducts.length === 0 ? (
          <p className="mt-4 text-xs text-[#635447]">
            {copy.noProductsPrefix} &ldquo;{post.related_product_category}&rdquo;.
          </p>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((prod) => {
              const prodName = resolveText(prod.name, locale);
              return (
                <div
                  key={prod.id}
                  className="rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB]/40 p-4"
                >
                  {prod.image_url && (
                    <img
                      src={prod.image_url}
                      alt={prodName}
                      className="h-36 w-full rounded-xl object-cover"
                    />
                  )}
                  <div className="mt-3 text-sm font-bold text-[#2B2118]">{prodName}</div>
                  <div className="mt-1 text-xs text-[#635447]">{prod.category}</div>
                  {typeof prod.price_usd === 'number' && (
                    <div className="mt-2 text-xs font-bold text-[#8C5F20]">
                      ${prod.price_usd}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div> 
    <div  className="bg-[#F7F3EB]">
      <div  className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">

        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-[#2B2118]">{copy.relatedRetreatsTitle}</h2>
            {post.related_retreat_location && (
              <span className="rounded-full bg-[#EDE6D8] px-3 py-1 text-xs font-semibold text-[#635447]">
                {post.related_retreat_location}
              </span>
            )}
          </div>

          {relatedRetreats.length === 0 ? (
            <p className="mt-4 text-xs text-[#635447]">
              {copy.noRetreatsPrefix} &ldquo;{post.related_retreat_location}&rdquo;.
            </p>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedRetreats.map((ret) => {
                const retTitle = resolveText(ret.title, locale);
                const retImage =
                  ret.cover_url ||
                  ret.image_url ||
                  (Array.isArray(ret.images) ? ret.images[0] : null);
                const retHref = `${ret.affiliate_url}`;

                return (
                  <Link
                    key={ret.id}
                    href={retHref}
                    className="group block rounded-2xl border border-[#DFD5C3] bg-[#F7F3EB]/40 p-4 transition hover:border-[#8C5F20]"
                  >
                    {retImage && (
                      <img
                        src={retImage}
                        alt={retTitle}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="h-36 w-full rounded-xl object-cover"
                      />
                    )}
                    <div className="mt-3 text-sm font-bold text-[#2B2118] group-hover:text-[#8C5F20]">
                      {retTitle}
                    </div>
                    <div className="mt-1 text-xs text-[#635447]">{ret.location}</div>
                    {typeof ret.price_usd === 'number' && (
                      <div className="mt-2 text-xs font-bold text-[#8C5F20]">
                        ${ret.price_usd}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
      
    </div>
    </>
  );
}