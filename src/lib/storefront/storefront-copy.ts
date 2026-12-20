import type { SiteConfig } from '@/lib/site-config';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';

export function defaultAnnouncementText(config: Pick<SiteConfig, 'preferredLanguage'>): string {
  return sfString(storefrontLang(config as SiteConfig), 'defaultAnnouncementText');
}

export function homeHeroDefaultHeading(
  config: Pick<SiteConfig, 'name' | 'preferredLanguage'>
): string {
  const lang = storefrontLang(config as SiteConfig);
  const name = config.name.trim();
  return name
    ? sfString(lang, 'homeHeroDefaultHeading', { name })
    : sfString(lang, 'homeHeroDefaultHeadingNoName');
}

export function homeHeroDefaultSubline(
  config: Pick<SiteConfig, 'name' | 'tagline' | 'description' | 'preferredLanguage'>
): string {
  if (config.tagline?.trim()) return config.tagline.trim();
  const blurb = config.description?.trim();
  if (blurb && blurb.length > 20) {
    return blurb.length > 180 ? `${blurb.slice(0, 177)}…` : blurb;
  }
  return sfString(storefrontLang(config as SiteConfig), 'homeHeroDefaultSubline');
}

export function shopHeroDefaultSubline(config: Pick<SiteConfig, 'name' | 'preferredLanguage'>): string {
  return sfString(storefrontLang(config as SiteConfig), 'shopHeroDefaultSubline', {
    name: config.name,
  });
}

export function contactHeroDefaultSubline(
  config: Pick<SiteConfig, 'name' | 'preferredLanguage'>
): string {
  return sfString(storefrontLang(config as SiteConfig), 'contactHeroDefaultSubline', {
    name: config.name,
  });
}

export function defaultDescriptionForStorefrontPage(
  config: SiteConfig,
  pageId: 'home' | 'shop' | 'about' | 'contact' | 'faq' | 'shipping' | 'returns' | 'privacy' | 'terms' | 'blog'
): string {
  const lang = storefrontLang(config);
  switch (pageId) {
    case 'home':
      return homeHeroDefaultSubline(config);
    case 'shop':
      return shopHeroDefaultSubline(config);
    case 'contact':
      return contactHeroDefaultSubline(config);
    case 'about':
      return (
        config.pageContent?.about?.intro?.trim() ||
        config.about?.slice(0, 160)?.trim() ||
        sfString(lang, 'learnMoreAbout', { name: config.name })
      );
    default:
      return `${config.name}`;
  }
}