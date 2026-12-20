'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/cart/cart-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/utils';
import type { CheckoutPayload, PaymentMethod } from '@/lib/store/cart-types';
import { useCustomerAuth } from '@/lib/customer-auth/customer-auth-context';
import { getCustomerTokens, setCustomerSession } from '@/lib/customer-auth/storage';
import type { CustomerSession } from '@/lib/customer-auth/types';
import { BUILTIN_STOREFRONT_AUTH } from '@/lib/storefront/builtin-storefront';
import { cartFetch } from '@/lib/store/cart-client';
import { PAYFAST_GATEWAY_ENABLED } from '@/config/billing-checkout';
import { submitPayfastCheckout } from '@/lib/client/payfast-submit';
import { EnquiryOrderActions } from '@/components/checkout/enquiry-order-actions';
import {
  enquiryCheckoutOnly,
  storefrontCartEnabled,
} from '@/lib/store/storefront-cart-policy';
import { sfString } from '@/lib/i18n/storefront-ui';
import { useStorefrontLang } from '@/lib/i18n/storefront-lang-context';

type CommercePublic = {
  paymentProviders: PaymentMethod[];
  flatRateShippingZar: number;
  collectionEnabled: boolean;
  courierGuyRates: boolean;
  onlineCheckoutEnabled: boolean;
  whatsappEmailEnquiriesEnabled: boolean;
  contactPhone?: string | null;
  contactEmail?: string | null;
};

export default function CheckoutPage() {
  const lang = useStorefrontLang();
  const { cart, loading } = useCart();
  const { isAuthenticated, profile } = useCustomerAuth();
  const router = useRouter();
  const [commerce, setCommerce] = useState<CommercePublic | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createAccount, setCreateAccount] = useState(false);
  const [accountPassword, setAccountPassword] = useState('');

  const [form, setForm] = useState<CheckoutPayload>({
    customer: { firstName: '', lastName: '', email: '', phone: '' },
    shippingAddress: {
      street: '',
      city: '',
      postalCode: '',
      country: 'ZA',
    },
    deliveryMethod: 'standard',
    paymentMethod: 'cash',
    notes: '',
  });

  useEffect(() => {
    fetch('/api/store/commerce-settings')
      .then((r) => r.json())
      .then((d) => setCommerce(d))
      .catch(() => undefined);
  }, []);

  const visiblePaymentProviders = (commerce?.paymentProviders || ['cash']).filter(
    (p) => PAYFAST_GATEWAY_ENABLED || p !== 'payfast'
  );

  useEffect(() => {
    if (visiblePaymentProviders.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- default from owner settings
      setForm((f) => ({ ...f, paymentMethod: visiblePaymentProviders[0] }));
    }
  }, [commerce, visiblePaymentProviders.join(',')]);

  useEffect(() => {
    if (!commerce) return;
    if (commerce.collectionEnabled && commerce.flatRateShippingZar === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- owner commerce defaults
      setForm((f) =>
        f.deliveryMethod === 'standard' ? { ...f, deliveryMethod: 'collect' } : f
      );
    }
  }, [commerce]);

  useEffect(() => {
    if (!profile) return;
    setForm((f) => ({
      ...f,
      customer: {
        firstName: profile.firstName || f.customer.firstName,
        lastName: profile.lastName || f.customer.lastName,
        email: profile.email || f.customer.email,
        phone: profile.phone || f.customer.phone,
      },
    }));
  }, [profile]);

  useEffect(() => {
    if (!isAuthenticated || !profile || profile.isStoreOwner) return;
    const tokens = getCustomerTokens();
    if (!tokens?.access) return;
    void fetch('/api/store/customer/addresses', {
      headers: { Authorization: `Bearer ${tokens.access}` },
    })
      .then((r) => r.json())
      .then((d) => {
        const list = (d.addresses || []) as Array<{
          line1: string;
          line2?: string;
          city: string;
          province?: string;
          postal_code: string;
          country: string;
          is_default: boolean;
        }>;
        const def = list.find((a) => a.is_default) || list[0];
        if (!def) return;
        setForm((f) => ({
          ...f,
          shippingAddress: {
            street: [def.line1, def.line2].filter(Boolean).join(', '),
            city: def.city,
            province: def.province,
            postalCode: def.postal_code,
            country: def.country || 'ZA',
          },
        }));
      })
      .catch(() => undefined);
  }, [isAuthenticated, profile]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload: CheckoutPayload = {
        ...form,
        createAccount: !isAuthenticated && createAccount,
        accountPassword: !isAuthenticated && createAccount ? accountPassword : undefined,
      };
      const res = await cartFetch('/api/store/checkout', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || sfString(lang, 'checkoutFailed'));
      if (data.customerSession) {
        setCustomerSession(data.customerSession as CustomerSession);
      }

      if (data.yocoCheckoutUrl) {
        window.location.href = data.yocoCheckoutUrl;
        return;
      }
      if (data.payfastActionUrl && data.payfastFields) {
        submitPayfastCheckout(data.payfastActionUrl, data.payfastFields);
        return;
      }
      if (data.payfastForm) {
        submitPayfastCheckout(
          process.env.NEXT_PUBLIC_PAYFAST_URL || 'https://sandbox.payfast.co.za/eng/process',
          data.payfastForm as Record<string, string>
        );
        return;
      }
      router.push(`/checkout/success?order=${data.order.orderNumber}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : sfString(lang, 'checkoutFailed'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !commerce) {
    return <p className="p-8 text-center text-[var(--muted)]">{sfString(lang, 'loadingCart')}</p>;
  }

  const cartAllowed = storefrontCartEnabled(commerce);
  const enquiryOnly = enquiryCheckoutOnly(commerce);

  if (!cartAllowed) {
    return (
      <div className="min-h-screen bg-[var(--background)] px-4 py-10">
        <div className="mx-auto max-w-lg space-y-4 text-center">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">{sfString(lang, 'checkoutTitle')}</h1>
          <p className="text-[var(--muted)]">{sfString(lang, 'cartCheckoutDisabled')}</p>
          <Link href="/contact" className="inline-flex min-h-6 items-center text-sm text-[var(--accent)] underline">
            {sfString(lang, 'goToContactPage')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--background)] px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex flex-col gap-2 min-[360px]:flex-col sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold text-[var(--foreground)]">{sfString(lang, 'checkoutTitle')}</h1>
          <Link
            href="/shop"
            className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--accent)] underline-offset-2 hover:underline"
          >
            {sfString(lang, 'continueShopping')}
          </Link>
        </div>

        {cart.lines.length === 0 ? (
          <p className="text-[var(--muted)]">{sfString(lang, 'cartEmpty')}</p>
        ) : (
          <form
            onSubmit={enquiryOnly ? (e) => e.preventDefault() : onSubmit}
            className="grid gap-8 md:grid-cols-5"
          >
            <div className="md:col-span-3 space-y-6">
              <section className="space-y-3 rounded-xl border border-[var(--border)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">{sfString(lang, 'sectionContact')}</h2>
                  {!isAuthenticated && (
                    <Link
                      href={BUILTIN_STOREFRONT_AUTH.checkoutLogin}
                      className="text-sm text-[var(--accent)] underline"
                    >
                      {sfString(lang, 'alreadyHaveAccountLogin')}
                    </Link>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    placeholder={sfString(lang, 'placeholderFirstName')}
                    required
                    value={form.customer.firstName}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        customer: { ...f.customer, firstName: e.target.value },
                      }))
                    }
                  />
                  <Input
                    placeholder={sfString(lang, 'placeholderLastName')}
                    required
                    value={form.customer.lastName}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        customer: { ...f.customer, lastName: e.target.value },
                      }))
                    }
                  />
                  <Input
                    type="email"
                    placeholder={sfString(lang, 'placeholderEmail')}
                    required
                    className="sm:col-span-2"
                    value={form.customer.email}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        customer: { ...f.customer, email: e.target.value },
                      }))
                    }
                  />
                  <Input
                    placeholder={sfString(lang, 'placeholderPhone')}
                    className="sm:col-span-2"
                    value={form.customer.phone}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        customer: { ...f.customer, phone: e.target.value },
                      }))
                    }
                  />
                </div>
                <textarea
                  className="min-h-[80px] w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm sm:col-span-2"
                  placeholder={sfString(lang, 'orderNotesOptional')}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
                {!enquiryOnly && !isAuthenticated && (
                  <div className="space-y-3 border-t border-[var(--border)] pt-3 sm:col-span-2">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={createAccount}
                        onChange={(e) => setCreateAccount(e.target.checked)}
                      />
                      {sfString(lang, 'createAccountForCheckout')}
                    </label>
                    {createAccount && (
                      <Input
                        type="password"
                        label={sfString(lang, 'labelChoosePassword')}
                        autoComplete="new-password"
                        required
                        value={accountPassword}
                        onChange={(e) => setAccountPassword(e.target.value)}
                      />
                    )}
                  </div>
                )}
              </section>

              <section className="space-y-3 rounded-xl border border-[var(--border)] p-4">
                <h2 className="font-semibold">{sfString(lang, 'sectionDelivery')}</h2>
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input
                    type="radio"
                    name="delivery"
                    className="h-6 w-6 shrink-0 accent-[var(--accent)]"
                    checked={form.deliveryMethod === 'standard'}
                    onChange={() => setForm((f) => ({ ...f, deliveryMethod: 'standard' }))}
                  />
                  {sfString(lang, 'flatRateShippingOption')}
                  {commerce ? ` (R${commerce.flatRateShippingZar.toFixed(2)})` : ''}
                </label>
                {commerce?.collectionEnabled && (
                  <label className="flex min-h-11 items-center gap-3 text-sm">
                    <input
                      type="radio"
                      name="delivery"
                      className="h-6 w-6 shrink-0 accent-[var(--accent)]"
                      checked={form.deliveryMethod === 'collect'}
                      onChange={() => setForm((f) => ({ ...f, deliveryMethod: 'collect' }))}
                    />
                    {sfString(lang, 'collectionFreeOption')}
                  </label>
                )}
                {form.deliveryMethod === 'standard' && (
                  <div className="grid gap-3 pt-2">
                    <Input
                      placeholder={sfString(lang, 'placeholderStreetAddress')}
                      required
                      value={form.shippingAddress.street}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          shippingAddress: { ...f.shippingAddress, street: e.target.value },
                        }))
                      }
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        placeholder={sfString(lang, 'placeholderCity')}
                        required
                        value={form.shippingAddress.city}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            shippingAddress: { ...f.shippingAddress, city: e.target.value },
                          }))
                        }
                      />
                      <Input
                        placeholder={sfString(lang, 'placeholderPostalCode')}
                        required
                        value={form.shippingAddress.postalCode}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            shippingAddress: {
                              ...f.shippingAddress,
                              postalCode: e.target.value,
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                )}
                {commerce?.courierGuyRates && (
                  <p className="text-xs text-[var(--muted)]">
                    {sfString(lang, 'courierGuyRatesHint')}
                  </p>
                )}
              </section>

              {!enquiryOnly && (
                <section className="space-y-3 rounded-xl border border-[var(--border)] p-4">
                  <h2 className="font-semibold">{sfString(lang, 'sectionPayment')}</h2>
                  {visiblePaymentProviders.map((p) => (
                    <label
                      key={p}
                      className="flex min-h-11 items-center gap-3 text-sm capitalize"
                    >
                      <input
                        type="radio"
                        name="payment"
                        className="h-6 w-6 shrink-0 accent-[var(--accent)]"
                        checked={form.paymentMethod === p}
                        onChange={() => setForm((f) => ({ ...f, paymentMethod: p }))}
                      />
                      {p === 'yoco'
                        ? sfString(lang, 'paymentYoco')
                        : p === 'payfast'
                          ? sfString(lang, 'paymentPayfast')
                          : p}
                    </label>
                  ))}
                </section>
              )}
            </div>

            <div className="md:col-span-2 rounded-xl border border-[var(--border)] p-4 h-fit space-y-3">
              <h2 className="font-semibold">{sfString(lang, 'orderSummary')}</h2>
              {cart.lines.map((l) => (
                <div key={l.productId} className="flex justify-between gap-3 text-sm">
                  <span className="min-w-0">
                    {l.name} · {formatCurrency(l.price)} × {l.quantity}
                  </span>
                  <span className="shrink-0 font-medium">
                    {formatCurrency((parseFloat(l.price) * l.quantity).toFixed(2))}
                  </span>
                </div>
              ))}
              <Hr />
              <div className="flex justify-between text-sm">
                <span>{sfString(lang, 'labelShipping')}</span>
                <span>
                  {form.deliveryMethod === 'collect'
                    ? 'R0.00'
                    : formatCurrency(cart.shipping)}
                </span>
              </div>
              <Hr />
              <div className="flex justify-between font-semibold">
                <span>{sfString(lang, 'labelTotal')}</span>
                <span>{formatCurrency(cart.total)}</span>
              </div>
              {enquiryOnly ? (
                <EnquiryOrderActions
                  lines={cart.lines}
                  subtotal={cart.subtotal}
                  shipping={cart.shipping}
                  total={cart.total}
                  customer={form.customer}
                  notes={form.notes}
                  deliveryMethod={form.deliveryMethod}
                  contactPhone={commerce.contactPhone}
                  contactEmail={commerce.contactEmail}
                />
              ) : (
                <>
                  {error && <p className="text-sm text-red-600">{error}</p>}
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? sfString(lang, 'placingOrder') : sfString(lang, 'placeOrder')}
                  </Button>
                </>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Hr() {
  return <hr className="border-[var(--border)]" />;
}