const buckets = new Map<string, number[]>();

/** Limit registration availability probes (email enumeration resistance). */
export function assertOnboardingRegistrationCheckRateLimit(
  request: Request,
  maxPerHour = 30
): void {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || request.headers.get('x-real-ip') || 'unknown';
  const session = request.headers.get('x-onboarding-session')?.trim();
  const key = session ? `sess:${session}` : `ip:${ip}`;
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const prev = buckets.get(key) || [];
  const recent = prev.filter((t) => now - t < windowMs);
  if (recent.length >= maxPerHour) {
    const err = new Error('rate_limited');
    (err as Error & { code?: string }).code = 'rate_limited';
    throw err;
  }
  recent.push(now);
  buckets.set(key, recent);
}

export function resetOnboardingRegistrationRateLimitsForTests(): void {
  buckets.clear();
}