'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/components/cart/cart-provider';
import { Button } from '@/components/ui/button';
import type { Product } from '@/lib/types';
import { primaryProductListImage } from '@/lib/products/product-gallery-urls';
import { sfString } from '@/lib/i18n/storefront-ui';
import { useStorefrontLang } from '@/lib/i18n/storefront-lang-context';

export function ProductPurchaseCta({
  product,
  brandColor,
  cartEnabled,
}: {
  product: Product;
  brandColor: string;
  cartEnabled: boolean;
}) {
  const lang = useStorefrontLang();
  const { addLine } = useCart();
  const [added, setAdded] = useState(false);

  if (!cartEnabled) {
    return (
      <div className="mt-8">
        <Link
          href="/contact"
          className="inline-flex items-center justify-center rounded-md border px-4 py-2 text-sm font-medium"
        >
          {sfString(lang, 'contactUsToOrder')}
        </Link>
        <p className="mt-2 text-sm text-[var(--muted)]">{sfString(lang, 'cartNotEnabledYet')}</p>
      </div>
    );
  }

  return (
    <Button
      type="button"
      className="mt-8"
      style={{ backgroundColor: brandColor }}
      disabled={product.in_stock === false}
      onClick={async () => {
        await addLine({
          productId: product.id,
          slug: product.slug,
          name: product.name,
          image: primaryProductListImage(product),
          price: product.price,
          quantity: 1,
        });
        setAdded(true);
        setTimeout(() => setAdded(false), 2000);
      }}
    >
      {added ? sfString(lang, 'addedToCart') : sfString(lang, 'addToCart')}
    </Button>
  );
}