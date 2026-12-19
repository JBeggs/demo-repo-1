'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, Package, ShoppingCart, Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { products as productsApi, categories as categoriesApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import type { Product, Category } from '@/lib/types';
import { AppImage } from '@/components/ui/app-image';

const layoutStyles = {
  modern: {
    grid: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    card: 'rounded-2xl',
    image: 'rounded-xl',
  },
  classic: {
    grid: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    card: 'rounded-lg',
    image: 'rounded-t-lg',
  },
  minimal: {
    grid: 'grid-cols-1 sm:grid-cols-2',
    card: 'rounded-none border-0 border-b',
    image: 'rounded-none',
  },
  bold: {
    grid: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    card: 'rounded-3xl shadow-lg',
    image: 'rounded-2xl',
  },
};

export default function PreviewPage() {
  const router = useRouter();
  const { company } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [layout] = useState<keyof typeof layoutStyles>('modern');

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [productsData, categoriesData] = await Promise.all([
          productsApi.list({ status: 'active' }),
          categoriesApi.list(),
        ]);
        setProducts(productsData);
        setCategories(categoriesData);
      } catch (error) {
        console.error('Failed to load store data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  const productCategoryId = (p: Product) =>
    typeof p.category === 'string' ? p.category : p.category?.id;

  const productCategoryLabel = (p: Product) =>
    p.category_name ||
    (typeof p.category === 'object' ? p.category?.name : undefined);

  const filteredProducts = selectedCategory
    ? products.filter((p) => productCategoryId(p) === selectedCategory)
    : products;

  const styles = layoutStyles[layout];
  const brandColor = company?.brand_color || '#3B82F6';

  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <header
        className="border-b"
        style={{ borderColor: `${brandColor}20` }}
      >
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {company?.logo_url ? (
                <AppImage
                  src={company.logo_url}
                  alt={company.name}
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-lg object-cover"
                />
              ) : (
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-lg text-xl font-bold text-white"
                  style={{ backgroundColor: brandColor }}
                >
                  {company?.name?.charAt(0) || 'S'}
                </div>
              )}
              <div>
                <h1 className="text-xl font-bold text-[var(--foreground)]">
                  {company?.name || 'Your Store'}
                </h1>
                {company?.description && (
                  <p className="text-sm text-[var(--muted)]">{company.description}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                className="relative rounded-full p-2 hover:bg-[var(--accent-soft)]"
                style={{ color: brandColor }}
              >
                <ShoppingCart className="h-6 w-6" />
                <span
                  className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full text-xs text-white"
                  style={{ backgroundColor: brandColor }}
                >
                  0
                </span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-center justify-between">
          <div className="inline-flex rounded-lg bg-yellow-50 px-3 py-1.5 text-sm text-yellow-800">
            Preview Mode — This is how your store will look to customers
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(`https://${company?.slug}.example.com`, '_blank')}
            disabled
          >
            <ExternalLink className="mr-2 h-4 w-4" />
            Open Live Store
          </Button>
        </div>

        {categories.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedCategory(null)}
              className={cn(
                'rounded-full px-4 py-2 text-sm font-medium transition-colors',
                !selectedCategory
                  ? 'text-white'
                  : 'bg-[var(--accent-soft)] text-[var(--muted)] hover:bg-[var(--accent-soft)]'
              )}
              style={!selectedCategory ? { backgroundColor: brandColor } : undefined}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={cn(
                  'rounded-full px-4 py-2 text-sm font-medium transition-colors',
                  selectedCategory === category.id
                    ? 'text-white'
                    : 'bg-[var(--accent-soft)] text-[var(--muted)] hover:bg-[var(--accent-soft)]'
                )}
                style={
                  selectedCategory === category.id
                    ? { backgroundColor: brandColor }
                    : undefined
                }
              >
                {category.name}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--muted)]" />
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className={cn('grid gap-6', styles.grid)}>
            {filteredProducts.map((product) => (
              <Card key={product.id} className={cn('overflow-hidden', styles.card)}>
                <div className="relative aspect-square bg-[var(--accent-soft)]">
                  {product.image ? (
                    <AppImage
                      src={product.image}
                      alt={product.name}
                      fill
                      className={cn('object-cover', styles.image)}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Package className="h-12 w-12 text-[var(--muted)]" />
                    </div>
                  )}
                  {product.compare_at_price && (
                    <span
                      className="absolute left-3 top-3 rounded-full px-2 py-1 text-xs font-medium text-white"
                      style={{ backgroundColor: brandColor }}
                    >
                      Sale
                    </span>
                  )}
                </div>
                <CardContent className="p-4">
                  <p className="text-xs text-[var(--muted)]">{productCategoryLabel(product)}</p>
                  <h3 className="mt-1 font-semibold text-[var(--foreground)]">{product.name}</h3>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-lg font-bold" style={{ color: brandColor }}>
                      {formatCurrency(product.price)}
                    </span>
                    {product.compare_at_price && (
                      <span className="text-sm text-[var(--muted)] line-through">
                        {formatCurrency(product.compare_at_price)}
                      </span>
                    )}
                  </div>
                  <Button
                    className="mt-4 w-full"
                    style={{ backgroundColor: brandColor }}
                  >
                    Add to Cart
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent-soft)]">
              <Package className="h-8 w-8 text-[var(--muted)]" />
            </div>
            <h3 className="text-lg font-medium text-[var(--foreground)]">No products yet</h3>
            <p className="mt-1 text-[var(--muted)]">
              Add products from the wizard to see them here.
            </p>
            <Button className="mt-4" onClick={() => router.push('/wizard')}>
              Go to Wizard
            </Button>
          </div>
        )}
      </div>

      <footer className="border-t bg-[var(--accent-soft)] py-8">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-sm text-[var(--muted)]">
            &copy; {new Date().getFullYear()} {company?.name || 'Your Store'}. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
