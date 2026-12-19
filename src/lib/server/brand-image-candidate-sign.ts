import { createHmac, timingSafeEqual } from 'crypto';

const DEV_FALLBACK = 'dev-brand-image-candidate-signing';

function signingSecret(): string {
  return (
    process.env.ONBOARDING_BRAND_IMAGE_SIGNING_SECRET?.trim() ||
    process.env.CURSOR_API_KEY?.trim()?.slice(0, 48) ||
    DEV_FALLBACK
  );
}

export function signBrandImageCandidate(
  setId: string,
  index: number,
  variant: 'thumb' | 'full'
): string {
  const payload = `${setId}:${index}:${variant}`;
  return createHmac('sha256', signingSecret()).update(payload).digest('hex').slice(0, 24);
}

export function verifyBrandImageCandidateSig(
  setId: string,
  index: number,
  variant: 'thumb' | 'full',
  sig: string
): boolean {
  if (!sig?.trim()) return false;
  const expected = signBrandImageCandidate(setId, index, variant);
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(sig.slice(0, 24)));
  } catch {
    return false;
  }
}

export function brandImageCandidateApiUrl(
  setId: string,
  index: number,
  variant: 'thumb' | 'full'
): string {
  const sig = signBrandImageCandidate(setId, index, variant);
  const params = new URLSearchParams({
    set: setId,
    i: String(index),
    v: variant,
    sig,
  });
  return `/api/onboarding/brand-image/candidate?${params.toString()}`;
}