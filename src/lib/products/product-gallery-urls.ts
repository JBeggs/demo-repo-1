import type { Product } from '@/lib/types';

export const MAX_PRODUCT_GALLERY_IMAGES = 5;

export function productGalleryImageUrls(
  product: Pick<Product, 'image' | 'images'>
): string[] {
  const extras = Array.isArray(product.images) ? product.images : [];
  const ordered: string[] = [];
  const seen = new Set<string>();
  const push = (raw: string | undefined | null) => {
    const url = raw?.trim();
    if (!url || seen.has(url) || ordered.length >= MAX_PRODUCT_GALLERY_IMAGES) return;
    seen.add(url);
    ordered.push(url);
  };
  push(product.image);
  for (const url of extras) push(url);
  return ordered;
}

export function primaryProductListImage(
  product: Pick<Product, 'image' | 'image_thumbnail' | 'images'>
): string {
  const gallery = productGalleryImageUrls(product);
  return product.image_thumbnail || gallery[0] || product.image || '';
}