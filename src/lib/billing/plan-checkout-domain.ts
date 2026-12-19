/** Host label for POST /api/v1/billing/plan-checkout/ domain payload. */
export function hostLabelForPlanCheckout(hostOrLabel: string, tld: string): string {
  const trimmed = hostOrLabel.trim().toLowerCase();
  const suffix = `.${tld}`;
  if (trimmed.endsWith(suffix)) {
    const prefix = trimmed.slice(0, -suffix.length);
    const parts = prefix.split('.').filter(Boolean);
    return parts[parts.length - 1] ?? prefix;
  }
  return trimmed;
}