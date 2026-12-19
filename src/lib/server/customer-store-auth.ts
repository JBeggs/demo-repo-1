import { loadSiteConfigFromDisk } from './load-site-config';
import { mockApiEnabled, mockBackend } from './mock-backend';
import type { CustomerProfile, CustomerSession } from '@/lib/customer-auth/types';
import type { StoreOrder } from '@/lib/store/cart-types';
import {
  storefrontLoginCanManageSite,
  type TenantLoginPayload,
} from '@/lib/storefront/storefront-role';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

async function siteTenant() {
  const config = await loadSiteConfigFromDisk();
  if (!config?.companyId || !config.companySlug) {
    throw new Error('Site not configured');
  }
  return config;
}

export function mapTenantLoginToCustomerSession(
  data: TenantLoginPayload,
  slug: string,
  companyId: string
): CustomerSession {
  const canManageSite = storefrontLoginCanManageSite(data);
  return {
    access: data.access,
    refresh: data.refresh,
    companyId,
    companySlug: slug,
    profile: {
      email: data.user?.email || '',
      firstName: data.user?.first_name || '',
      lastName: data.user?.last_name || '',
      phone: data.profile?.phone || '',
      isStoreOwner: canManageSite,
      canManageSite,
    },
  };
}

export async function customerRegister(body: {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
}) {
  const config = await siteTenant();
  if (mockApiEnabled()) {
    return mockBackend.customerRegister({ ...body, companySlug: config.companySlug, companyId: config.companyId });
  }
  const res = await fetch(`${API_BASE_URL}/auth/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: body.email,
      password: body.password,
      password_confirm: body.password,
      first_name: body.firstName,
      last_name: body.lastName,
      phone: body.phone,
      company_slug: config.companySlug,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (typeof data.error === 'string' ? data.error : null) ||
      (data.error && typeof data.error === 'object' ? JSON.stringify(data.error) : null) ||
      'Registration failed';
    throw new Error(msg);
  }
  return mapTenantLoginToCustomerSession(data, config.companySlug, config.companyId);
}

export async function customerLogin(body: { email: string; password: string }) {
  const config = await siteTenant();
  if (mockApiEnabled()) {
    return mockBackend.customerLogin({ ...body, companySlug: config.companySlug, companyId: config.companyId });
  }
  const res = await fetch(`${API_BASE_URL}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: body.email,
      password: body.password,
      company_slug: config.companySlug,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data.error === 'string' ? data.error : 'Login failed';
    throw new Error(msg);
  }
  return mapTenantLoginToCustomerSession(data, config.companySlug, config.companyId);
}

export async function fetchCustomerOrders(accessToken: string): Promise<StoreOrder[]> {
  const config = await siteTenant();
  if (mockApiEnabled()) {
    return mockBackend.customerOrders(accessToken);
  }
  const res = await fetch(`${API_BASE_URL}/v1/orders/my-orders/`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Company-Id': config.companyId,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Could not load orders');
  }
  const rows = (data.data || data.results || []) as Array<{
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
  return rows.map((o) => ({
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

export type { CustomerProfile };