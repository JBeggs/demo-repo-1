'use client';

import { useState } from 'react';
import { useCart } from '@/components/cart/cart-provider';
import { Button } from '@/components/ui/button';
import type { Product } from '@/lib/types';
import { primaryProductListImage } from '@/lib/products/product-gallery-urls';

export function AddToCartButton({
  product,
  brandColor,
}: {
  product: Product;
  brandColor: string;
}) {
  const { addLine } = useCart();
  const [added, setAdded] = useState(false);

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
      {added ? 'Added to cart' : 'Add to cart'}
    </Button>
  );
}