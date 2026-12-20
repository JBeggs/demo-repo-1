'use client';

import Link from 'next/link';
import { Package } from 'lucide-react';
import type { Category, Product } from '@/lib/types';
import { ProductCard } from '@/components/storefront/product-card';
import { cn } from '@/lib/utils';
import { sfString } from '@/lib/i18n/storefront-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

export type CategoryShelf = {
  name: string;
  slug: string;
  products: Product[];
};

function sortProducts(products: Product[]): Product[] {
  return [...products].sort((a, b) =>
    (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' })
  );
}

export function buildCategoryShelves(products: Product[], categories: Category[]): CategoryShelf[] {
  const byCat = new Map<string, Product[]>();
  for (const p of products) {
    const id = typeof p.category === 'string' ? p.category : p.category?.id;
    if (!id) continue;
    const list = byCat.get(id) || [];
    list.push(p);
    byCat.set(id, list);
  }
  const shelves: CategoryShelf[] = [];
  for (const cat of categories) {
    const prods = sortProducts(byCat.get(cat.id) || []).slice(0, 20);
    if (prods.length === 0) continue;
    shelves.push({
      name: cat.name,
      slug: cat.slug || cat.id,
      products: prods,
    });
  }
  return shelves.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

export function HouseCategoryShelves({
  shelves,
  brandColor,
  cartEnabled,
  lang,
}: {
  shelves: CategoryShelf[];
  brandColor: string;
  cartEnabled: boolean;
  lang?: string | null;
}) {
  const uiLang = asScriptedChatLang(lang || 'en');
  if (shelves.length === 0) {
    return (
      <section className="bg-[var(--background)] py-16">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <Package className="mx-auto mb-4 h-14 w-14 opacity-30" aria-hidden />
          <p className="font-medium text-[var(--foreground)]">
            {sfString(uiLang, 'shelvesEmptyTitle')}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
            {sfString(uiLang, 'shelvesEmptyHint')}
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex rounded-lg px-6 py-3 text-sm font-semibold text-[var(--surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            style={{ backgroundColor: brandColor }}
          >
            {sfString(uiLang, 'shelvesBrowseProducts')}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      {shelves.map((shelf, index) => (
        <section
          key={shelf.slug}
          className={cn('py-14', index % 2 === 0 ? 'bg-[var(--background)]' : 'bg-[var(--surface)]')}
        >
          <div className="mx-auto max-w-6xl px-4">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[var(--foreground)] md:text-3xl">{shelf.name}</h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {sfString(uiLang, 'shelvesOurProducts')}
                </p>
              </div>
              {shelf.products.length > 8 ? (
                <Link
                  href={`/shop?category=${encodeURIComponent(shelf.slug)}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  <Package className="h-4 w-4" aria-hidden />
                  {sfString(uiLang, 'shelvesViewAll', { count: shelf.products.length })}
                </Link>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {shelf.products.slice(0, 12).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  brandColor={brandColor}
                  cartEnabled={cartEnabled}
                  lang={lang}
                />
              ))}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}