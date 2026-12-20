'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import type { Product } from '@/lib/types';
import { AppImage } from '@/components/ui/app-image';
import { formatCurrency, cn } from '@/lib/utils';
import {
  primaryProductListImage,
  productGalleryImageUrls,
} from '@/lib/products/product-gallery-urls';
import { useCart } from '@/components/cart/cart-provider';
import { useCartToast } from '@/components/cart/cart-toast-provider';
import { ManagerProductEditLink } from '@/components/storefront/manager-product-edit-link';
import { StorefrontImagePlaceholder } from '@/components/storefront/storefront-image-placeholder';
import { sfString } from '@/lib/i18n/storefront-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

const NEW_PRODUCT_DAYS = 30;

function isNewProduct(createdAt?: string): boolean {
  if (!createdAt) return false;
  const created = Date.parse(createdAt);
  if (Number.isNaN(created)) return false;
  return Date.now() - created < NEW_PRODUCT_DAYS * 24 * 60 * 60 * 1000;
}

function isOnSale(product: Product): boolean {
  const compare = product.compare_at_price?.trim();
  if (!compare) return false;
  const price = Number.parseFloat(product.price);
  const was = Number.parseFloat(compare);
  return !Number.isNaN(price) && !Number.isNaN(was) && was > price;
}

export function ProductCard({
  product,
  brandColor,
  cartEnabled,
  className,
  imageClassName,
  lang,
}: {
  product: Product;
  brandColor: string;
  cartEnabled: boolean;
  className?: string;
  imageClassName?: string;
  lang?: string | null;
}) {
  const uiLang = asScriptedChatLang(lang || 'en');
  const gallery = productGalleryImageUrls(product);
  const primary = primaryProductListImage(product);
  const hoverImage = gallery[1];
  const { addLine } = useCart();
  const { notifyAdded } = useCartToast();
  const [adding, setAdding] = useState(false);

  const showNew = isNewProduct(product.created_at);
  const showSale = isOnSale(product);

  async function quickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!cartEnabled || product.in_stock === false) return;
    setAdding(true);
    try {
      await addLine({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: primary,
        price: product.price,
        quantity: 1,
      });
      notifyAdded(product.name);
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className={cn('group relative', className)}>
      <div className="absolute right-1 top-1 z-20 flex flex-col items-end gap-1">
        <ManagerProductEditLink productId={product.id} />
      </div>
      <Link
        href={`/shop/${product.slug}`}
        aria-label={product.name?.trim() || sfString(uiLang, 'productViewAria')}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] rounded-xl"
      >
        <div
          className={cn(
            'media-placeholder relative overflow-hidden bg-[var(--accent-soft)]',
            imageClassName || 'aspect-square rounded-xl'
          )}
        >
          {primary ? (
            <>
              <AppImage
                src={primary}
                alt={product.name}
                fill
                className={cn(
                  'object-cover transition-opacity duration-300',
                  hoverImage ? 'group-hover:opacity-0' : 'group-hover:scale-[1.02]'
                )}
              />
              {hoverImage ? (
                <AppImage
                  src={hoverImage}
                  alt=""
                  fill
                  className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  aria-hidden
                />
              ) : null}
            </>
          ) : (
            <StorefrontImagePlaceholder
              variant="product"
              alt={`${product.name} — illustrative placeholder`}
              brandColor={brandColor}
              className="absolute inset-0"
            />
          )}
          {(showNew || showSale) && (
            <div className="absolute left-2 top-2 flex flex-col gap-1">
              {showSale ? (
                <span className="rounded bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--surface)]">
                  {sfString(uiLang, 'productBadgeSale')}
                </span>
              ) : null}
              {showNew ? (
                <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--foreground)]">
                  {sfString(uiLang, 'productBadgeNew')}
                </span>
              ) : null}
            </div>
          )}
          {cartEnabled && product.in_stock !== false ? (
            <button
              type="button"
              aria-label={sfString(uiLang, 'productQuickAddAria', { name: product.name })}
              className="absolute bottom-2 right-2 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] opacity-100 shadow-sm transition sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              onClick={quickAdd}
              disabled={adding}
            >
              {adding ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Plus className="h-4 w-4" aria-hidden />
              )}
            </button>
          ) : null}
        </div>
        <h3 className="mt-2 line-clamp-2 min-h-[2.75rem] text-sm font-semibold leading-snug text-[var(--foreground)]">
          {product.name}
        </h3>
        <p className="mt-0.5 flex items-baseline gap-2 text-sm">
          <span className="font-bold text-[var(--foreground)]" style={{ color: brandColor }}>
            {formatCurrency(product.price)}
          </span>
          {showSale && product.compare_at_price ? (
            <span className="text-[var(--muted)] line-through">{formatCurrency(product.compare_at_price)}</span>
          ) : null}
        </p>
      </Link>
    </article>
  );
}