import type { SiteConfig } from '@/lib/site-config';
import { resolveStorefrontPageHero } from '@/lib/seo/page-hero-content';
import { sfString, storefrontLang } from '@/lib/i18n/storefront-ui';
import { localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';
import { ONLINE_ONLY_ADDRESS_LINE } from '@/lib/onboarding/onboarding-address';

export type AboutPageSection =
  | { id: 'story'; title: string; body: string }
  | { id: 'values'; title: string; body: string }
  | {
      id: 'visit';
      title: string;
      email?: string;
      phone?: string;
      addressLine?: string;
      hours?: string;
      social: { label: string; href: string }[];
    };

function norm(s: string | undefined): string {
  return (s || '').trim();
}

/** Hero intro must not duplicate the long about body (plan B4h). */
export function aboutHeroIntroDistinct(heading: string, intro: string | undefined, longAbout: string): string | undefined {
  const h = norm(heading);
  const i = norm(intro);
  const body = norm(longAbout);
  if (!i) return undefined;
  if (i === h || i === body) return undefined;
  return i;
}

export function buildAboutPageSections(
  config: SiteConfig,
  extraImageUrls: string[] = []
): {
  hero: ReturnType<typeof resolveStorefrontPageHero>;
  sections: AboutPageSection[];
  featureImageUrl?: string;
  galleryImageUrls: string[];
} {
  const lang = storefrontLang(config);
  const hero = resolveStorefrontPageHero(config, 'about');
  const longAbout = norm(
    config.about ? localizeOnboardingOption(config.about.trim(), lang) : config.about
  );
  const intro = aboutHeroIntroDistinct(hero.heading, hero.subline, longAbout);
  const heroDisplay = intro === hero.subline ? hero : { ...hero, subline: intro };

  const sections: AboutPageSection[] = [];

  if (longAbout && longAbout !== norm(intro) && longAbout !== norm(hero.heading)) {
    sections.push({ id: 'story', title: sfString(lang, 'aboutSectionOurStory'), body: longAbout });
  }

  const trust = norm(config.storefront?.trustNotes);
  if (trust && trust !== longAbout && trust !== norm(intro)) {
    sections.push({
      id: 'values',
      title: sfString(lang, 'aboutSectionWhatWeStandFor'),
      body: trust,
    });
  }

  const email = norm(config.contact?.email);
  const phone = norm(config.contact?.phone);
  const rawAddressLine = norm(config.contact?.addressLine);
  const addressLine =
    rawAddressLine === ONLINE_ONLY_ADDRESS_LINE
      ? localizeOnboardingOption(ONLINE_ONLY_ADDRESS_LINE, lang)
      : rawAddressLine;
  const hours = norm(config.storefront?.contactHours);
  const social: { label: string; href: string }[] = [];
  const socialMap: Record<string, string | undefined> = {
    [sfString(lang, 'socialInstagram')]: config.social?.instagram,
    [sfString(lang, 'socialFacebook')]: config.social?.facebook,
    [sfString(lang, 'socialWebsite')]: config.social?.website,
    [sfString(lang, 'socialLinkedIn')]: config.social?.linkedin,
  };
  for (const [label, href] of Object.entries(socialMap)) {
    const url = norm(href);
    if (url) social.push({ label, href: url });
  }

  if (email || phone || addressLine || hours || social.length > 0) {
    sections.push({
      id: 'visit',
      title: sfString(lang, 'aboutSectionVisitContact'),
      email: email || undefined,
      phone: phone || undefined,
      addressLine: addressLine || undefined,
      hours: hours || undefined,
      social,
    });
  }

  const galleryImageUrls: string[] = [];
  const pushImage = (url: string | undefined) => {
    const u = norm(url);
    if (!u || galleryImageUrls.includes(u)) return;
    galleryImageUrls.push(u);
  };
  pushImage(config.pageHeroes?.about?.imageUrl);
  pushImage(config.heroImageUrl);
  pushImage(config.logoUrl);
  for (const url of extraImageUrls) pushImage(url);

  const featureImageUrl = galleryImageUrls[0];

  return { hero: heroDisplay, sections, featureImageUrl, galleryImageUrls };
}