import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import { OnboardingEntry } from '@/components/onboarding/onboarding-entry';
import { StorefrontShell } from './storefront-shell';
import { articlesPromoEnabled } from '@/lib/storefront/storefront-site';
import { loadPublishedArticlesForDisplay } from '@/lib/server/news-list-load';
import { fetchPublicCategories, fetchPublicProducts } from '@/lib/server/public-api';
import type { Category, Product } from '@/lib/types';
import { NewsArticlesLoadError } from '@/components/news/news-articles-load-error';
import { StorefrontFrame, type StorefrontNavId } from '@/components/storefront/storefront-frame';
import { StorefrontProviders } from '@/components/storefront/storefront-providers';
import type { SiteConfig } from '@/lib/site-config';
import { resolveCommerceForSite } from '@/lib/commerce/resolve-storefront';
import { effectiveStorefrontCommerce } from '@/lib/commerce/storefront-commerce-effective';
import { storefrontCartEnabled } from '@/lib/store/storefront-cart-policy';
import { SiteAnalytics } from '@/components/analytics/site-analytics';
import { mergeAnalyticsSettings } from '@/lib/site-config-commerce';
import { storefrontLang } from '@/lib/i18n/storefront-ui';

type View = 'home' | 'shop' | 'about' | 'contact';

export async function StorefrontPage({ view }: { view: View }) {
  const config = await loadSiteConfigFromDisk();
  if (!config) {
    return <OnboardingEntry />;
  }
  const analytics = mergeAnalyticsSettings(config.analytics);
  const gaId = analytics.googleAnalyticsMeasurementId?.trim() || undefined;

  let homeArticles: { id: string; slug: string; title: string; summary?: string | null }[] = [];
  let articlesPromoError: { message: string; debugDetail: string | null } | null = null;
  if (view === 'home' && articlesPromoEnabled(config)) {
    const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
    if (!loaded.ok) {
      articlesPromoError = { message: loaded.message, debugDetail: loaded.debugDetail };
    } else {
      homeArticles = loaded.articles.map((a) => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        summary: a.excerpt ?? null,
      }));
    }
  }

  const cartEnabled = storefrontCartEnabled(effectiveStorefrontCommerce(resolveCommerceForSite(config)));

  let initialProducts: Product[] | undefined;
  let initialCategories: Category[] | undefined;
  if (view === 'shop' || view === 'about') {
    initialProducts = await fetchPublicProducts(config.companySlug);
    initialCategories = await fetchPublicCategories(config.companySlug);
  }

  return (
    <StorefrontProviders cartEnabled={cartEnabled} lang={storefrontLang(config)}>
      <SiteAnalytics gaId={gaId} vercelAnalytics={analytics.vercelAnalytics} />
      <Suspense
        fallback={
          <div className="flex flex-1 justify-center py-24">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--muted)]" aria-hidden />
          </div>
        }
      >
        <StorefrontShell
          config={config}
          view={view}
          homeArticles={homeArticles}
          hasArticles={homeArticles.length > 0}
          articlesPromoError={articlesPromoError}
          cartEnabled={cartEnabled}
          initialProducts={initialProducts}
          initialCategories={initialCategories}
        />
      </Suspense>
    </StorefrontProviders>
  );
}

export async function requireSiteConfig(): Promise<SiteConfig | null> {
  return loadSiteConfigFromDisk();
}

/** Shared storefront chrome (auth header/footer) for product, blog, checkout, etc. */
export async function StorefrontChildPage({
  children,
  activeNav = false,
  mainClassName,
}: {
  children: React.ReactNode;
  activeNav?: StorefrontNavId;
  mainClassName?: string;
}) {
  const config = await loadSiteConfigFromDisk();
  if (!config) notFound();
  const analytics = mergeAnalyticsSettings(config.analytics);
  const gaId = analytics.googleAnalyticsMeasurementId?.trim() || undefined;
  let hasArticles = false;
  if (articlesPromoEnabled(config)) {
    const loaded = await loadPublishedArticlesForDisplay(config.companyId, config.companySlug);
    hasArticles = loaded.ok && loaded.articles.length > 0;
  }

  const cartEnabled = storefrontCartEnabled(effectiveStorefrontCommerce(resolveCommerceForSite(config)));

  return (
    <StorefrontProviders cartEnabled={cartEnabled} lang={storefrontLang(config)}>
      <SiteAnalytics gaId={gaId} vercelAnalytics={analytics.vercelAnalytics} />
      <StorefrontFrame
        config={config}
        activeNav={activeNav}
        mainClassName={mainClassName}
        hasArticles={hasArticles}
        cartEnabled={cartEnabled}
      >
        {children}
      </StorefrontFrame>
    </StorefrontProviders>
  );
}