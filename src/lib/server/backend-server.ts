import { throwIfCannotAddProducts } from '@/lib/commerce/product-limits';
import { mockApiEnabled, mockBackend } from './mock-backend';
import { BackendApiError, parseBackendErrorResponse } from './backend-api-error';
import { billingPlanIdForOwnerCatalog, ownerProductCount } from './product-limit-context';
import { normalizeApiList } from './normalize-api-list';
import { validateImageUploadFile } from '@/lib/uploads/image-upload-policy';
import {
  imageUploadServerSizeError,
  imageUploadServerTypeError,
} from '@/lib/i18n/image-upload-messages';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://3pillars.pythonanywhere.com/api';

/** Server-only: must match 3pillars SITE_BUILDER_REGISTRATION_SECRET for auto-approve register. */
export function siteBuilderRegistrationHeaders(): Record<string, string> {
  const secret = process.env.SITE_BUILDER_REGISTRATION_SECRET;
  if (!secret) return {};
  return { 'X-Site-Builder-Secret': secret };
}

export function siteBuilderRegistrationConfigured(): boolean {
  return Boolean(process.env.SITE_BUILDER_REGISTRATION_SECRET?.trim());
}

type RawRegisterPayload = {
  message?: string;
  user: ServerRegisterResult['user'];
  company: ServerRegisterResult['company'];
  access?: string;
  refresh?: string;
  tokens?: { access?: string; refresh?: string };
  email_verification_required?: boolean;
  pending_approval?: boolean;
};

function normalizeRegisterPayload(raw: RawRegisterPayload): ServerRegisterResult {
  return {
    message: raw.message || 'Registered',
    user: raw.user,
    company: raw.company,
    access: raw.access || raw.tokens?.access,
    refresh: raw.refresh || raw.tokens?.refresh,
    email_verification_required: raw.email_verification_required,
    pending_approval: raw.pending_approval,
  };
}

function unwrap<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

async function apiFetchJson(
  path: string,
  init: RequestInit & { accessToken?: string; companyId?: string } = {}
): Promise<unknown> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };
  if (init.accessToken) headers.Authorization = `Bearer ${init.accessToken}`;
  if (init.companyId) headers['X-Company-Id'] = init.companyId;

  const method = (init.method || 'GET').toUpperCase();
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = parseBackendErrorResponse(res.status, data);
    err.upstream = { method, path, httpStatus: res.status, responseBody: data };
    throw err;
  }
  return data;
}

async function apiFetch<T>(
  path: string,
  init: RequestInit & { accessToken?: string; companyId?: string } = {}
): Promise<T> {
  const data = await apiFetchJson(path, init);
  return unwrap<T>(data);
}

export type ServerRegisterInput = {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  companyName: string;
  companyEmail?: string;
};

export type ServerRegisterResult = {
  message: string;
  user: { id: number; email: string; is_owner?: boolean };
  company: { id: string; slug: string; name: string; email: string };
  access?: string;
  refresh?: string;
  email_verification_required?: boolean;
  pending_approval?: boolean;
};

export async function serverRegister(input: ServerRegisterInput): Promise<ServerRegisterResult> {
  if (mockApiEnabled()) {
    return (await mockBackend.register({ email: input.email })) as ServerRegisterResult;
  }
  const username = input.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 120);
  const raw = await apiFetch<RawRegisterPayload>('/auth/register/', {
    method: 'POST',
    headers: siteBuilderRegistrationHeaders(),
    body: JSON.stringify({
      username: username || `user_${Date.now()}`,
      email: input.email,
      password: input.password,
      password_confirm: input.password,
      first_name: input.firstName || '',
      last_name: input.lastName || '',
      company_name: input.companyName,
      company_email: input.companyEmail || input.email,
    }),
  });
  return normalizeRegisterPayload(raw);
}

const REGISTERED_EMAIL_STATUSES = new Set([
  'existing',
  'existing_can_link',
  'registered',
  'taken',
]);

/** Interpret 3Pillars check-registration-email without treating unknown statuses as taken. */
export function normalizeRegistrationEmailCheck(data: {
  status?: string;
  exists?: boolean;
}): { registered: boolean; status: string } {
  const rawStatus = typeof data.status === 'string' ? data.status.trim().toLowerCase() : '';
  const status =
    rawStatus || (data.exists === true ? 'existing' : data.exists === false ? 'available' : 'unknown');
  const registered = data.exists === true || REGISTERED_EMAIL_STATUSES.has(status);
  return { registered, status };
}

export async function serverCheckRegistrationEmail(email: string): Promise<{
  registered: boolean;
  status: string;
}> {
  if (mockApiEnabled()) return mockBackend.checkRegistrationEmail(email);
  const data = await apiFetch<{ status?: string; exists?: boolean }>(
    '/auth/check-registration-email/',
    {
      method: 'POST',
      body: JSON.stringify({ email }),
    }
  );
  return normalizeRegistrationEmailCheck(data);
}

export type ServerLoginResult = {
  access: string;
  refresh: string;
  company?: { id: string; slug: string };
  user?: { is_superuser?: boolean; is_staff?: boolean };
};

export async function serverLogin(email: string, password: string): Promise<ServerLoginResult> {
  if (mockApiEnabled()) return mockBackend.login(email);
  return apiFetch<ServerLoginResult>('/auth/login/', {
    method: 'POST',
    headers: siteBuilderRegistrationHeaders(),
    body: JSON.stringify({ email, password }),
  });
}

export type ServerSocialRegisterInput = {
  social_proof_token: string;
  email: string;
  firstName?: string;
  lastName?: string;
  companyName: string;
  companyEmail?: string;
};

export async function serverSocialProviders(): Promise<{
  providers: import('./social-auth-types').SocialProviderMeta[];
}> {
  if (mockApiEnabled()) {
    const mock = await mockBackend.socialProviders();
    return { providers: [...mock.providers] };
  }
  try {
    return await apiFetch<{ providers: import('./social-auth-types').SocialProviderMeta[] }>(
      '/auth/social/providers/'
    );
  } catch (err) {
    console.error('[backend] social providers fetch failed', err instanceof Error ? err.message : err);
    return { providers: [] };
  }
}

export async function serverSocialVerify(body: {
  provider: string;
  code: string;
  redirect_uri: string;
  code_verifier?: string;
  user?: { first_name?: string; last_name?: string };
}): Promise<import('./social-auth-types').SocialVerifyResult> {
  if (mockApiEnabled()) {
    const verified = await mockBackend.socialVerify({
      provider: body.provider,
      code: body.code,
      first_name: body.user?.first_name,
      last_name: body.user?.last_name,
    });
    return {
      ...verified,
      provider: verified.provider as import('./social-auth-types').SocialProviderId,
    };
  }
  return apiFetch<import('./social-auth-types').SocialVerifyResult>('/auth/social/verify/', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function serverSocialLogin(socialProofToken: string): Promise<ServerLoginResult> {
  if (mockApiEnabled()) return mockBackend.socialLogin(socialProofToken);
  return apiFetch<ServerLoginResult>('/auth/social/login/', {
    method: 'POST',
    body: JSON.stringify({ social_proof_token: socialProofToken }),
  });
}

export async function serverSocialRegister(
  input: ServerSocialRegisterInput
): Promise<ServerRegisterResult> {
  if (mockApiEnabled()) {
    return normalizeRegisterPayload(
      (await mockBackend.socialRegister({
        social_proof_token: input.social_proof_token,
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        companyName: input.companyName,
        companyEmail: input.companyEmail,
      })) as RawRegisterPayload
    );
  }
  const username = input.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '_').slice(0, 120);
  const raw = await apiFetch<RawRegisterPayload>('/auth/social/register/', {
    method: 'POST',
    headers: siteBuilderRegistrationHeaders(),
    body: JSON.stringify({
      social_proof_token: input.social_proof_token,
      username: username || `user_${Date.now()}`,
      email: input.email,
      first_name: input.firstName || '',
      last_name: input.lastName || '',
      company_name: input.companyName,
      company_email: input.companyEmail || input.email,
    }),
  });
  return normalizeRegisterPayload(raw);
}

export type ServerLaunchTenantResult = {
  message: string;
  account_created: boolean;
  account_linked: boolean;
  tenant_launched: boolean;
  user: { id?: number; email?: string; is_superuser?: boolean };
  company: {
    id: string;
    name: string;
    slug: string;
    email: string;
    phone?: string;
    logo?: string;
    status: string;
    is_owner: boolean;
  };
};

export async function serverLaunchTenantCompany(
  accessToken: string,
  input: { companyName: string; companyEmail: string }
): Promise<ServerLaunchTenantResult> {
  const secret = process.env.SITE_BUILDER_REGISTRATION_SECRET?.trim();
  if (mockApiEnabled()) {
    return mockBackend.launchTenant(
      accessToken,
      {
        company_name: input.companyName,
        company_email: input.companyEmail,
      },
      secret
    );
  }
  return apiFetch<ServerLaunchTenantResult>('/v1/companies/launch/', {
    method: 'POST',
    accessToken,
    headers: siteBuilderRegistrationHeaders(),
    body: JSON.stringify({
      company_name: input.companyName,
      company_email: input.companyEmail,
    }),
  });
}

export async function serverPatchCompany(
  accessToken: string,
  companyId: string,
  patch: Record<string, unknown>
) {
  if (mockApiEnabled()) return mockBackend.patchCompany(patch);
  return apiFetch(`/v1/companies/${companyId}/`, {
    method: 'PATCH',
    accessToken,
    companyId,
    body: JSON.stringify(patch),
  });
}

export async function serverUploadMedia(
  accessToken: string,
  companyId: string,
  fileBytes: Buffer,
  filename: string,
  mimeType: string
) {
  if (mimeType.startsWith('image/')) {
    const checked = validateImageUploadFile({
      name: filename,
      type: mimeType,
      size: fileBytes.byteLength,
    });
    if (!checked.ok) {
      const err =
        checked.reason === 'size'
          ? imageUploadServerSizeError()
          : imageUploadServerTypeError();
      throw new Error(err);
    }
  }
  if (mockApiEnabled()) {
    return {
      id: 'mock-media-id',
      file_url: `https://placehold.co/400x400/png?text=${encodeURIComponent(filename)}`,
    };
  }
  const form = new FormData();
  const blob = new Blob([new Uint8Array(fileBytes)], { type: mimeType });
  form.append('file', blob, filename);
  form.append('media_type', mimeType.startsWith('image/') ? 'image' : 'document');

  const res = await fetch(`${API_BASE_URL}/news/media/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'X-Company-Id': companyId,
    },
    body: form,
  });
  const data = await res.json();
  if (!res.ok) {
    throw parseBackendErrorResponse(res.status, data);
  }
  return data as { id: string; file_url: string };
}

export async function serverListCategories(accessToken: string, companyId: string) {
  if (mockApiEnabled()) return mockBackend.publicCategories('demo-bakery');
  const body = await apiFetchJson('/v1/categories/', { accessToken, companyId });
  return normalizeApiList<{ id: string; slug: string; name: string }>(body);
}

export async function serverCreateCategory(
  accessToken: string,
  companyId: string,
  name: string,
  slug?: string
) {
  if (mockApiEnabled()) return mockBackend.createCategory(name, slug);
  const body: Record<string, string> = {
    name,
    description: `${name} products`,
  };
  if (slug?.trim()) body.slug = slug.trim();
  return apiFetch<{ id: string; slug: string; name: string }>('/v1/categories/', {
    method: 'POST',
    accessToken,
    companyId,
    body: JSON.stringify(body),
  });
}

/** POST /v1/categories/ — duplicate slug for company returns existing row (HTTP 200). */
export async function serverGetOrCreateCategoryBySlug(
  accessToken: string,
  companyId: string,
  slug: string,
  displayName?: string
): Promise<{ id: string; slug: string; name: string }> {
  const normalized = slug.trim().toLowerCase();
  const name = displayName?.trim() || slugToCategoryTitle(normalized);
  if (mockApiEnabled()) return mockBackend.getOrCreateCategoryBySlug(normalized, name);
  return apiFetch<{ id: string; slug: string; name: string }>('/v1/categories/', {
    method: 'POST',
    accessToken,
    companyId,
    body: JSON.stringify({ name, slug: normalized, description: `${name} products` }),
  });
}

function slugToCategoryTitle(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export async function serverCreateProduct(
  accessToken: string,
  companyId: string,
  payload: {
    name: string;
    description: string;
    price: string;
    image?: string;
    images?: string[];
    category: string;
    status?: 'active' | 'draft';
    in_stock?: boolean;
    stock_quantity?: number | null;
    track_inventory?: boolean;
    sku?: string;
  },
  options?: { skipProductLimitCheck?: boolean }
) {
  if (!options?.skipProductLimitCheck) {
    const planId = await billingPlanIdForOwnerCatalog();
    const count = await ownerProductCount(accessToken, companyId);
    throwIfCannotAddProducts(planId, count, 1);
  }
  if (mockApiEnabled()) return mockBackend.createProduct(payload);
  const body: Record<string, unknown> = {
    name: payload.name,
    description: payload.description,
    price: payload.price,
    category: payload.category,
    status: payload.status === 'draft' ? 'draft' : 'active',
    in_stock: payload.in_stock !== false,
  };
  if (payload.stock_quantity != null) body.stock_quantity = payload.stock_quantity;
  if (payload.track_inventory != null) body.track_inventory = payload.track_inventory;
  if (payload.sku) body.sku = payload.sku;
  const primaryImage = (payload.images?.[0] || payload.image || '').trim();
  if (primaryImage) {
    body.image = primaryImage;
    body.images = payload.images?.length ? payload.images : [primaryImage];
  }
  return apiFetch<{ id: string; slug: string }>('/v1/products/', {
    method: 'POST',
    accessToken,
    companyId,
    body: JSON.stringify(body),
  });
}

export async function serverGetCompany(
  accessToken: string,
  companyId: string
) {
  if (mockApiEnabled()) return mockBackend.getCompany(companyId);
  return apiFetch<{
    id: string;
    slug: string;
    name: string;
    email: string;
    phone?: string;
    description?: string;
    brand_color?: string;
    logo_url?: string;
    address_street?: string;
    address_city?: string;
    address_country?: string;
  }>('/v1/companies/me/', { accessToken, companyId });
}

export async function serverPatchProduct(
  accessToken: string,
  companyId: string,
  productId: string,
  patch: Partial<{
    name: string;
    description: string;
    price: string;
    image: string;
    images: string[];
    status: 'active' | 'draft';
    in_stock: boolean;
    stock_quantity: number | null;
    track_inventory: boolean;
    sku: string;
  }>
) {
  if (mockApiEnabled()) return mockBackend.patchProduct(productId, patch);
  return apiFetch(`/v1/products/${productId}/`, {
    method: 'PATCH',
    accessToken,
    companyId,
    body: JSON.stringify(patch),
  });
}

export async function serverListProducts(accessToken: string, companyId: string) {
  if (mockApiEnabled()) return mockBackend.listOwnerProducts();
  const body = await apiFetchJson('/v1/products/', { accessToken, companyId });
  return normalizeApiList<{ id: string; slug: string; name: string }>(body);
}

export async function serverDeleteProduct(
  accessToken: string,
  companyId: string,
  productId: string
) {
  if (mockApiEnabled()) {
    mockBackend.deleteProduct(productId);
    return;
  }
  await apiFetch(`/v1/products/${productId}/`, {
    method: 'DELETE',
    accessToken,
    companyId,
  });
}

export {
  serverCreateArticle,
  serverEnsureNewsCategories,
  serverGetPublishedArticleBySlug,
  serverListNewsCategories,
  serverListOwnerArticles,
  serverListPublishedArticles,
  serverUpdateArticle,
} from './news-backend';

export { BackendApiError };