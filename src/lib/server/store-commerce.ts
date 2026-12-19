import type {
  CartLine,
  CheckoutPayload,
  ContactLead,
  StoreCart,
  StoreOrder,
} from '@/lib/store/cart-types';
import {
  mergeCommerceSettings,
  type CommerceSettings,
} from '@/lib/site-config-commerce';
import { effectiveStorefrontCommerce } from '@/lib/commerce/storefront-commerce-effective';
import {
  payfastMerchantKeysConfigured,
  yocoMerchantKeysConfigured,
} from '@/lib/commerce/payment-provider-credentials';
import type { AiPlanId } from '@/config/ai-allowances';
import { commerceSettingsForBillingPlan } from '@/lib/commerce/plan-commerce';
import { loadSiteConfigFromDisk } from './load-site-config';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { customerRegister } from './customer-store-auth';
import { BackendApiError } from './backend-api-error';
import {
  addStorefrontCartItem,
  clearStorefrontCart,
  createOrderFromCart,
  createGuestCartSession,
  getStorefrontCart,
  removeStorefrontCartItem,
  storefrontPayfastCheckout,
  storefrontShippingQuote,
  storefrontYocoCheckout,
  updateStorefrontCartItem,
  type StorefrontRequestContext,
} from './storefront-public-api';

export type { StorefrontRequestContext };

export function storefrontCtxFromRequest(request: Request): StorefrontRequestContext {
  const auth = request.headers.get('authorization') || '';
  return {
    guestCartToken: request.headers.get('x-guest-cart-token') || undefined,
    accessToken: auth.replace(/^Bearer\s+/i, '').trim() || undefined,
  };
}

export async function getCommerceSettings(): Promise<CommerceSettings> {
  const config = await loadSiteConfigFromDisk();
  const planId = (config?.billingPlanId || 'free') as AiPlanId;
  return commerceSettingsForBillingPlan(
    planId,
    config?.commerce,
    config?.featureConsent,
    config?.siteMode
  );
}

export async function ensureGuestCartToken(ctx: StorefrontRequestContext): Promise<string> {
  if (ctx.guestCartToken) return ctx.guestCartToken;
  return createGuestCartSession(ctx);
}

export async function readCart(ctx: StorefrontRequestContext): Promise<StoreCart> {
  const token = await ensureGuestCartToken(ctx);
  return getStorefrontCart({ ...ctx, guestCartToken: token });
}

export async function writeCartLines(
  lines: CartLine[],
  ctx: StorefrontRequestContext
): Promise<StoreCart> {
  if (mockApiEnabled()) {
    return mockBackend.storeSetCart(
      lines.length
        ? {
            lines,
            subtotal: lines
              .reduce((a, l) => a + parseFloat(l.price) * l.quantity, 0)
              .toFixed(2),
            shipping: '0.00',
            total: lines
              .reduce((a, l) => a + parseFloat(l.price) * l.quantity, 0)
              .toFixed(2),
            currency: 'ZAR',
          }
        : mockBackend.storefrontClearCart(ctx.guestCartToken || '')
    );
  }
  const token = await ensureGuestCartToken(ctx);
  const fullCtx = { ...ctx, guestCartToken: token };
  await clearStorefrontCart(fullCtx);
  let cart = await getStorefrontCart(fullCtx);
  for (const line of lines) {
    cart = await addStorefrontCartItem(line.productId, line.quantity, fullCtx);
  }
  return cart;
}

export async function createOrder(
  payload: CheckoutPayload,
  opts?: { accessToken?: string; guestCartToken?: string }
): Promise<{
  order: StoreOrder;
  yocoCheckoutUrl?: string;
  payfastActionUrl?: string;
  payfastFields?: Record<string, string>;
  customerSession?: Awaited<ReturnType<typeof customerRegister>>;
}> {
  const config = await loadSiteConfigFromDisk();
  if (!config) throw new Error('Site not configured');
  const planId = (config.billingPlanId || 'free') as AiPlanId;
  const rawSettings = commerceSettingsForBillingPlan(
    planId,
    config.commerce,
    config.featureConsent,
    config.siteMode
  );
  const settings = effectiveStorefrontCommerce(rawSettings);
  if (!settings.onlineCheckoutEnabled) {
    throw new BackendApiError({
      status: 403,
      code: 'online_payment_disabled',
      userMessage:
        'Online payment is not available on this site. Send your order via WhatsApp or email from checkout instead.',
    });
  }

  let accessToken = opts?.accessToken;
  let guestCartToken = opts?.guestCartToken;
  let customerSession: Awaited<ReturnType<typeof customerRegister>> | undefined;

  if (payload.createAccount && payload.accountPassword) {
    customerSession = await customerRegister({
      email: payload.customer.email,
      password: payload.accountPassword,
      firstName: payload.customer.firstName,
      lastName: payload.customer.lastName,
      phone: payload.customer.phone || '+27000000000',
    });
    accessToken = customerSession.access;
  }

  const ctx: StorefrontRequestContext = {
    guestCartToken: guestCartToken || (await ensureGuestCartToken({ accessToken })),
    accessToken,
  };

  const cart = await getStorefrontCart(ctx);
  if (cart.lines.length === 0) {
    throw new BackendApiError({
      status: 400,
      code: 'CART_EMPTY',
      userMessage: 'Your cart is empty.',
    });
  }

  const shippingFlat =
    payload.deliveryMethod === 'collect' ? 0 : settings.flatRateShippingZar || 0;

  const body = {
    customer: {
      firstName: payload.customer.firstName,
      lastName: payload.customer.lastName,
      email: payload.customer.email,
      phone: payload.customer.phone || '+27000000000',
    },
    shipping_address: {
      street: payload.shippingAddress.street,
      city: payload.shippingAddress.city,
      postalCode: payload.shippingAddress.postalCode,
      province: payload.shippingAddress.province,
      country: payload.shippingAddress.country || 'ZA',
    },
    delivery_method: payload.deliveryMethod === 'collect' ? 'collect' : 'standard',
    payment_method: payload.paymentMethod,
    notes: payload.notes,
    supplier_delivery: shippingFlat,
    courier_guy_shipping: 0,
  };

  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  if (mockApiEnabled()) {
    const result = mockBackend.storeCreateOrder({
      ...payload,
      cart,
      shippingZar: shippingFlat,
    });
    return { ...result, customerSession };
  }

  const orderRow = await createOrderFromCart(body, ctx);
  const order: StoreOrder = {
    id: orderRow.id,
    orderNumber: orderRow.order_number,
    status: orderRow.status,
    paymentStatus: orderRow.payment_status,
    paymentMethod: payload.paymentMethod,
    total: orderRow.total,
    customerEmail: orderRow.customer_email,
    customerName: `${payload.customer.firstName} ${payload.customer.lastName}`,
    createdAt: orderRow.created_at,
    deliveryMethod: payload.deliveryMethod,
  };

  if (payload.paymentMethod === 'yoco') {
    if (!yocoMerchantKeysConfigured({ allowMockCheckout: true })) {
      return { order, customerSession };
    }
    const yocoCheckoutUrl = await storefrontYocoCheckout(order.id, ctx, {
      successUrl: `${origin}/checkout/success`,
      cancelUrl: `${origin}/checkout`,
    });
    return { order, yocoCheckoutUrl, customerSession };
  }

  if (payload.paymentMethod === 'payfast') {
    if (!payfastMerchantKeysConfigured({ allowMockCheckout: true })) {
      return { order, customerSession };
    }
    const payfast = await storefrontPayfastCheckout(order.id, ctx, {
      return_url: `${origin}/checkout/success?order=${order.orderNumber}`,
      cancel_url: `${origin}/checkout`,
    });
    return {
      order,
      payfastActionUrl: payfast.action_url,
      payfastFields: payfast.fields,
      customerSession,
    };
  }

  return { order, customerSession };
}

export { payfastSignature, buildPayfastForm } from './store-commerce-legacy-payfast';

export async function submitContactLead(payload: Record<string, string>): Promise<{ id: string }> {
  const config = await loadSiteConfigFromDisk();
  if (!config) throw new Error('Site not configured');
  if (mockApiEnabled()) {
    return mockBackend.storeSubmitContact(payload);
  }
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';
  const res = await fetch(
    `${API_BASE_URL}/v1/forms/public/${config.companySlug}/contact/submit/`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payload, source: 'site-builder' }),
    }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new BackendApiError({
      status: res.status,
      code: 'CONTACT_FAILED',
      userMessage: typeof data?.detail === 'string' ? data.detail : 'Contact submission failed',
    });
  }
  return { id: data.id };
}

export async function listOwnerOrders(
  accessToken: string,
  companyId: string
): Promise<StoreOrder[]> {
  if (mockApiEnabled()) return mockBackend.storeListOrders();
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';
  const res = await fetch(`${API_BASE_URL}/v1/orders/`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Company-Id': companyId,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const { backendHttpErrorMessage } = await import('./backend-http');
    throw new BackendApiError({
      status: res.status,
      code: 'ORDERS_LIST_FAILED',
      userMessage: backendHttpErrorMessage(res.status, '/v1/orders/'),
      upstream: { method: 'GET', path: '/v1/orders/', httpStatus: res.status, responseBody: data },
    });
  }
  const rows = (data.data || data.results || data) as Array<{
    id: string;
    order_number: string;
    status: string;
    payment_status: string;
    payment_method: string;
    total: string;
    customer_email: string;
    customer_first_name?: string;
    customer_last_name?: string;
    created_at: string;
    delivery_method?: string;
  }>;
  const list = Array.isArray(rows) ? rows : [];
  return list.map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    status: o.status,
    paymentStatus: o.payment_status,
    paymentMethod: (o.payment_method as StoreOrder['paymentMethod']) || 'cash',
    total: o.total,
    customerEmail: o.customer_email,
    customerName: [o.customer_first_name, o.customer_last_name].filter(Boolean).join(' ') || o.customer_email,
    createdAt: o.created_at,
    deliveryMethod: o.delivery_method === 'collect' ? 'collect' : 'standard',
  }));
}

export async function listOwnerLeads(
  accessToken: string,
  companyId: string
): Promise<ContactLead[]> {
  if (mockApiEnabled()) return mockBackend.storeListLeads();
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';
  const res = await fetch(`${API_BASE_URL}/v1/form-submissions/`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Company-Id': companyId,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const { backendHttpErrorMessage } = await import('./backend-http');
    throw new BackendApiError({
      status: res.status,
      code: 'LEADS_LIST_FAILED',
      userMessage: backendHttpErrorMessage(res.status, '/v1/form-submissions/'),
      upstream: {
        method: 'GET',
        path: '/v1/form-submissions/',
        httpStatus: res.status,
        responseBody: data,
      },
    });
  }
  const rows = (data.data || data.results || data) as Array<{
    id: string;
    created_at: string;
    payload: Record<string, string>;
    source?: string;
  }>;
  const list = Array.isArray(rows) ? rows : [];
  return list.map((r) => ({
    id: r.id,
    createdAt: r.created_at,
    payload: r.payload || {},
    source: r.source,
  }));
}

export async function quoteCourierGuy(
  payload: { postalCode: string; city: string },
  ctx: StorefrontRequestContext
): Promise<{ enabled: boolean; rate?: string; message?: string }> {
  const settings = await getCommerceSettings();
  if (!settings.courierGuyRates) {
    return { enabled: false, message: 'Courier Guy rates are disabled in owner settings.' };
  }
  try {
    const quote = await storefrontShippingQuote(payload, ctx);
    return { enabled: true, rate: quote.shipping, message: quote.message };
  } catch {
    return { enabled: true, message: 'Could not fetch a live shipping quote.' };
  }
}

export {
  addStorefrontCartItem,
  updateStorefrontCartItem,
  removeStorefrontCartItem,
  clearStorefrontCart,
  createGuestCartSession,
};