'use client';

import { Product } from '@/lib/types';
import { useLanguage } from '@/components/LanguageProvider';

export function ProductCard({ product }: { product: Product }) {
  const { t, pick } = useLanguage();

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#DFD5C3] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-48 w-full overflow-hidden bg-[#EDE6D8]">
        <img
          src={product.imageUrl}
          alt={pick(product.name)}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        {product.badge && (
          <span className="absolute left-3 top-3 rounded-full bg-[#F5ECDD] px-3 py-1 text-xs font-semibold text-[#8C5F20] shadow-xs">
            {pick(product.badge)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between text-xs text-[#635447]">
            <span>{product.brand} · {product.category}</span>
            <span className="font-medium text-[#A8762E]">
              ★ {product.rating.toFixed(1)}
            </span>
          </div>

          <h3 className="mt-1.5 text-base font-semibold text-[#2B2118]">
            {pick(product.name)}
          </h3>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-[#DFD5C3]/70 pt-4">
          <div>
            <span className="text-lg font-bold text-[#2B2118]">
              ${product.priceUsd}
            </span>
            <span className="block text-[11px] text-[#635447]/70">
              {t.cards.affiliateNote}
            </span>
          </div>

          <a
            href={product.affiliateUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="rounded-xl border border-[#DFD5C3] bg-[#F7F3EB] px-4 py-2 text-xs font-semibold text-[#2B2118] transition hover:border-[#A8762E] hover:bg-[#A8762E] hover:text-white"
          >
            {t.cards.buyNow} ↗
          </a>
        </div>
      </div>
    </article>
  );
}