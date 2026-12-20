'use client';

import type { Category, Product } from '@/lib/types';
import { ProductCard } from '@/components/storefront/product-card';
import {
  buildCategoryShelves,
  type CategoryShelf,
} from '@/components/storefront/house/house-category-shelves';
import { productGridColumnClass } from '@/lib/storefront/storefront-layout';
import { sfString } from '@/lib/i18n/storefront-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

const LIST_IMAGE_CLASS =
  'aspect-[4/5] w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--accent-soft)]';

export function HouseShopCatalog({
  products,
  categories,
  brandColor,
  cartEnabled,
  groupByCategory,
  lang,
}: {
  products: Product[];
  categories: Category[];
  brandColor: string;
  cartEnabled: boolean;
  groupByCategory: boolean;
  lang?: string | null;
}) {
  const uiLang = asScriptedChatLang(lang || 'en');
  if (products.length === 0) {
    return (
      <p className="py-12 text-center text-[var(--muted)]">
        {sfString(uiLang, 'shopNoProductsMatch')}
      </p>
    );
  }

  if (!groupByCategory) {
    return (
      <>
        <h2 className="sr-only">{sfString(uiLang, 'shopProductResultsSr')}</h2>
        <ShopFlatGrid
          products={products}
          brandColor={brandColor}
          cartEnabled={cartEnabled}
          lang={lang}
        />
      </>
    );
  }

  const shelves = buildCategoryShelves(products, categories);
  if (shelves.length <= 1) {
    return (
      <>
        <h2 className="sr-only">{sfString(uiLang, 'shopAllProductsSr')}</h2>
        <ShopFlatGrid
          products={products}
          brandColor={brandColor}
          cartEnabled={cartEnabled}
          lang={lang}
        />
      </>
    );
  }

  return (
    <div className="space-y-12 sm:space-y-14">
      {shelves.map((shelf) => (
        <CategoryProductSection
          key={shelf.slug}
          shelf={shelf}
          brandColor={brandColor}
          cartEnabled={cartEnabled}
          lang={lang}
        />
      ))}
    </div>
  );
}

function CategoryProductSection({
  shelf,
  brandColor,
  cartEnabled,
  lang,
}: {
  shelf: CategoryShelf;
  brandColor: string;
  cartEnabled: boolean;
  lang?: string | null;
}) {
  return (
    <section aria-labelledby={`shop-cat-${shelf.slug}`} className="min-w-0">
      <h2 id={`shop-cat-${shelf.slug}`} className="mb-4 text-xl font-semibold text-[var(--foreground)] sm:mb-5 sm:text-2xl">
        {shelf.name}
      </h2>
      <ShopFlatGrid
        products={shelf.products}
        brandColor={brandColor}
        cartEnabled={cartEnabled}
        lang={lang}
      />
    </section>
  );
}

function ShopFlatGrid({
  products,
  brandColor,
  cartEnabled,
  lang,
}: {
  products: Product[];
  brandColor: string;
  cartEnabled: boolean;
  lang?: string | null;
}) {
  return (
    <ul className={productGridColumnClass(products.length)}>
      {products.map((product) => (
        <li key={product.id} className="min-w-0 list-none">
          <ProductCard
            product={product}
            brandColor={brandColor}
            cartEnabled={cartEnabled}
            lang={lang}
            className="h-full"
            imageClassName={LIST_IMAGE_CLASS}
          />
        </li>
      ))}
    </ul>
  );
}