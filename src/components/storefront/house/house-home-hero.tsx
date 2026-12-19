'use client';

import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import type { SiteConfig } from '@/lib/site-config';
import { aboutPageEnabled } from '@/lib/storefront/storefront-site';
import { HouseHeroBackdrop } from '@/components/storefront/house/house-hero-backdrop';
import { resolveStorefrontPageHero } from '@/lib/seo/page-hero-content';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';

export function HouseHomeHero({
  config,
  fallbackImageUrl,
}: {
  config: SiteConfig;
  fallbackImageUrl?: string;
}) {
  const lang = storefrontLang(config);
  const hero = resolveStorefrontPageHero(config, 'home');
  const showStory = aboutPageEnabled(config);
  const primaryHref = hero.buttonHref || '/shop';
  const primaryLabel = hero.buttonLabel || sfString(lang, 'heroCtaShopCollection');
  const heroImage = hero.imageUrl?.trim() || fallbackImageUrl?.trim() || undefined;

  return (
    <section className="relative flex min-h-[24rem] flex-col justify-center overflow-hidden sm:min-h-[28rem] md:min-h-[32rem]">
      <HouseHeroBackdrop config={config} imageUrl={heroImage} />
      <div className="relative mx-auto w-full max-w-6xl px-4 py-16 text-[var(--surface)] md:py-24">
        <div className="max-w-2xl">
          <h1 className="text-4xl font-bold md:text-5xl lg:text-6xl">{hero.heading}</h1>
          {hero.subline ? (
            <p className="mt-6 max-w-xl text-lg opacity-95 md:text-xl">{hero.subline}</p>
          ) : null}
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href={primaryHref}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--surface)] px-6 py-3 text-sm font-semibold text-[var(--foreground)] shadow-md hover:bg-[var(--accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden />
              {primaryLabel}
            </Link>
            {showStory ? (
              <Link
                href="/about"
                className="inline-flex items-center rounded-lg border border-[var(--surface)]/60 bg-[var(--surface)]/10 px-6 py-3 text-sm font-semibold text-[var(--surface)] backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                {sfString(lang, 'heroCtaOurStory')}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}