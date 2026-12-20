import { formatAddressLine, isAddressComplete } from './onboarding-address';
import { parseEmailInput, parseSaPhoneInput } from './onboarding-field-validation';
import type { OnboardingState } from './types';

/** Core business + contact fields required before offering "Clone a site" in onboarding. */
export function hasRequiredOnboardingDetails(state: OnboardingState): boolean {
  if (!state.companyName?.trim()) return false;

  const emailRaw = (state.contactEmail || state.email)?.trim();
  if (!emailRaw || !parseEmailInput(emailRaw).ok) return false;

  const phoneRaw = state.contactPhone?.trim();
  if (phoneRaw && !parseSaPhoneInput(phoneRaw).ok) return false;

  return isAddressComplete(state);
}

export type OnboardingCapturedDetails = {
  businessName: string;
  contactName?: string;
  email: string;
  phone?: string;
  address: string;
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
};

export function onboardingCapturedDetailsFromState(
  state: OnboardingState
): OnboardingCapturedDetails | null {
  if (!hasRequiredOnboardingDetails(state)) return null;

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

  return {
    businessName,
    contactName: contactName || undefined,
    email,
    phone,
    address,
  };
}

/** Owner brief sent with site-clone launch — scraped blueprint must not override these. */
export function buildSiteCloneOwnerNotes(
  captured: OnboardingCapturedDetails,
  adaptationNotes?: string
): string {
  const lines = [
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
  const extra = adaptationNotes?.trim();
  if (extra) {
    lines.push('', '## Adaptation notes', extra);
  }
  return lines.join('\n');
}