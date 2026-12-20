import { parseEmailInput, parseSaPhoneInput } from '@/lib/onboarding/onboarding-field-validation';
import { serverCheckRegistrationEmail } from './backend-server';
import { assertOnboardingRegistrationCheckRateLimit } from './onboarding-registration-rate-limit';

export const BACKEND_PHONE_REGISTRATION_LOOKUP_SUPPORTED = false;

export type RegistrationAvailabilityKind = 'email' | 'phone';

export type RegistrationAvailabilityResult = {
  available: boolean;
  lookupSupported: boolean;
};

export async function checkOnboardingRegistrationAvailability(
  request: Request,
  kind: RegistrationAvailabilityKind,
  rawValue: string
): Promise<RegistrationAvailabilityResult> {
  assertOnboardingRegistrationCheckRateLimit(request);

  if (kind === 'email') {
    const parsed = parseEmailInput(rawValue);
    if (!parsed.ok) {
      const err = new Error('invalid_format');
      (err as Error & { code?: string }).code = 'invalid_format';
      throw err;
    }
    const check = await serverCheckRegistrationEmail(parsed.value);
    return { available: !check.registered, lookupSupported: true };
  }

  const phone = parseSaPhoneInput(rawValue);
  if (!phone.ok) {
    const err = new Error('invalid_format');
    (err as Error & { code?: string }).code = 'invalid_format';
    throw err;
  }
  return { available: true, lookupSupported: BACKEND_PHONE_REGISTRATION_LOOKUP_SUPPORTED };
}