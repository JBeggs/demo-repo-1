import type { Product } from '@/lib/types';

/** Shared demo catalog for local mock API and server-side storefront fetches. */
export const BUILTIN_STOREFRONT_DEMO_PRODUCTS: Product[] = [
  {
    id: '1',
    slug: 'sourdough-loaf',
    name: 'Sourdough Loaf',
    description: 'Slow-fermented daily bake.',
    price: '65.00',
    image: 'https://placehold.co/600x600/1f2633/a9b6c8/png?text=Sourdough',
    category: 'shop',
    in_stock: true,
    status: 'active',
    featured: true,
    created_at: '',
    updated_at: '',
  },
  {
    id: '2',
    slug: 'butter-croissant',
    name: 'Butter Croissant',
    description: 'Flaky, buttery classic.',
    price: '28.00',
    image: 'https://placehold.co/600x600/1f2633/a9b6c8/png?text=Croissant',
    category: 'shop',
    in_stock: true,
    status: 'active',
    featured: false,
    created_at: '',
    updated_at: '',
  },
];

export function builtinStorefrontDemoProducts(): Product[] {
  return BUILTIN_STOREFRONT_DEMO_PRODUCTS.map((p) => ({ ...p }));
}

export function builtinStorefrontDemoProductsNoImages(): Product[] {
  return BUILTIN_STOREFRONT_DEMO_PRODUCTS.map((p) => {
    const { image: _image, images: _images, ...rest } = p;
    return { ...rest, image: '' };
  });
}