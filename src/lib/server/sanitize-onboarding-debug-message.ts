const REDACT_PATTERNS: RegExp[] = [
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}\b/gi,
  /\b(sk|pk)[_-][A-Za-z0-9]{12,}\b/gi,
  /\b(api[_-]?key|secret|token|password)\s*[:=]\s*\S+/gi,
  /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
];

/** Strip likely secrets before any debug text reaches the client. */
export function sanitizeOnboardingDebugMessage(
  raw: string | undefined,
  maxLen = 240
): string {
  if (!raw?.trim()) return '';
  let message = raw.trim().slice(0, maxLen);
  for (const pattern of REDACT_PATTERNS) {
    message = message.replace(pattern, '[redacted]');
  }
  return message;
}