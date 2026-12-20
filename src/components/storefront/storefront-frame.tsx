'use client';

import { Suspense, type ReactNode } from 'react';
import type { SiteConfig } from '@/lib/site-config';
import { HouseHeader } from '@/components/storefront/house/house-header';
import { STOREFRONT_MAIN_PADDED_CLASS } from '@/lib/storefront/storefront-layout';
import { HouseNewsHeader } from '@/components/storefront/house/house-news-header';
import { HouseFooter } from '@/components/storefront/house/house-footer';
import { HouseCookieBanner } from '@/components/storefront/house/house-cookie-banner';
import { StorefrontDocumentLang } from '@/components/storefront/storefront-document-lang';
import { StorefrontOwnerAdminBar } from '@/components/storefront/storefront-owner-admin-bar';
import {
  cookieNoticeEnabled,
  policyPageEnabled,
} from '@/lib/storefront/storefront-site';
import { cn } from '@/lib/utils';

export type StorefrontNavId =
  | 'home'
  | 'shop'
  | 'about'
  | 'contact'
  | 'blog'
  | 'articles'
  | 'search'
  | false;

interface StorefrontFrameProps {
  config: SiteConfig;
  activeNav?: StorefrontNavId;
  children: ReactNode;
  mainClassName?: string;
  /** When true, commerce header shows Articles nav link. */
  hasArticles?: boolean;
  cartEnabled?: boolean;
}

export function StorefrontFrame({
  config,
  activeNav = false,
  children,
  mainClassName = STOREFRONT_MAIN_PADDED_CLASS,
  hasArticles = false,
  cartEnabled = false,
}: StorefrontFrameProps) {
  const isNews = config.siteMode === 'news';

  return (
    <div className="flex min-h-screen w-full min-w-0 max-w-[100vw] flex-col overflow-x-hidden bg-[var(--background)] pb-[var(--storefront-cookie-pad,0px)]">
      <StorefrontDocumentLang lang={config.preferredLanguage} />
      <Suspense fallback={null}>
        <StorefrontOwnerAdminBar config={config} />
      </Suspense>
      {cookieNoticeEnabled(config) ? (
        <div className="cookie-wrap-inline">
          <HouseCookieBanner
            lang={config.preferredLanguage}
            showPrivacyLink={policyPageEnabled(config, 'privacy')}
            placement="inline"
          />
        </div>
      ) : null}
      {isNews ? (
        <HouseNewsHeader config={config} activeNav={activeNav} />
      ) : (
        <HouseHeader
          config={config}
          activeNav={activeNav}
          hasArticles={hasArticles}
          cartEnabled={cartEnabled}
        />
      )}
      <main
        className={cn(
          'box-border w-full min-w-0 max-w-full overflow-x-hidden',
          mainClassName
        )}
      >
        {children}
      </main>
      <HouseFooter config={config} />
      {cookieNoticeEnabled(config) ? (
        <div className="cookie-wrap-fixed">
          <HouseCookieBanner
            lang={config.preferredLanguage}
            showPrivacyLink={policyPageEnabled(config, 'privacy')}
            placement="fixed"
          />
        </div>
      ) : null}
    </div>
  );
}