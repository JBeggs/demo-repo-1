import type { SiteConfig } from '@/lib/site-config';
import { mergeSeoSettings } from '@/lib/site-config-commerce';
import { primaryProductListImage } from '@/lib/products/product-gallery-urls';
import { formatCurrency } from '@/lib/utils';
import {
  aboutPageEnabled,
  articlesPromoEnabled,
  policyPageEnabled,
} from '@/lib/storefront/storefront-site';
import { defaultDescriptionForStorefrontPage } from '@/lib/storefront/storefront-copy';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';
import type { Metadata } from 'next';

export const OWNER_SEO_PAGE_IDS = [
  'home',
  'shop',
  'about',
  'contact',
  'faq',
  'shipping',
  'returns',
  'privacy',
  'terms',
  'blog',
  'defaults',
] as const;

export type OwnerSeoPageId = (typeof OWNER_SEO_PAGE_IDS)[number];

export type PageSeoEntry = {
  title?: string;
  metaDescription?: string;
  ogImageUrl?: string;
  noIndex?: boolean;
};

export type CatalogSeoDefaults = {
  productTitleTemplate?: string;
  productDescriptionTemplate?: string;
  articleTitleTemplate?: string;
  articleDescriptionTemplate?: string;
};

export type ProductSeoEntry = {
  title?: string;
  description?: string;
  ogImage?: string;
  noIndex?: boolean;
};

export type ProductSeoSource = {
  id: string;
  name: string;
  description?: string;
  image?: string;
  images?: string[];
  image_thumbnail?: string;
  price?: string;
};

export const DEFAULT_PRODUCT_TITLE_TEMPLATE = '{name} | {business}';
export const DEFAULT_PRODUCT_DESC_TEMPLATE = '{description}';
export const DEFAULT_ARTICLE_TITLE_TEMPLATE = '{title} | {business}';
export const DEFAULT_ARTICLE_DESC_TEMPLATE = '{excerpt}';

export function ownerSeoPagesForConfig(config: SiteConfig): OwnerSeoPageId[] {
  const pages: OwnerSeoPageId[] = ['home', 'defaults'];
  if (config.siteMode === 'news') {
    pages.splice(1, 0, 'contact', 'blog');
    return pages;
  }
  pages.push('shop', 'contact');
  if (aboutPageEnabled(config)) pages.push('about');
  if (policyPageEnabled(config, 'faq')) pages.push('faq');
  if (policyPageEnabled(config, 'shipping')) pages.push('shipping');
  if (policyPageEnabled(config, 'returns')) pages.push('returns');
  if (policyPageEnabled(config, 'privacy')) pages.push('privacy');
  if (policyPageEnabled(config, 'terms')) pages.push('terms');
  if (articlesPromoEnabled(config)) pages.push('blog');
  return pages;
}

export function pageSeoEntry(
  config: SiteConfig,
  pageId: OwnerSeoPageId
): PageSeoEntry | undefined {
  if (pageId === 'defaults') return undefined;
  return config.pageSeo?.[pageId];
}

function siteOrigin(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
}

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = siteOrigin().replace(/\/$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

function applyTemplate(
  template: string,
  vars: Record<string, string | undefined>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key]?.trim() || '');
}

export function defaultTitleForPage(config: SiteConfig, pageId: OwnerSeoPageId): string {
  const name = config.name;
  if (pageId === 'home' || pageId === 'defaults') return name;
  const lang = storefrontLang(config);
  const keyMap: Partial<Record<OwnerSeoPageId, Parameters<typeof sfString>[1]>> = {
    shop: 'metaTitleShop',
    about: 'metaTitleAbout',
    contact: 'metaTitleContact',
    faq: 'metaTitleFaq',
    shipping: 'metaTitleShipping',
    returns: 'metaTitleReturns',
    privacy: 'metaTitlePrivacy',
    terms: 'metaTitleTerms',
    blog: 'metaTitleBlog',
  };
  const key = keyMap[pageId];
  return key ? sfString(lang, key, { business: name }) : name;
}

export function defaultDescriptionForPage(
  config: SiteConfig,
  pageId: Exclude<OwnerSeoPageId, 'defaults'>
): string {
  if (
    pageId === 'home' ||
    pageId === 'shop' ||
    pageId === 'contact' ||
    pageId === 'about'
  ) {
    return defaultDescriptionForStorefrontPage(config, pageId);
  }
  const pageContent = config.pageContent;
  const intro =
    pageId === 'faq' || pageId === 'shipping' || pageId === 'returns'
      ? undefined
      : pageContent?.[pageId as keyof typeof pageContent]?.intro;
  if (intro) return intro;
  // Never surface the raw route id ("shipping", "faq") — use the localized page label.
  const title = defaultTitleForPage(config, pageId);
  const label = title.replace(/\s*\|\s*[^|]+$/, '').trim();
  return label && label !== config.name ? `${config.name} — ${label}` : config.name;
}

export function resolveStaticPageSeo(
  config: SiteConfig,
  pageId: Exclude<OwnerSeoPageId, 'defaults'>,
  pathname: string
): { title: string; description: string; ogImage?: string; noIndex: boolean } {
  const global = mergeSeoSettings(config.seo);
  const entry = pageSeoEntry(config, pageId);
  const legacyHome =
    pageId === 'home'
      ? { title: global.siteTitle, description: global.metaDescription }
      : {};
  const title =
    entry?.title?.trim() ||
    legacyHome.title?.trim() ||
    defaultTitleForPage(config, pageId);
  const description =
    entry?.metaDescription?.trim() ||
    legacyHome.description?.trim() ||
    defaultDescriptionForPage(config, pageId);
  const ogImage =
    entry?.ogImageUrl?.trim() ||
    global.ogImageUrl?.trim() ||
    config.heroImageUrl?.trim() ||
    config.logoUrl?.trim() ||
    undefined;
  const noIndex = Boolean(entry?.noIndex || (pageId === 'home' && global.noIndex));
  void pathname;
  return {
    title: title.slice(0, 70),
    description: description.slice(0, 160),
    ogImage,
    noIndex,
  };
}

export function productSeoOverlayEntry(
  config: SiteConfig,
  productId: string
): ProductSeoEntry | undefined {
  return config.productSeo?.[productId];
}

export function productHasCustomSeoOverride(entry: ProductSeoEntry | undefined): boolean {
  if (!entry) return false;
  return Boolean(
    entry.title?.trim() ||
      entry.description?.trim() ||
      entry.ogImage?.trim() ||
      entry.noIndex === true
  );
}

export function defaultProductSeoDescription(
  config: SiteConfig,
  product: Pick<ProductSeoSource, 'name' | 'price'>
): string {
  let text = `${product.name} from ${config.name}`;
  const rawPrice = product.price?.trim();
  const priceNum = rawPrice ? Number.parseFloat(rawPrice) : Number.NaN;
  if (rawPrice && !Number.isNaN(priceNum) && priceNum > 0) {
    text += ` — ${formatCurrency(rawPrice)}`;
  }
  return text.slice(0, 160);
}

export function resolveProductSeo(
  config: SiteConfig,
  product: ProductSeoSource
): { title: string; description: string; ogImage?: string; noIndex: boolean } {
  const override = productSeoOverlayEntry(config, product.id);
  const defs = config.catalogSeo;
  const titleTpl = defs?.productTitleTemplate || DEFAULT_PRODUCT_TITLE_TEMPLATE;
  const descTpl = defs?.productDescriptionTemplate || DEFAULT_PRODUCT_DESC_TEMPLATE;

  const templatedTitle = applyTemplate(titleTpl, {
    name: product.name,
    business: config.name,
  }).slice(0, 70);
  const templatedDescription = applyTemplate(descTpl, {
    name: product.name,
    description: product.description || '',
    business: config.name,
  }).slice(0, 160);

  const title = (override?.title?.trim() || templatedTitle).slice(0, 70);
  let description = (override?.description?.trim() || templatedDescription).slice(0, 160);
  if (!description.trim()) {
    description = defaultProductSeoDescription(config, product);
  }

  const mainImage =
    primaryProductListImage({
      image: product.image || '',
      images: product.images,
      image_thumbnail: product.image_thumbnail,
    }) || product.image?.trim();
  const ogImage =
    override?.ogImage?.trim() || mainImage || config.logoUrl?.trim() || undefined;

  return {
    title,
    description,
    ogImage,
    noIndex: Boolean(override?.noIndex),
  };
}

export function productIncludedInSitemap(config: SiteConfig, product: ProductSeoSource): boolean {
  if (siteHasGlobalNoIndex(config)) return false;
  return !resolveProductSeo(config, product).noIndex;
}

export function resolveArticleSeo(
  config: SiteConfig,
  article: { title: string; excerpt?: string; hero_image_url?: string }
): { title: string; description: string; ogImage?: string } {
  const defs = config.catalogSeo;
  const titleTpl = defs?.articleTitleTemplate || DEFAULT_ARTICLE_TITLE_TEMPLATE;
  const descTpl = defs?.articleDescriptionTemplate || DEFAULT_ARTICLE_DESC_TEMPLATE;
  return {
    title: applyTemplate(titleTpl, {
      title: article.title,
      business: config.name,
    }).slice(0, 70),
    description: applyTemplate(descTpl, {
      title: article.title,
      excerpt: article.excerpt || '',
      business: config.name,
    }).slice(0, 160),
    ogImage: article.hero_image_url || config.heroImageUrl || config.logoUrl || undefined,
  };
}

export function buildStorefrontMetadata(params: {
  config: SiteConfig;
  pathname: string;
  title: string;
  description: string;
  ogImage?: string;
  noIndex?: boolean;
}): Metadata {
  const { config, pathname, title, description, ogImage, noIndex } = params;
  const canonical = absoluteUrl(pathname);
  const image = ogImage ? absoluteUrl(ogImage) : undefined;
  const seo = mergeSeoSettings(config.seo);
  return {
    title,
    description,
    alternates: { canonical },
    robots: noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: config.name,
      type: 'website',
      images: image ? [{ url: image, alt: title }] : undefined,
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title,
      description,
      images: image ? [image] : undefined,
      site: seo.twitterHandle || undefined,
    },
  };
}

export function organizationJsonLd(config: SiteConfig) {
  const origin = siteOrigin();
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: config.name,
    url: origin,
    logo: config.logoUrl ? absoluteUrl(config.logoUrl) : undefined,
    description: config.description,
  };
}

export function sitemapPathsForConfig(config: SiteConfig): string[] {
  const paths = new Set<string>(['/']);
  if (config.siteMode === 'news') {
    const enabled = ownerSeoPagesForConfig(config);
    if (enabled.includes('contact') && !pageSeoEntry(config, 'contact')?.noIndex) {
      paths.add('/contact');
    }
    if (enabled.includes('blog') && !pageSeoEntry(config, 'blog')?.noIndex) {
      paths.add('/blog');
      paths.add('/articles');
    }
    return [...paths];
  }
  const staticPages: Array<{ id: OwnerSeoPageId; path: string }> = [
    { id: 'home', path: '/' },
    { id: 'shop', path: '/shop' },
    { id: 'about', path: '/about' },
    { id: 'contact', path: '/contact' },
    { id: 'faq', path: '/faq' },
    { id: 'shipping', path: '/shipping' },
    { id: 'returns', path: '/returns' },
    { id: 'privacy', path: '/privacy' },
    { id: 'terms', path: '/terms' },
    { id: 'blog', path: '/blog' },
  ];
  for (const row of staticPages) {
    if (!ownerSeoPagesForConfig(config).includes(row.id)) continue;
    if (pageSeoEntry(config, row.id)?.noIndex) continue;
    paths.add(row.path);
  }
  return [...paths];
}

export function siteHasGlobalNoIndex(config: SiteConfig): boolean {
  return mergeSeoSettings(config.seo).noIndex === true;
}