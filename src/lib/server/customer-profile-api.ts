import { BackendApiError } from './backend-api-error';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { loadStorefrontTenant } from './storefront-public-api';
import { throwFromStorefrontResponse, unwrapStorefrontData } from './storefront-api-error';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

export type CustomerProfile = {
  first_name: string;
  last_name: string;
  phone: string;
};

export type CustomerAddress = {
  id: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  province?: string;
  postal_code: string;
  country: string;
  is_default: boolean;
};

async function customerFetch(
  path: string,
  init: RequestInit,
  accessToken: string
): Promise<Response> {
  const tenant = await loadStorefrontTenant();
  return fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      'X-Company-Id': tenant.companyId,
      ...(init.headers as Record<string, string>),
    },
  });
}

export async function getCustomerProfile(accessToken: string): Promise<CustomerProfile> {
  if (mockApiEnabled()) {
    return mockBackend.customerProfileGet(accessToken);
  }
  const res = await customerFetch('/v1/customers/me/', { method: 'GET' }, accessToken);
  const json = await res.json().catch(() => ({}));
  if (res.status === 403) {
    throw new BackendApiError({
      status: 403,
      code: 'CUSTOMER_PROFILE_FORBIDDEN',
      userMessage: 'Store owners manage the business from the dashboard, not shopper profiles.',
    });
  }
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not load profile');
  return unwrapStorefrontData<CustomerProfile>(json);
}

export async function patchCustomerProfile(
  accessToken: string,
  patch: Partial<CustomerProfile>
): Promise<CustomerProfile> {
  if (mockApiEnabled()) {
    return mockBackend.customerProfilePatch(accessToken, patch);
  }
  const res = await customerFetch('/v1/customers/me/', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  }, accessToken);
  const json = await res.json().catch(() => ({}));
  if (res.status === 403) {
    throw new BackendApiError({
      status: 403,
      code: 'CUSTOMER_PROFILE_FORBIDDEN',
      userMessage: 'Store owners manage the business from the dashboard, not shopper profiles.',
    });
  }
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not update profile');
  return unwrapStorefrontData<CustomerProfile>(json);
}

export async function listCustomerAddresses(accessToken: string): Promise<CustomerAddress[]> {
  if (mockApiEnabled()) {
    return mockBackend.customerAddressesList(accessToken) as CustomerAddress[];
  }
  const res = await customerFetch('/v1/customers/me/addresses/', { method: 'GET' }, accessToken);
  const json = await res.json().catch(() => ({}));
  if (res.status === 403) return [];
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not load addresses');
  const data = unwrapStorefrontData<CustomerAddress[] | { results?: CustomerAddress[] }>(json);
  return Array.isArray(data) ? data : data.results || [];
}

export async function createCustomerAddress(
  accessToken: string,
  body: Omit<CustomerAddress, 'id'>
): Promise<CustomerAddress> {
  if (mockApiEnabled()) {
    return mockBackend.customerAddressCreate(accessToken, body) as CustomerAddress;
  }
  const res = await customerFetch('/v1/customers/me/addresses/', {
    method: 'POST',
    body: JSON.stringify(body),
  }, accessToken);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not save address');
  return unwrapStorefrontData<CustomerAddress>(json);
}

export async function updateCustomerAddress(
  accessToken: string,
  id: string,
  body: Partial<CustomerAddress>
): Promise<CustomerAddress> {
  if (mockApiEnabled()) {
    return mockBackend.customerAddressUpdate(accessToken, id, body) as CustomerAddress;
  }
  const res = await customerFetch(`/v1/customers/me/addresses/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  }, accessToken);
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throwFromStorefrontResponse(res, json, 'Could not update address');
  return unwrapStorefrontData<CustomerAddress>(json);
}

export async function deleteCustomerAddress(accessToken: string, id: string): Promise<void> {
  if (mockApiEnabled()) {
    mockBackend.customerAddressDelete(accessToken, id);
    return;
  }
  const res = await customerFetch(`/v1/customers/me/addresses/${id}/`, { method: 'DELETE' }, accessToken);
  if (!res.ok) {
    const json = await res.json().catch(() => ({}));
    throwFromStorefrontResponse(res, json, 'Could not delete address');
  }
}