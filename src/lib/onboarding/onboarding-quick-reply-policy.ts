import type { OnboardingPhase, OnboardingState } from './types';
import { emptyOnboardingState } from './types';
import { onboardingOptionsForPhase } from './onboarding-options';
import { EXAMPLE_OWNER_EMAIL } from './onboarding-quick-reply-intent';

const PLACEHOLDER_EMAIL_RE = /\b[\w.+-]+@[\w.-]+\.\w+\b/i;
const PHONE_LIKE_RE = /\+?\d[\d\s()-]{7,}/;
const FAKE_DOMAIN_RE = /myshop\.(co|com)|example\.(com|co\.za)|@test\./i;
const FAKE_SOCIAL_URL_RE = /facebook\.com\/\w+|instagram\.com\/\w+/i;
const STREET_LIKE_RE = /\b\d+\s+\w+(\s+\w+)?\s+(rd|road|st|street|ave|avenue)\b/i;
const EXAMPLE_PHONE_RE = /555\s*0?\d{3}/;

export function ownerEmailContactLabel(ownerEmail: string): string {
  return `Use owner email (${ownerEmail})`;
}

export function isOwnerEmailContactLabel(label: string, ownerEmail: string | undefined): boolean {
  if (!ownerEmail) return false;
  return label.trim() === ownerEmailContactLabel(ownerEmail);
}

/** Returns a reason string when an option looks like invented personal/business data. */
export function looksLikePlaceholderQuickReply(
  option: string,
  context: { ownerEmail?: string; phase?: OnboardingPhase } = {}
): string | null {
  const t = option.trim();
  if (!t) return 'empty option';

  if (context.ownerEmail && isOwnerEmailContactLabel(t, context.ownerEmail)) {
    return null;
  }

  if (t.toLowerCase() === EXAMPLE_OWNER_EMAIL.toLowerCase()) {
    return 'example owner email';
  }
  if (FAKE_DOMAIN_RE.test(t)) return 'placeholder domain';

  if (PLACEHOLDER_EMAIL_RE.test(t)) return 'email in quick reply';
  if (PHONE_LIKE_RE.test(t)) return 'phone in quick reply';
  if (STREET_LIKE_RE.test(t)) return 'example street address';
  if (FAKE_SOCIAL_URL_RE.test(t)) return 'invented social url';

  if (/\bhttps?:\/\//i.test(t)) return 'url in quick reply';

  return null;
}

const PHASES_WITH_OPTIONS: OnboardingPhase[] = [
  'language',
  'account_email',
  'social_confirm',
  'account_password',
  'company_name',
  'what_you_sell',
  'address',
  'contact',
  'social',
  'brand_colors',
  'logo',
  'layout',
  'products',
  'review',
];

/** Representative states for auditing options across the funnel. */
export function auditStatesForQuickReplies(): OnboardingState[] {
  const base = emptyOnboardingState();
  const withLang = { ...base, chatLanguage: 'en' as const, phase: 'account_email' as const };
  const withOwner = {
    ...withLang,
    email: 'jody.real@gmail.com',
    password: 'x',
    phase: 'contact' as const,
    companyName: 'Real Co',
    whatYouSell: 'Services',
    addressLine: '1 Real St, City, 1234',
  };
  const addressCollect = {
    ...withOwner,
    phase: 'address' as const,
    addressLine: undefined,
    addressParts: { street: '1 Real St' },
    addressCollectField: 'suburb' as const,
  };
  const contactPhone = {
    ...withOwner,
    contactEmail: 'jody.real@gmail.com',
    contactCollectField: 'phone' as const,
  };
  return [base, withLang, withOwner, addressCollect, contactPhone];
}

export function findPlaceholderQuickReplies(
  state: OnboardingState
): { phase: OnboardingPhase; option: string; reason: string }[] {
  const hits: { phase: OnboardingPhase; option: string; reason: string }[] = [];
  for (const phase of PHASES_WITH_OPTIONS) {
    const probe = { ...state, phase };
    const { options } = onboardingOptionsForPhase(phase, probe);
    for (const option of options) {
      const reason = looksLikePlaceholderQuickReply(option, {
        ownerEmail: state.email,
        phase,
      });
      if (reason) hits.push({ phase, option, reason });
    }
  }
  return hits;
}