export type BillingReturnMode = 'success' | 'cancel' | null;

/** Query params after Yoco / mock plan checkout redirect. */
export function billingReturnMode(searchParams: URLSearchParams): BillingReturnMode {
  if (searchParams.get('billing_return') === '0') return 'cancel';
  if (
    searchParams.get('billing_return') === '1' ||
    searchParams.get('plan') === 'success' ||
    searchParams.get('mock_checkout') === '1'
  ) {
    return 'success';
  }
  return null;
}