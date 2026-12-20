import type { CommerceSettings } from '@/lib/site-config-commerce';
import {
  cardProviderKeysConfigured,
  type CredentialCheckOptions,
} from './payment-provider-credentials';

const CHECKOUT_OPTS: CredentialCheckOptions = { allowMockCheckout: true };

/**
 * Storefront-facing commerce: hide card methods without keys; fall back to enquiry checkout
 * when online card was requested but no gateway is ready.
 */
export function effectiveStorefrontCommerce(
  settings: CommerceSettings
): CommerceSettings {
  const yocoOk =
    settings.paymentProviders.includes('yoco') &&
    cardProviderKeysConfigured('yoco', CHECKOUT_OPTS);
  const payfastOk =
    settings.paymentProviders.includes('payfast') &&
    cardProviderKeysConfigured('payfast', CHECKOUT_OPTS);

  const paymentProviders = settings.paymentProviders.filter((p) => {
    if (p === 'yoco') return yocoOk;
    if (p === 'payfast') return payfastOk;
    return p === 'cash';
  });

  const cardReady = yocoOk || payfastOk;
  let onlineCheckoutEnabled = settings.onlineCheckoutEnabled && cardReady;
  let whatsappEmailEnquiriesEnabled = settings.whatsappEmailEnquiriesEnabled;

  if (settings.onlineCheckoutEnabled && !cardReady) {
    onlineCheckoutEnabled = false;
    whatsappEmailEnquiriesEnabled = true;
  }

  return {
    ...settings,
    paymentProviders: paymentProviders.length ? paymentProviders : ['cash'],
    onlineCheckoutEnabled,
    whatsappEmailEnquiriesEnabled,
  };
}