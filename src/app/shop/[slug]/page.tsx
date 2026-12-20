import { notFound } from 'next/navigation';
import { StorefrontChildPage } from '@/components/storefront/with-storefront';
import { fetchPublicProducts } from '@/lib/server/public-api';
import { ProductBuyBox } from '@/components/storefront/product-buy-box';
import { ManagerProductEditLink } from '@/components/storefront/manager-product-edit-link';
import { ProductGallery } from '@/components/storefront/house/product-gallery';
import Link from 'next/link';
import Script from 'next/script';
import { productJsonLd } from '@/lib/seo/metadata';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { productGalleryImageUrls } from '@/lib/products/product-gallery-urls';
import {
  STOREFRONT_MAIN_PADDED_CLASS,
  STOREFRONT_TAP_LINK_CLASS,
} from '@/lib/storefront/storefront-layout';
import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { generateStorefrontProductMetadata } = await import(
    '@/lib/seo/generate-storefront-page-metadata'
  );
  return generateStorefrontProductMetadata(slug);
}

function relatedForProduct(product: Product, products: Product[]): Product[] {
  const catId = typeof product.category === 'string' ? product.category : product.category?.id;
  if (!catId) return products.filter((p) => p.id !== product.id).slice(0, 4);
  return products
    .filter((p) => {
      if (p.id === product.id) return false;
      const id = typeof p.category === 'string' ? p.category : p.category?.id;
      return id === catId;
    })
    .slice(0, 4);
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const config = await loadSiteConfigFromDisk();
  if (!config) notFound();
  const { slug } = await params;

  const products = await fetchPublicProducts(config.companySlug);
  const product = products.find((p) => p.slug === slug);
  if (!product) notFound();

  const jsonLd = productJsonLd(product, config);
  const related = relatedForProduct(product, products);
  const lang = storefrontLang(config);

  return (
    <>
      <Script
        id="product-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StorefrontChildPage
        activeNav="shop"
        mainClassName={`${STOREFRONT_MAIN_PADDED_CLASS} pb-24 md:pb-10`}
      >
        <nav className="mb-6 text-sm text-[var(--muted)]" aria-label={sfString(lang, 'breadcrumbAria')}>
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className={cn(STOREFRONT_TAP_LINK_CLASS, 'hover:text-[var(--foreground)]')}>
                {sfString(lang, 'navHome')}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/shop" className={cn(STOREFRONT_TAP_LINK_CLASS, 'hover:text-[var(--foreground)]')}>
                {sfString(lang, 'navProducts')}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="text-[var(--foreground)]">{product.name}</li>
          </ol>
        </nav>
        <div className="grid min-w-0 gap-8 overflow-x-hidden md:grid-cols-2">
          <div className="min-w-0 max-w-full">
            <ProductGallery
              images={productGalleryImageUrls(product)}
              name={product.name}
              brandColor={config.brandColor}
            />
          </div>
          <div className="min-w-0 max-w-full">
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
              <h1 className="min-w-0 break-words text-3xl font-bold text-[var(--foreground)] [overflow-wrap:anywhere]">
                {product.name}
              </h1>
              <ManagerProductEditLink productId={product.id} />
            </div>
            <ProductBuyBox product={product} config={config} relatedProducts={related} />
          </div>
        </div>
      </StorefrontChildPage>
    </>
  );
}