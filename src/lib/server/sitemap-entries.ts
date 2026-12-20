import type { MetadataRoute } from 'next';
import { nonEmptyErrorMessage } from './ai-client';
import { loadPublishedArticlesForDisplay } from './news-list-load';
import { showDebugErrorsEnabled } from './show-debug-errors';
import { loadSiteConfigFromDisk } from './load-site-config';
import { fetchPublicProducts } from './public-api';
import { normalizeApiList } from './normalize-api-list';
import {
  pageSeoEntry,
  productIncludedInSitemap,
  siteHasGlobalNoIndex,
  sitemapPathsForConfig,
  absoluteUrl,
} from '@/lib/seo/page-seo';
import type { Product } from '@/lib/types';

export class SitemapBuildError extends Error {
  constructor(
    message: string,
    readonly debugDetail: string | null
  ) {
    super(message);
    this.name = 'SitemapBuildError';
  }
}

export function sitemapFailurePlainBody(err: SitemapBuildError): string {
  return showDebugErrorsEnabled() && err.debugDetail && err.debugDetail !== err.message
    ? `${err.message}\n${err.debugDetail}`
    : err.message;
}

function staticSitemapEntries(paths: string[]): MetadataRoute.Sitemap {
  return paths.map((path) => ({
    url: absoluteUrl(path),
    lastModified: new Date(),
  }));
}

function slugEntries(
  _base: string,
  prefix: string,
  items: unknown
): MetadataRoute.Sitemap {
  return normalizeApiList<{ slug?: string | null }>(items)
    .filter((item) => item && typeof item.slug === 'string' && item.slug.length > 0)
    .map((item) => ({
      url: absoluteUrl(`${prefix}/${item.slug}`),
      lastModified: new Date(),
    }));
}

export async function buildSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  let config: Awaited<ReturnType<typeof loadSiteConfigFromDisk>>;
  try {
    config = await loadSiteConfigFromDisk();
  } catch (err) {
    const message = nonEmptyErrorMessage(err, 'Could not load site config.');
    throw new SitemapBuildError(
      message,
      showDebugErrorsEnabled() ? message : null
    );
  }
  if (!config) {
    const message = 'Site not configured.';
    throw new SitemapBuildError(message, showDebugErrorsEnabled() ? message : null);
  }

  if (siteHasGlobalNoIndex(config)) {
    return staticSitemapEntries(sitemapPathsForConfig(config));
  }

  const staticRoutes = staticSitemapEntries(sitemapPathsForConfig(config));

  let productRoutes: MetadataRoute.Sitemap = [];
  if (config.siteMode !== 'news') {
    try {
      const products = await fetchPublicProducts(config.companySlug);
      const indexable = products.filter((p: Product) => productIncludedInSitemap(config, p));
      productRoutes = slugEntries('', '/shop', indexable);
    } catch (err) {
      const message = nonEmptyErrorMessage(err, 'Could not load products.');
      throw new SitemapBuildError(message, showDebugErrorsEnabled() ? message : null);
    }
  }

  let blogRoutes: MetadataRoute.Sitemap = [];
  if (!pageSeoEntry(config, 'blog')?.noIndex) {
    const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
    if (!loaded.ok) {
      throw new SitemapBuildError(loaded.message, loaded.debugDetail);
    }
    blogRoutes = slugEntries('', '/blog', loaded.articles);
  }

  return [...staticRoutes, ...productRoutes, ...blogRoutes];
}