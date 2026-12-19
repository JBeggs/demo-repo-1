export const PLAN_CHECKOUT_CHECKOUT_ID_PLACEHOLDER = '{CHECKOUT_ID}';

export function planCheckoutReturnUrls(origin: string): {
  success_url: string;
  cancel_url: string;
} {
  const base = origin.replace(/\/$/, '');
  return {
    success_url: `${base}/owner?billing_return=1&checkout_id=${PLAN_CHECKOUT_CHECKOUT_ID_PLACEHOLDER}`,
    cancel_url: `${base}/owner#owner-plan-upgrade`,
  };
}

export function mockPlanCheckoutRedirectUrl(
  successUrlTemplate: string,
  checkoutId: string
): string {
  const withId = successUrlTemplate.includes(PLAN_CHECKOUT_CHECKOUT_ID_PLACEHOLDER)
    ? successUrlTemplate.replace(PLAN_CHECKOUT_CHECKOUT_ID_PLACEHOLDER, encodeURIComponent(checkoutId))
    : successUrlTemplate;
  if (withId.includes('checkout_id=')) return withId;
  const sep = withId.includes('?') ? '&' : '?';
  return `${withId}${sep}checkout_id=${encodeURIComponent(checkoutId)}`;
}