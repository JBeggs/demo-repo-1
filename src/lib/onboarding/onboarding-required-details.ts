import { FEATURE_CONSENT_CATALOG, featuresOfferedInOnboarding } from '@/lib/commerce/feature-consent';
import { planDisplayTitle } from '@/lib/onboarding/onboarding-plan-selection';
import { CONTEXT_FIELD_ORDER } from '@/lib/onboarding/onboarding-context';
import { PAGE_CONTENT_ORDER } from '@/lib/onboarding/onboarding-page-content';
import { isNewsSite } from '@/lib/onboarding/onboarding-news';
import { selectedOptionalExtraIds } from '@/lib/onboarding/optional-extras';
import { formatAddressLine, isAddressComplete } from './onboarding-address';
import { parseEmailInput, parseSaPhoneInput } from './onboarding-field-validation';
import type { OnboardingPhase, OnboardingState, PageContentKey } from './types';
import type { SitePageContent } from '@/lib/site-config';

/** Phases after all onboarding questions (optional steps may have been skipped). */
export const ONBOARDING_POST_QUESTIONS_REVIEW_PHASES: readonly OnboardingPhase[] = [
  'answer_review',
  'open_chat',
  'review',
  'complete',
] as const;

const POST_QUESTIONS_SET = new Set<OnboardingPhase>(ONBOARDING_POST_QUESTIONS_REVIEW_PHASES);

/** Core business + contact fields required before offering "Clone a site" in onboarding. */
export function hasRequiredOnboardingDetails(state: OnboardingState): boolean {
  if (!state.companyName?.trim()) return false;

  const emailRaw = (state.contactEmail || state.email)?.trim();
  if (!emailRaw || !parseEmailInput(emailRaw).ok) return false;

  const phoneRaw = state.contactPhone?.trim();
  if (phoneRaw && !parseSaPhoneInput(phoneRaw).ok) return false;

  return isAddressComplete(state);
}

export function hasCompletedOnboardingQuestions(state: OnboardingState): boolean {
  return POST_QUESTIONS_SET.has(state.phase);
}

/** Gate "Clone a site" in onboarding — after all questions, with core contact details present. */
export function canOfferOnboardingSiteClone(state: OnboardingState): boolean {
  return hasRequiredOnboardingDetails(state) && hasCompletedOnboardingQuestions(state);
}

export type OnboardingCapturedProduct = {
  name: string;
  price: string;
  description: string;
  categoryName?: string;
};

export type OnboardingCapturedDetails = {
  businessName: string;
  contactName?: string;
  email: string;
  phone?: string;
  address: string;
  language?: string;
  planLabel?: string;
  whatYouSell?: string;
  siteMode?: string;
  brandPrimary?: string;
  brandSecondary?: string;
  layoutId?: string;
  productCount: number;
  products: OnboardingCapturedProduct[];
  /** Concise lines for the clone UI summary card */
  summaryLines: string[];
};

/** Wizard context passed into onboarding site-clone (keeps in-memory password when wizard stays mounted). */
export type OnboardingCloneSiteCredentials = {
  captured: OnboardingCapturedDetails;
  accountEmail: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  companyName: string;
  contactEmail: string;
  /** In-memory wizard answers for clone brief (not persisted with progress). */
  wizardState: OnboardingState;
};

function languageLabel(state: OnboardingState): string | undefined {
  const custom = state.chatLanguageCustom?.trim();
  if (custom) return custom;
  const lang = state.chatLanguage?.trim();
  return lang || undefined;
}

function contextFieldValue(
  state: OnboardingState,
  field: (typeof CONTEXT_FIELD_ORDER)[number]
): string | undefined {
  const skipped = state.contextSkipped?.[field];
  const map: Record<(typeof CONTEXT_FIELD_ORDER)[number], string | undefined> = {
    target_customers: state.targetCustomers,
    tone: state.toneOfVoice,
    usp: state.uniqueSellingPoints,
    service_area: state.serviceArea,
    hours: state.openingHours,
    social: undefined,
    cta: state.primaryCta,
  };
  if (field === 'social') {
    const links = state.social;
    if (!links) return skipped ? undefined : undefined;
    const parts = [
      links.website && `website: ${links.website}`,
      links.facebook && `facebook: ${links.facebook}`,
      links.instagram && `instagram: ${links.instagram}`,
      links.twitter && `twitter: ${links.twitter}`,
      links.linkedin && `linkedin: ${links.linkedin}`,
      links.tiktok && `tiktok: ${links.tiktok}`,
    ].filter(Boolean);
    return parts.length ? parts.join('; ') : undefined;
  }
  const value = map[field]?.trim();
  if (!value && skipped) return undefined;
  return value || undefined;
}

function formatPageHero(key: PageContentKey, hero: SitePageContent[PageContentKey]): string {
  const parts: string[] = [];
  if (hero?.title) parts.push(`title: ${hero.title}`);
  if (hero?.heading) parts.push(`heading: ${hero.heading}`);
  if (hero?.intro) parts.push(`intro: ${hero.intro}`);
  return parts.join('; ');
}

function brandImageLines(
  state: OnboardingState,
  kind: 'logo' | 'banner'
): string[] {
  const lines: string[] = [];
  const dataUrl = kind === 'logo' ? state.logoDataUrl : state.bannerDataUrl;
  const generated =
    kind === 'logo' ? state.generatedLogoCandidates : state.generatedBannerCandidates;
  const storedLocally =
    kind === 'logo'
      ? state.logoStoredLocally || state.generatedLogoCandidatesStoredLocally
      : state.bannerStoredLocally || state.generatedBannerCandidatesStoredLocally;

  if (dataUrl?.trim()) {
    const preview =
      dataUrl.length > 120 ? `${dataUrl.slice(0, 80)}… (${dataUrl.length} chars)` : dataUrl;
    lines.push(`${kind}: uploaded (${preview})`);
  } else if (generated?.length) {
    lines.push(`${kind}: generated options — ${generated.slice(0, 3).join(', ')}`);
  } else if (storedLocally) {
    lines.push(`${kind}: chosen during onboarding (stored in browser localStorage; use brand notes if not in repo)`);
  } else {
    lines.push(`${kind}: skipped or not provided`);
  }
  if (kind === 'logo' && state.logoGenerationNotes?.trim()) {
    lines.push(`logo generation notes: ${state.logoGenerationNotes.trim()}`);
  }
  if (kind === 'banner' && state.bannerGenerationNotes?.trim()) {
    lines.push(`banner generation notes: ${state.bannerGenerationNotes.trim()}`);
  }
  return lines;
}

function featureConsentLines(state: OnboardingState): string[] {
  const offered = new Set(featuresOfferedInOnboarding(state));
  const selected = new Set(selectedOptionalExtraIds(state));
  const lines: string[] = [];
  const enabled: string[] = [];
  const explicitlyOff: string[] = [];

  for (const meta of FEATURE_CONSENT_CATALOG) {
    if (!offered.has(meta.id)) continue;
    const consent = state.featureConsent?.[meta.id];
    if (consent === true || selected.has(meta.id)) {
      enabled.push(meta.label);
    } else if (consent === false) {
      explicitlyOff.push(meta.label);
    } else if (state.optionalExtrasCompleted) {
      explicitlyOff.push(meta.label);
    }
  }

  if (enabled.length) {
    lines.push(`Enabled optional features (keep on): ${enabled.join('; ')}`);
  }
  if (explicitlyOff.length) {
    lines.push(
      `Disabled or skipped features (must stay off): ${explicitlyOff.join('; ')}`
    );
  }
  if (state.productsSkipped) {
    lines.push('Products step was skipped — do not invent a catalog unless Owner Notes say otherwise.');
  }
  return lines;
}

function buildSummaryLines(payload: {
  businessName: string;
  whatYouSell?: string;
  brandPrimary?: string;
  brandSecondary?: string;
  layoutId?: string;
  productCount: number;
  planLabel?: string;
}): string[] {
  const lines = [`Business: ${payload.businessName}`];
  if (payload.whatYouSell) lines.push(`Type: ${payload.whatYouSell}`);
  if (payload.planLabel) lines.push(`Plan: ${payload.planLabel}`);
  const colours = [payload.brandPrimary, payload.brandSecondary].filter(Boolean);
  if (colours.length) lines.push(`Brand colours: ${colours.join(', ')}`);
  if (payload.layoutId) lines.push(`Homepage layout: ${payload.layoutId}`);
  lines.push(`Products/services captured: ${payload.productCount}`);
  return lines;
}

export function onboardingCapturedDetailsFromState(
  state: OnboardingState
): OnboardingCapturedDetails | null {
  if (!canOfferOnboardingSiteClone(state)) return null;

  const emailParsed = parseEmailInput((state.contactEmail || state.email)!);
  if (!emailParsed.ok) return null;
  const email = emailParsed.value;
  const phoneRaw = state.contactPhone?.trim();
  let phone: string | undefined;
  if (phoneRaw) {
    const phoneParsed = parseSaPhoneInput(phoneRaw);
    if (!phoneParsed.ok) return null;
    phone = phoneParsed.value;
  }
  const businessName = state.companyName!.trim();

  const contactName = [state.firstName, state.lastName]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(' ');

  let address = state.addressLine?.trim() ?? '';
  if (!address && state.addressParts) {
    address = formatAddressLine(state.addressParts);
  }

  const products: OnboardingCapturedProduct[] = (state.products || [])
    .filter((p) => p.confirmed && p.name?.trim())
    .map((p) => ({
      name: p.name.trim(),
      price: p.price?.trim() || '(not set)',
      description: p.description?.trim() || '',
      categoryName: p.categoryName?.trim(),
    }));

  const planLabel = state.billingPlanId
    ? planDisplayTitle(state.chatLanguage, state.billingPlanId)
    : undefined;

  const brandPrimary = state.brandColor?.trim();
  const brandSecondary = state.secondaryColor?.trim();
  const layoutId = state.layout;

  return {
    businessName,
    contactName: contactName || undefined,
    email,
    phone,
    address,
    language: languageLabel(state),
    planLabel,
    whatYouSell: state.whatYouSell?.trim() || undefined,
    siteMode: state.siteMode,
    brandPrimary,
    brandSecondary,
    layoutId,
    productCount: products.length,
    products,
    summaryLines: buildSummaryLines({
      businessName,
      whatYouSell: state.whatYouSell?.trim(),
      brandPrimary,
      brandSecondary,
      layoutId,
      productCount: products.length,
      planLabel,
    }),
  };
}

/** Owner brief sent with site-clone launch — scraped blueprint must not override these. */
export function buildSiteCloneOwnerNotes(
  captured: OnboardingCapturedDetails,
  state: OnboardingState,
  adaptationNotes?: string
): string {
  const lines: string[] = [
    '## Owner business details (use these instead of scraped site contact info)',
    `Business name: ${captured.businessName}`,
  ];
  if (captured.contactName) {
    lines.push(`Contact name: ${captured.contactName}`);
  }
  lines.push(`Email: ${captured.email}`);
  if (captured.phone) {
    lines.push(`Phone: ${captured.phone}`);
  }
  lines.push(`Address: ${captured.address}`);
  if (captured.language) {
    lines.push(`Site language: ${captured.language}`);
  }
  if (captured.planLabel) {
    lines.push(`Chosen plan: ${captured.planLabel}`);
  }

  lines.push('', '## Business type & story');
  if (captured.whatYouSell) {
    lines.push(`What they sell / business type: ${captured.whatYouSell}`);
  }
  if (captured.siteMode) {
    lines.push(`Site mode: ${captured.siteMode}`);
  }
  if (state.tagline?.trim()) lines.push(`Tagline: ${state.tagline.trim()}`);
  if (state.description?.trim()) lines.push(`Description: ${state.description.trim()}`);

  for (const field of CONTEXT_FIELD_ORDER) {
    const value = contextFieldValue(state, field);
    if (value) {
      const label = field.replace(/_/g, ' ');
      lines.push(`${label}: ${value}`);
    }
  }

  if (isNewsSite(state)) {
    if (state.newsCoverageSkipped) {
      lines.push('News coverage areas: skipped');
    } else if (state.newsCoverageAreas?.trim()) {
      lines.push(`News coverage areas: ${state.newsCoverageAreas.trim()}`);
    }
    if (state.newsSectionsSkipped) {
      lines.push('News sections: skipped');
    } else if (state.newsSectionsRaw?.trim()) {
      lines.push(`News sections: ${state.newsSectionsRaw.trim()}`);
    }
    if (state.newsEditorsSkipped) {
      lines.push('News editors: skipped');
    } else if (state.newsEditorsRaw?.trim()) {
      lines.push(`News editors: ${state.newsEditorsRaw.trim()}`);
    }
    if (state.newsBreakingHeadline?.trim()) {
      lines.push(`Breaking headline sample: ${state.newsBreakingHeadline.trim()}`);
    }
  }

  lines.push('', '## Brand & layout');
  if (captured.brandPrimary) lines.push(`Primary brand colour: ${captured.brandPrimary}`);
  if (captured.brandSecondary) lines.push(`Secondary/accent colour: ${captured.brandSecondary}`);
  if (state.selectedPaletteId) lines.push(`Palette id: ${state.selectedPaletteId}`);
  if (captured.layoutId) lines.push(`Homepage layout: ${captured.layoutId}`);
  if (state.headerVariant) lines.push(`Header variant: ${state.headerVariant}`);
  if (state.footerVariant) lines.push(`Footer variant: ${state.footerVariant}`);
  brandImageLines(state, 'logo').forEach((l) => lines.push(l));
  brandImageLines(state, 'banner').forEach((l) => lines.push(l));

  const pages = state.pageContent || {};
  const pageNotes = state.pageContentWriteNotes || {};
  const skippedPages = state.pageContentSkipped || {};
  const pageLines: string[] = [];
  for (const key of PAGE_CONTENT_ORDER) {
    const hero = pages[key];
    const notes = pageNotes[key]?.trim();
    const skipped = skippedPages[key];
    if (skipped) {
      pageLines.push(`${key} page: skipped`);
      continue;
    }
    const formatted = hero ? formatPageHero(key, hero) : '';
    if (formatted || notes) {
      pageLines.push(`${key} page: ${[formatted, notes && `owner notes: ${notes}`].filter(Boolean).join(' | ')}`);
    }
  }
  if (pageLines.length) {
    lines.push('', '## Page copy / notes', ...pageLines);
  }

  if (captured.products.length) {
    lines.push('', '## Products / services');
    for (const p of captured.products) {
      const cat = p.categoryName ? ` [${p.categoryName}]` : '';
      lines.push(`- ${p.name}${cat} — ${p.price}: ${p.description || '(no description)'}`);
    }
  } else if (state.productsSkipped) {
    lines.push('', '## Products / services', '(none — user skipped adding products)');
  }

  const extras = featureConsentLines(state);
  if (state.paymentProviderChoice) {
    extras.unshift(`Payment providers preference: ${state.paymentProviderChoice}`);
  }
  if (state.requestedCustomDomain?.trim()) {
    extras.unshift(`Requested custom domain: ${state.requestedCustomDomain.trim()}`);
  } else if (state.featureConsent?.custom_domain === false) {
    extras.push('Custom domain: declined or skipped');
  }
  if (state.calcomBookingUrl?.trim()) {
    extras.push(`Cal.com booking URL: ${state.calcomBookingUrl.trim()}`);
  }
  if (extras.length) {
    lines.push('', '## Optional features & extras', ...extras);
  }

  const extra = adaptationNotes?.trim();
  if (extra) {
    lines.push('', '## Adaptation notes', extra);
  }
  return lines.join('\n');
}