/** Surface Node fetch `cause` (ECONNREFUSED, ENOTFOUND, timeout) in operator-facing messages. */
export function fetchFailureMessage(err: unknown, context: string): string {
  const base = err instanceof Error ? err.message.trim() || context : context;
  const cause = err instanceof Error ? err.cause : undefined;
  if (cause && typeof cause === 'object') {
    const code =
      'code' in cause && typeof (cause as { code?: unknown }).code === 'string'
        ? (cause as { code: string }).code
        : undefined;
    const msg =
      'message' in cause && typeof (cause as { message?: unknown }).message === 'string'
        ? (cause as { message: string }).message
        : undefined;
    const parts = [base];
    if (code) parts.push(`cause: ${code}`);
    if (msg && msg !== base) parts.push(msg);
    return parts.join(' — ');
  }
  if (cause instanceof Error && cause.message && cause.message !== base) {
    return `${base} — ${cause.message}`;
  }
  return base;
}
