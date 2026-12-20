const buckets = new Map<string, number[]>();

export function rateLimitPlatformAdmin(
  request: Request,
  maxPerHour = 10,
  identity?: string
): void {
  const key =
    identity?.toLowerCase() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const prev = buckets.get(key) || [];
  const recent = prev.filter((t) => now - t < windowMs);
  if (recent.length >= maxPerHour) {
    throw new Error('Rate limit exceeded — try again later.');
  }
  recent.push(now);
  buckets.set(key, recent);
}