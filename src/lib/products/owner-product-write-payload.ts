import { MAX_PRODUCT_GALLERY_IMAGES } from '@/lib/products/product-gallery-urls';

export type OwnerProductWriteBody = {
  name?: string;
  description?: string;
  price?: string;
  image?: string;
  images?: string[];
  category?: string;
  status?: string;
  in_stock?: boolean;
  stock_quantity?: number | null;
  track_inventory?: boolean;
  sku?: string;
};

export type NormalizedOwnerProductWrite = {
  name: string;
  description: string;
  price: string;
  image: string;
  images: string[];
  category: string;
  status: 'active' | 'draft';
  in_stock: boolean;
  stock_quantity?: number | null;
  track_inventory?: boolean;
  sku?: string;
};

function normalizeGalleryUrls(image?: string, images?: string[]): string[] {
  const fromArray = Array.isArray(images)
    ? images.map((u) => (typeof u === 'string' ? u.trim() : '')).filter(Boolean)
    : [];
  const deduped: string[] = [];
  for (const url of fromArray) {
    if (!deduped.includes(url)) deduped.push(url);
    if (deduped.length >= MAX_PRODUCT_GALLERY_IMAGES) break;
  }
  if (deduped.length > 0) return deduped;
  const main = image?.trim();
  return main ? [main] : [];
}

/** Maps owner UI JSON to 3pillars product create/update payload (gallery order preserved; index 0 = main). */
export function normalizeOwnerProductWrite(
  body: OwnerProductWriteBody
): NormalizedOwnerProductWrite | { error: string } {
  const name = body.name?.trim();
  const category = body.category?.trim();
  if (!name || !category) {
    return { error: 'Name and category are required' };
  }

  const gallery = normalizeGalleryUrls(body.image, body.images);
  const image = gallery[0] || body.image?.trim() || 'https://placehold.co/600x600/png?text=Product';

  return {
    name,
    description: body.description?.trim() || name,
    price: body.price?.trim() || '0',
    category,
    image,
    images: gallery.length > 0 ? gallery : [image],
    status: body.status === 'draft' ? 'draft' : 'active',
    in_stock: body.in_stock !== false,
    stock_quantity: body.stock_quantity,
    track_inventory: body.track_inventory,
    sku: body.sku?.trim() || undefined,
  };
}