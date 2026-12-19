import type { SiteConfig } from '@/lib/site-config';
import {
  defaultDescriptionForPage,
  defaultTitleForPage,
  type OwnerSeoPageId,
} from '@/lib/seo/page-seo';
import {
  homeHeroDefaultHeading,
  homeHeroDefaultSubline,
} from '@/lib/storefront/storefront-copy';

export type StorefrontPageHeroId = Exclude<OwnerSeoPageId, 'defaults'>;

export type ResolvedPageHero = {
  heading: string;
  subline?: string;
  imageUrl?: string;
  buttonLabel?: string;
  buttonHref?: string;
};

export type PageHeroOverlayFields = {
  heading?: string;
  subline?: string;
  imageUrl?: string;
  buttonLabel?: string;
  buttonHref?: string;
};

function legacyPageContentKey(
  pageId: StorefrontPageHeroId
): keyof NonNullable<SiteConfig['pageContent']> | null {
  if (pageId === 'home' || pageId === 'shop' || pageId === 'about' || pageId === 'contact') {
    return pageId;
  }
  return null;
}

export function defaultStorefrontPageHero(
  config: SiteConfig,
  pageId: StorefrontPageHeroId
): ResolvedPageHero {
  const title = defaultTitleForPage(config, pageId);
  let heading =
    pageId === 'home'
      ? homeHeroDefaultHeading(config)
      : title.replace(/\s*\|\s*[^|]+$/, '').trim() || title;
  let subline =
    pageId === 'home'
      ? homeHeroDefaultSubline(config)
      : defaultDescriptionForPage(config, pageId);
  if (pageId === 'home') {
    const ownerHeading = config.pageHeroes?.home?.heading?.trim();
    if (ownerHeading) {
      heading = ownerHeading;
    } else if (config.tagline?.trim()) {
      heading = config.tagline.trim();
      const blurb = config.description?.trim();
      subline =
        blurb && blurb.length > 20
          ? blurb.length > 180
            ? `${blurb.slice(0, 177)}…`
            : blurb
          : homeHeroDefaultSubline({ ...config, tagline: undefined });
    }
  }
  return { heading, subline };
}

export function resolveStorefrontPageHero(
  config: SiteConfig,
  pageId: StorefrontPageHeroId
): ResolvedPageHero {
  const defaults = defaultStorefrontPageHero(config, pageId);
  const overlay = config.pageHeroes?.[pageId];
  const legacyKey = legacyPageContentKey(pageId);
  const legacy = legacyKey ? config.pageContent?.[legacyKey] : undefined;

  const heading =
    overlay?.heading?.trim() ||
    legacy?.heading?.trim() ||
    legacy?.title?.trim() ||
    defaults.heading;
  const subline =
    overlay?.subline?.trim() || legacy?.intro?.trim() || defaults.subline;

  let imageUrl = overlay?.imageUrl?.trim();
  if (!imageUrl && pageId === 'home') {
    imageUrl = config.heroImageUrl?.trim() || undefined;
  }

  return {
    heading,
    subline: subline || undefined,
    imageUrl,
    buttonLabel: overlay?.buttonLabel?.trim() || undefined,
    buttonHref: overlay?.buttonHref?.trim() || undefined,
  };
}

export const PAGE_HERO_LABELS: Record<StorefrontPageHeroId, string> = {
  home: 'Home',
  shop: 'Shop',
  about: 'About',
  contact: 'Contact',
  faq: 'FAQ',
  shipping: 'Shipping',
  returns: 'Returns',
  privacy: 'Privacy',
  terms: 'Terms',
  blog: 'Blog / articles',
};