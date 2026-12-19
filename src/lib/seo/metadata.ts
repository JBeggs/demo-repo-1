import type { Metadata } from 'next';
import type { SiteConfig } from '@/lib/site-config';
import { mergeSeoSettings } from '@/lib/site-config-commerce';

const hasCustomSiteIcons = (config: SiteConfig | null | undefined): boolean =>
  Boolean(config?.logoUrl?.trim() && config.siteIcons?.iconUrl);

/** Favicon / PWA icons when tenant logo is published (otherwise Next uses default app/icon). */
export function siteIconsMetadata(config: SiteConfig): Metadata['icons'] {
  const icons = config.siteIcons;
  if (!icons) return undefined;
  return {
    icon: [
      { url: icons.faviconUrl, sizes: '48x48' },
      { url: icons.iconUrl, sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: icons.appleTouchIconUrl, sizes: '180x180', type: 'image/png' }],
  };
}

export function mergeSiteMetadataWithIcons(
  base: Metadata,
  config: SiteConfig | null
): Metadata {
  if (!hasCustomSiteIcons(config) || !config) return base;
  return {
    ...base,
    icons: siteIconsMetadata(config),
    manifest: config.siteIcons?.manifestUrl,
    appleWebApp: {
      title: config.name,
    },
  };
}

export function siteMetadata(config: SiteConfig, overrides?: { title?: string; description?: string }): Metadata {
  const seo = mergeSeoSettings(config.seo);
  const title = overrides?.title || seo.siteTitle || config.name;
  const description =
    overrides?.description || seo.metaDescription || config.description?.slice(0, 160) || config.name;
  const ogImage = seo.ogImageUrl || config.logoUrl || undefined;

  const base: Metadata = {
    title,
    description,
    robots: seo.noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      siteName: config.name,
      images: ogImage ? [{ url: ogImage, alt: config.name }] : undefined,
      type: 'website',
    },
    twitter: seo.twitterHandle
      ? { card: 'summary_large_image', site: seo.twitterHandle }
      : undefined,
  };
  return mergeSiteMetadataWithIcons(base, config);
}

export function productJsonLd(product: {
  name: string;
  description?: string;
  image?: string;
  price: string;
  slug: string;
  in_stock?: boolean;
}, config: SiteConfig) {
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com';
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.image ? [product.image] : undefined,
    sku: product.slug,
    offers: {
      '@type': 'Offer',
      url: `${origin}/shop/${product.slug}`,
      priceCurrency: 'ZAR',
      price: product.price,
      availability: product.in_stock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
    brand: {
      '@type': 'Brand',
      name: config.name,
    },
  };
}