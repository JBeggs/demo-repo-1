import type { SitePageContent } from '@/lib/site-config';

const OWNER_NOTES_PLACEHOLDER = '(no additional notes)';

const STRUCTURED_OWNER_NOTES_MARKER =
  '## Owner business details (use these instead of scraped site contact info)';

function nonEmptyTrimmed(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function pageHeroHasContent(
  hero: { title?: string; heading?: string; intro?: string } | undefined
): boolean {
  if (!hero || typeof hero !== 'object') return false;
  return Boolean(
    nonEmptyTrimmed(hero.title) || nonEmptyTrimmed(hero.heading) || nonEmptyTrimmed(hero.intro)
  );
}

function pageContentHasCopy(pageContent: unknown): boolean {
  if (!pageContent || typeof pageContent !== 'object') return false;
  const pages = pageContent as SitePageContent;
  return (
    pageHeroHasContent(pages.about) ||
    pageHeroHasContent(pages.contact) ||
    pageHeroHasContent(pages.shop) ||
    pageHeroHasContent(pages.home)
  );
}

function pageHeroesRecordHasContent(pageHeroes: unknown): boolean {
  if (!pageHeroes || typeof pageHeroes !== 'object') return false;
  for (const value of Object.values(pageHeroes as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const hero = value as {
      heading?: string;
      subline?: string;
      imageUrl?: string;
      buttonLabel?: string;
    };
    if (
      nonEmptyTrimmed(hero.heading) ||
      nonEmptyTrimmed(hero.subline) ||
      nonEmptyTrimmed(hero.imageUrl) ||
      nonEmptyTrimmed(hero.buttonLabel)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * True when baked site-config (or equivalent JSON) already carries tenant copy or catalog.
 * Does not guess: each field is checked explicitly.
 */
export function siteConfigHasExistingContent(siteConfig: unknown): boolean {
  if (!siteConfig || typeof siteConfig !== 'object') return false;
  const record = siteConfig as Record<string, unknown>;

  if (record.configured === true) return true;

  if (Array.isArray(record.productRefs) && record.productRefs.length > 0) return true;

  if (nonEmptyTrimmed(record.about)) return true;
  if (nonEmptyTrimmed(record.tagline)) return true;

  if (pageContentHasCopy(record.pageContent)) return true;
  if (pageHeroesRecordHasContent(record.pageHeroes)) return true;

  const name = nonEmptyTrimmed(record.name);
  const description = nonEmptyTrimmed(record.description);
  if (name && description) return true;

  return false;
}

/**
 * True when launch owner notes already supply business copy (onboarding brief or explicit business block).
 */
export function ownerNotesProvideSiteContent(ownerNotes: string): boolean {
  const trimmed = ownerNotes.trim();
  if (!trimmed || trimmed === OWNER_NOTES_PLACEHOLDER) return false;
  if (trimmed.includes(STRUCTURED_OWNER_NOTES_MARKER)) return true;
  if (/^Business name:\s*\S/im.test(trimmed)) return true;
  if (trimmed.includes('## Products / services')) return true;
  if (trimmed.includes('## Page copy / notes')) return true;
  return false;
}

export function siteHasExistingContent(input: {
  siteConfig: unknown;
  ownerNotes?: string;
}): boolean {
  return (
    siteConfigHasExistingContent(input.siteConfig) ||
    ownerNotesProvideSiteContent(input.ownerNotes ?? '')
  );
}

/** When false, the clone prompt must omit scraped copy and only describe visual/structure hints. */
export function resolveIncludeSourceContentInClonePrompt(input: {
  siteConfig: unknown;
  ownerNotes?: string;
}): boolean {
  return !siteHasExistingContent(input);
}