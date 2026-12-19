import type { CartLine, StoreCart } from '@/lib/store/cart-types';
import { loadSiteConfigFromDisk } from './load-site-config';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { throwFromStorefrontResponse, unwrapStorefrontData } from './storefront-api-error';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';
const STOREFRONT = '/v1/public/storefront';

export type StorefrontTenant = {
  companyId: string;
  companySlug: string;
};

export type StorefrontRequestContext = {
  guestCartToken?: string;
  accessToken?: string;
};

function money(n: number): string {
  return n.toFixed(2);
}

function cartFromLines(lines: CartLine[], shipping = 0): StoreCart {
  const sub = lines.reduce((acc, l) => acc + parseFloat(l.price) * l.quantity, 0);
  return {
    lines,
    subtotal: money(sub),
    shipping: money(shipping),
    total: money(sub + shipping),
    currency: 'ZAR',
  };
}

export async function loadStorefrontTenant(): Promise<StorefrontTenant> {
  const config = await loadSiteConfigFromDisk();
  if (!config) throw new Error('Site not configured');
  return { companyId: config.companyId, companySlug: config.companySlug };
}

function storefrontHeaders(tenant: StorefrontTenant, ctx?: StorefrontRequestContext): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'X-Company-Id': tenant.companyId,
    'X-Company-Slug': tenant.companySlug,
    ...(ctx?.guestCartToken ? { 'X-Guest-Cart-Token': ctx.guestCartToken } : {}),
    ...(ctx?.accessToken ? { Authorization: `Bearer ${ctx.accessToken}` } : {}),
  };
}

async function storefrontFetch(
  path: string,
  init: RequestInit,
  tenant: StorefrontTenant,
  ctx?: StorefrontRequestContext
): Promise<Response> {
  return fetch(`${API_BASE_URL}${STOREFRONT}${path}`, {
    ...init,
    headers: {
      ...storefrontHeaders(tenant, ctx),
      ...(init.headers as Record<string, string>),
    },
  });
}

function mapCartPayload(raw: unknown): StoreCart {
  const data = raw as {
    items?: Array<{
      product_id?: string;
      product?: { id?: string; slug?: string; name?: string; image?: string; price?: string };
      quantity?: number;
      unit_price?: string;
      line_total?: string;
    }>;
    lines?: CartLine[];
    subtotal?: string | number;
    shipping?: string | number;
    total?: string | number;
    currency?: string;
  };

  if (Array.isArray(data?.lines)) {
    return {
      lines: data.lines,
      subtotal: String(data.subtotal ?? '0.00'),
      shipping: String(data.shipping ?? '0.00'),
      total: String(data.total ?? '0.00'),
      currency: data.currency || 'ZAR',
    };
  }

  const lines: CartLine[] = (data?.items || []).map((item) => {
    const productId = item.product_id || item.product?.id || '';
    const unitPrice = item.unit_price;
    if (unitPrice == null || String(unitPrice).trim() === '') {
      throw new Error('Storefront cart item missing unit_price');
    }
    const lineName =
      (item as { product_name?: string }).product_name?.trim() ||
      item.product?.name?.trim() ||
      'Product';
    return {
      productId,
      slug: item.product?.slug || productId,
      name: lineName,
      image: item.product?.image,
      price: String(unitPrice),
      quantity: item.quantity ?? 1,
    };
  });

  const subtotal = data?.subtotal != null ? parseFloat(String(data.subtotal)) : 0;
  const shipping = data?.shipping != null ? parseFloat(String(data.shipping)) : 0;
  const total =
    data?.total != null ? parseFloat(String(data.total)) : subtotal + shipping;

  return {
    lines,
    subtotal: money(subtotal),
    shipping: money(shipping),
    total: money(total),
    currency: data?.currency || 'ZAR',
  };
}

export async function createGuestCartSession(ctx?: StorefrontRequestContext): Promise<string> {
  if (mockApiEnabled()) {
    return mockBackend.storefrontCreateGuestSession();
  }
  const tenant = await loadStorefrontTenant();
  const res = await storefrontFetch('/carts/session/', { method: 'POST' }, tenant, ctx);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not start cart session');
  const data = unwrapStorefrontData<{ guest_cart_token: string }>(json);
  const token = data.guest_cart_token;
  if (!token) throw new Error('Missing guest_cart_token');
  return token;
}

export async function getStorefrontCart(ctx: StorefrontRequestContext): Promise<StoreCart> {
  if (mockApiEnabled()) {
    return mockBackend.storefrontGetCart(ctx.guestCartToken || '');
  }
  const tenant = await loadStorefrontTenant();
  const res = await storefrontFetch('/carts/me/', { method: 'GET' }, tenant, ctx);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not load cart');
  return mapCartPayload(unwrapStorefrontData(json));
}

export async function clearStorefrontCart(ctx: StorefrontRequestContext): Promise<StoreCart> {
  if (mockApiEnabled()) {
    return mockBackend.storefrontClearCart(ctx.guestCartToken || '');
  }
  const tenant = await loadStorefrontTenant();
  const res = await storefrontFetch('/carts/me/', { method: 'DELETE' }, tenant, ctx);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not clear cart');
  return mapCartPayload(unwrapStorefrontData(json));
}

export async function addStorefrontCartItem(
  productId: string,
  quantity: number,
  ctx: StorefrontRequestContext
): Promise<StoreCart> {
  if (mockApiEnabled()) {
    return mockBackend.storefrontAddItem(ctx.guestCartToken || '', productId, quantity);
  }
  const tenant = await loadStorefrontTenant();
  const res = await storefrontFetch(
    '/carts/items/',
    { method: 'POST', body: JSON.stringify({ product_id: productId, quantity }) },
    tenant,
    ctx
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not add to cart');
  return mapCartPayload(unwrapStorefrontData(json));
}

export async function updateStorefrontCartItem(
  productId: string,
  quantity: number,
  ctx: StorefrontRequestContext
): Promise<StoreCart> {
  if (mockApiEnabled()) {
    return mockBackend.storefrontUpdateItem(ctx.guestCartToken || '', productId, quantity);
  }
  const tenant = await loadStorefrontTenant();
  const res = await storefrontFetch(
    `/carts/items/${productId}/`,
    { method: 'PATCH', body: JSON.stringify({ quantity }) },
    tenant,
    ctx
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not update cart');
  return mapCartPayload(unwrapStorefrontData(json));
}

export async function removeStorefrontCartItem(
  productId: string,
  ctx: StorefrontRequestContext
): Promise<StoreCart> {
  if (mockApiEnabled()) {
    return mockBackend.storefrontRemoveItem(ctx.guestCartToken || '', productId);
  }
  const tenant = await loadStorefrontTenant();
  const res = await storefrontFetch(`/carts/items/${productId}/`, { method: 'DELETE' }, tenant, ctx);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not remove item');
  return mapCartPayload(unwrapStorefrontData(json));
}

export async function storefrontShippingQuote(
  payload: { postalCode: string; city: string; province?: string },
  ctx: StorefrontRequestContext
): Promise<{ shipping?: string; message?: string }> {
  if (mockApiEnabled()) {
    return mockBackend.storefrontShippingQuote();
  }
  const tenant = await loadStorefrontTenant();
  const res = await storefrontFetch(
    '/carts/me/shipping-quote/',
    {
      method: 'POST',
      body: JSON.stringify({
        postal_code: payload.postalCode,
        city: payload.city,
        province: payload.province,
      }),
    },
    tenant,
    ctx
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Shipping quote failed');
  const data = unwrapStorefrontData<{ shipping?: string | number; total_shipping?: string }>(json);
  return {
    shipping: data.shipping != null ? String(data.shipping) : data.total_shipping,
  };
}

export type CreateFromCartPayload = {
  customer: { firstName: string; lastName: string; email: string; phone: string };
  shipping_address: {
    street: string;
    city: string;
    postalCode: string;
    province?: string;
    country: string;
  };
  delivery_method: string;
  payment_method: string;
  notes?: string;
  pudo_pickup_point?: string;
  supplier_delivery?: number;
  courier_guy_shipping?: number;
};

export async function createOrderFromCart(
  body: CreateFromCartPayload,
  ctx: StorefrontRequestContext
): Promise<{
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  total: string;
  customer_email: string;
  created_at: string;
}> {
  if (mockApiEnabled()) {
    return mockBackend.storefrontCreateFromCart(body, ctx);
  }
  const tenant = await loadStorefrontTenant();
  const res = await storefrontFetch(
    '/orders/create-from-cart/',
    { method: 'POST', body: JSON.stringify(body) },
    tenant,
    ctx
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Order failed');
  return unwrapStorefrontData(json);
}

export async function storefrontYocoCheckout(
  orderId: string,
  ctx: StorefrontRequestContext,
  urls: { successUrl: string; cancelUrl: string }
): Promise<string | undefined> {
  if (mockApiEnabled()) {
    return mockBackend.storefrontYocoCheckout(orderId);
  }
  const tenant = await loadStorefrontTenant();
  const res = await storefrontFetch(
    `/yoco/orders/${orderId}/yoco-checkout/`,
    {
      method: 'POST',
      body: JSON.stringify({ successUrl: urls.successUrl, cancelUrl: urls.cancelUrl }),
    },
    tenant,
    ctx
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Yoco checkout failed');
  const data = unwrapStorefrontData<{ redirectUrl?: string; checkoutUrl?: string }>(json);
  return data.redirectUrl || data.checkoutUrl;
}

export async function storefrontPayfastCheckout(
  orderId: string,
  ctx: StorefrontRequestContext,
  urls: { return_url: string; cancel_url: string }
): Promise<{ action_url: string; fields: Record<string, string> }> {
  if (mockApiEnabled()) {
    return mockBackend.storefrontPayfastCheckout(orderId, urls);
  }
  const tenant = await loadStorefrontTenant();
  const res = await storefrontFetch(
    `/payfast/orders/${orderId}/payfast-checkout/`,
    {
      method: 'POST',
      body: JSON.stringify(urls),
    },
    tenant,
    ctx
  );
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'PayFast checkout failed');
  const data = unwrapStorefrontData<{
    action_url?: string;
    actionUrl?: string;
    fields?: Record<string, string>;
    form?: Record<string, string>;
  }>(json);
  const action_url = data.action_url || data.actionUrl || '';
  const fields = data.fields || data.form || {};
  if (!action_url || !Object.keys(fields).length) {
    throw new Error('Invalid PayFast checkout response');
  }
  return { action_url, fields };
}

/** Legacy cookie cart for tests only — production uses storefront API. */
export function mockCartFromLines(lines: CartLine[], shipping = 0): StoreCart {
  return cartFromLines(lines, shipping);
}