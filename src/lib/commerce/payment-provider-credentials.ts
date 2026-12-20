import { mockApiEnabled } from '@/lib/server/mock-backend';
import {
  signupUrlForProvider,
  type CardPaymentProvider,
} from './payment-provider-signup';

export type { CardPaymentProvider };
export { signupUrlForProvider, YOCO_SIGNUP_URL, PAYFAST_SIGNUP_URL } from './payment-provider-signup';

export type CredentialCheckOptions = {
  /** MOCK_API storefront QA can simulate card redirect without real merchant keys. */
  allowMockCheckout?: boolean;
};

export function payfastMerchantKeysConfigured(
  opts: CredentialCheckOptions = {}
): boolean {
  const id = process.env.PAYFAST_MERCHANT_ID?.trim();
  const key = process.env.PAYFAST_MERCHANT_KEY?.trim();
  if (id && key) return true;
  return Boolean(opts.allowMockCheckout && mockApiEnabled());
}

export function yocoMerchantKeysConfigured(opts: CredentialCheckOptions = {}): boolean {
  const secret =
    process.env.YOCO_SECRET_KEY?.trim() ||
    process.env.YOCO_API_KEY?.trim() ||
    process.env.YOCO_PUBLIC_KEY?.trim();
  if (secret) return true;
  return Boolean(opts.allowMockCheckout && mockApiEnabled());
}

export function cardProviderKeysConfigured(
  provider: CardPaymentProvider,
  opts: CredentialCheckOptions = {}
): boolean {
  return provider === 'yoco'
    ? yocoMerchantKeysConfigured(opts)
    : payfastMerchantKeysConfigured(opts);
}

/** Providers enabled in commerce settings but missing merchant keys on this deployment. */
export function providersNeedingMerchantSetup(
  paymentProviders: readonly string[],
  onlineCheckoutEnabled: boolean,
  opts: CredentialCheckOptions = {}
): CardPaymentProvider[] {
  if (!onlineCheckoutEnabled) return [];
  const pending: CardPaymentProvider[] = [];
  if (
    paymentProviders.includes('yoco') &&
    !yocoMerchantKeysConfigured(opts)
  ) {
    pending.push('yoco');
  }
  if (
    paymentProviders.includes('payfast') &&
    !payfastMerchantKeysConfigured(opts)
  ) {
    pending.push('payfast');
  }
  return pending;
}
