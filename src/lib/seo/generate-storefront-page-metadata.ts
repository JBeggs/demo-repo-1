import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  buildStorefrontMetadata,
  resolveArticleSeo,
  resolveProductSeo,
  resolveStaticPageSeo,
  type OwnerSeoPageId,
} from './page-seo';
import { mergeSiteMetadataWithIcons } from './metadata';
import { wtString } from '@/lib/i18n/walkthrough-copy';
import { walkthroughLangFromCookie } from '@/lib/server/walkthrough-lang-cookie';

export async function generateStorefrontStaticPageMetadata(
  pageId: Exclude<OwnerSeoPageId, 'defaults'>,
  pathname: string
) {
  const config = await loadSiteConfigFromDisk();
  if (!config) {
    // Unlaunched builder at "/": tab title in the remembered walkthrough language.
    const lang = (await walkthroughLangFromCookie()) ?? 'en';
    return { title: wtString(lang, 'regionLabel') };
  }
  const resolved = resolveStaticPageSeo(config, pageId, pathname);
  const base = buildStorefrontMetadata({
    config,
    pathname,
    title: resolved.title,
    description: resolved.description,
    ogImage: resolved.ogImage,
    noIndex: resolved.noIndex,
  });
  return mergeSiteMetadataWithIcons(base, config);
}

export async function generateStorefrontProductMetadata(slug: string) {
  const config = await loadSiteConfigFromDisk();
  if (!config) return { title: 'Product' };
  const { fetchPublicProducts } = await import('@/lib/server/public-api');
  const products = await fetchPublicProducts(config.companySlug);
  const product = products.find((p) => p.slug === slug);
  if (!product) return { title: 'Product' };
  const seo = resolveProductSeo(config, product);
  const base = buildStorefrontMetadata({
    config,
    pathname: `/shop/${slug}`,
    title: seo.title,
    description: seo.description,
    ogImage: seo.ogImage,
    noIndex: seo.noIndex,
  });
  return mergeSiteMetadataWithIcons(base, config);
}

export async function generateStorefrontArticleMetadata(slug: string, prefix: '/blog' | '/articles') {
  const config = await loadSiteConfigFromDisk();
  if (!config) return { title: 'Article' };
  const { loadPublishedArticlesForDisplay } = await import('@/lib/server/news-list-load');
  const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
  if (!loaded.ok) return { title: 'Article' };
  const post = loaded.articles.find((p) => p.slug === slug);
  if (!post) return { title: 'Article' };
  const seo = resolveArticleSeo(config, post);
  const base = buildStorefrontMetadata({
    config,
    pathname: `${prefix}/${slug}`,
    title: seo.title,
    description: seo.description,
    ogImage: seo.ogImage,
  });
  return mergeSiteMetadataWithIcons(base, config);
}