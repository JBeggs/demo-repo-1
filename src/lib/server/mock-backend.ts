import { randomUUID } from 'crypto';
import { BackendApiError } from './backend-api-error';
import type {
  CartLine,
  CheckoutPayload,
  ContactLead,
  StoreCart,
  StoreOrder,
} from '@/lib/store/cart-types';
import type { CompanyAiUsage } from './ai-usage-types';
import { DEFAULT_AI_PLAN_ID, type AiPlanId } from '@/config/ai-allowances';
import { type BillingInterval, planCheckoutPriceBreakdown } from '@/config/billing-checkout';
import { DOMAIN_SUPPLIER_PRICES_ZAR_PER_YEAR } from '@/config/domain-pricing';
import type {
  BillingPlanSnapshot,
  PlanCheckoutFailure,
  PlanCheckoutSuccess,
} from './billing-plan-backend';
import { mockPlanCheckoutRedirectUrl } from '@/lib/billing/plan-checkout-return-urls';

const mockCompany = {
  id: '00000000-0000-4000-8000-000000000101',
  slug: 'demo-bakery',
  name: 'Sunrise Bakery',
  email: 'hello@sunrisebakery.test',
  phone: '+27 21 555 0101',
  description: 'Fresh bread and pastries baked daily.',
  brand_color: '#D97706',
  logo_url: 'https://placehold.co/200x200/png?text=SB',
  address_street: '12 Main Road',
  address_city: 'Cape Town',
  address_country: 'ZA',
};

let mockProducts: {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: string;
  image: string;
  category: string;
  status: 'active';
  in_stock: boolean;
  featured: boolean;
}[] = [];

const mockCategories: { id: string; slug: string; name: string }[] = [];

let categoryId = '00000000-0000-4000-8000-000000000201';
const registeredEmails = new Set<string>();

let mockCart: StoreCart = {
  lines: [],
  subtotal: '0.00',
  shipping: '0.00',
  total: '0.00',
  currency: 'ZAR',
};

const mockGuestCarts = new Map<string, StoreCart>();
const mockCustomerProfiles = new Map<
  string,
  { first_name: string; last_name: string; phone: string }
>();
const mockCustomerAddresses = new Map<string, Array<Record<string, unknown>>>();

function mockGuestCartKey(token: string) {
  return token || 'default-guest';
}

function recomputeMockCart(lines: CartLine[]): StoreCart {
  const sub = lines.reduce((acc, l) => acc + parseFloat(l.price) * l.quantity, 0);
  return {
    lines,
    subtotal: sub.toFixed(2),
    shipping: '0.00',
    total: sub.toFixed(2),
    currency: 'ZAR',
  };
}

function mockCartForToken(token: string): StoreCart {
  const key = mockGuestCartKey(token);
  if (!mockGuestCarts.has(key)) {
    mockGuestCarts.set(key, recomputeMockCart([]));
  }
  return mockGuestCarts.get(key)!;
}

function mockSetCartForToken(token: string, cart: StoreCart) {
  mockGuestCarts.set(mockGuestCartKey(token), cart);
  mockCart = cart;
}

let mockOrders: StoreOrder[] = [];
let mockLeads: ContactLead[] = [];
let mockAiUsage: Record<string, CompanyAiUsage> = {};
const mockBillingPlanByCompany = new Map<string, BillingPlanSnapshot>();

function defaultBillingPlan(): BillingPlanSnapshot {
  return {
    plan_id: null,
    interval: null,
    paid_until: null,
    pending_checkout: null,
  };
}

function mockBillingGet(companyId: string): BillingPlanSnapshot {
  return mockBillingPlanByCompany.get(companyId) ?? defaultBillingPlan();
}

function mockBillingApplyPending(companyId: string) {
  const state = mockBillingGet(companyId);
  const pending = state.pending_checkout;
  if (!pending) return;
  const paidUntil = new Date();
  if (pending.interval === 'annual') {
    paidUntil.setUTCFullYear(paidUntil.getUTCFullYear() + 1);
  } else {
    paidUntil.setUTCMonth(paidUntil.getUTCMonth() + 1);
  }
  const next: BillingPlanSnapshot = {
    plan_id: pending.plan_id,
    interval: pending.interval,
    paid_until: paidUntil.toISOString(),
    pending_checkout: null,
  };
  mockBillingPlanByCompany.set(companyId, next);
  mockBackend.aiUsageSeed(companyId, { planId: pending.plan_id });
}
const mockSiteSettingsByCompany = new Map<
  string,
  { id: string; key: string; value: string; type: string }[]
>();

function ensureMockStorefrontCatalog() {
  if (!mockApiEnabled() || mockProducts.length > 0) return;
  const placeholderCatalog = process.env.E2E_PLACEHOLDER_SITE === '1';
  const productImage = placeholderCatalog
    ? ''
    : 'https://placehold.co/600x600/1f2633/a9b6c8/png?text=Sourdough';
  const secondImage = placeholderCatalog
    ? ''
    : 'https://placehold.co/600x600/1f2633/a9b6c8/png?text=Croissant';
  mockProducts.push(
    {
      id: '00000000-0000-4000-8000-000000000301',
      slug: 'sourdough-loaf',
      name: 'Sourdough Loaf',
      description: 'Fresh daily loaf.',
      price: '45.00',
      image: productImage,
      category: 'shop',
      status: 'active',
      in_stock: true,
      featured: true,
    },
    {
      id: '00000000-0000-4000-8000-000000000302',
      slug: 'butter-croissant',
      name: 'Butter Croissant',
      description: 'Flaky, buttery classic.',
      price: '28.00',
      image: secondImage,
      category: 'shop',
      status: 'active',
      in_stock: true,
      featured: false,
    }
  );
}

type MockCustomer = {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  isStoreOwner: boolean;
};

const mockCustomers = new Map<string, MockCustomer>();
const mockCustomerTokens = new Map<string, string>();

export function mockApiEnabled(): boolean {
  return process.env.MOCK_API === 'true' || process.env.NEXT_PUBLIC_MOCK_API === 'true';
}

function ensureMockE2EStoreOwner() {
  if (!mockApiEnabled()) return;
  const email = 'owner@sunrise.test';
  if ([...mockCustomers.values()].some((c) => c.email === email)) return;
  mockCustomers.set('e2e-owner', {
    id: 'e2e-owner',
    email,
    password: 'OwnerPass1!',
    firstName: 'E2E',
    lastName: 'Owner',
    phone: '+27000000001',
    isStoreOwner: true,
  });
}

function scenario(): string {
  return process.env.MOCK_AUTH_SCENARIO || 'happy';
}

export const MOCK_SUPERUSER_EMAIL = 'superuser@sunrise.test';

export function isMockSuperuserEmail(email: string): boolean {
  return email.trim().toLowerCase() === MOCK_SUPERUSER_EMAIL;
}

/** Existing tenant the platform superuser belongs to (member, not owner) — unchanged by launch. */
export const mockSuperuserMemberCompany = {
  id: '8ed3d1ba-10a8-4646-ae18-880935f0ce96',
  slug: 'happy-hen-poultry',
  name: 'Happy Hen Poultry Farm',
  email: 'farm@happy-hen.test',
};

export const mockBackend = {
  async register(input?: { email?: string }) {
    const email = input?.email || 'owner@example.com';
    if (
      scenario() === 'duplicate' ||
      scenario() === 'wrong_password_existing' ||
      registeredEmails.has(email)
    ) {
      throw new BackendApiError({
        status: 400,
        code: 'registration_failed',
        userMessage: 'Username already exists',
      });
    }
    if (scenario() === 'pending_approval') {
      registeredEmails.add(email);
      return {
        message: 'Registered (mock) — pending approval',
        user: { id: 1, email, is_owner: true },
        company: mockCompany,
        email_verification_required: false,
        pending_approval: true,
      };
    }
    if (scenario() === 'verify_required') {
      registeredEmails.add(email);
      return {
        message: 'Registered (mock) — verify email',
        user: { id: 1, email, is_owner: true },
        company: mockCompany,
        email_verification_required: true,
        pending_approval: false,
      };
    }
    registeredEmails.add(email);
    const autoApprove = Boolean(process.env.SITE_BUILDER_REGISTRATION_SECRET);
    const access = autoApprove ? 'mock-access' : undefined;
    return {
      message: 'Registered (mock)',
      user: { id: 1, email, is_owner: true },
      company: mockCompany,
      email_verification_required: !autoApprove,
      pending_approval: false,
      access,
      refresh: autoApprove ? 'mock-refresh' : undefined,
      ...(access ? { tokens: { access, refresh: 'mock-refresh' } } : {}),
    };
  },
  checkRegistrationEmail(email: string) {
    if (isMockSuperuserEmail(email)) {
      return { registered: true, status: 'existing' };
    }
    if (
      registeredEmails.has(email) ||
      scenario() === 'wrong_password_existing' ||
      scenario() === 'duplicate'
    ) {
      return { registered: true, status: 'existing_can_link' };
    }
    return { registered: false, status: 'available' };
  },
  async login(email: string) {
    if (isMockSuperuserEmail(email)) {
      return {
        access: 'mock-superuser',
        refresh: 'mock-refresh',
        user: { id: 2, email, is_superuser: true, is_staff: true },
        company: {
          id: mockSuperuserMemberCompany.id,
          slug: mockSuperuserMemberCompany.slug,
        },
      };
    }
    const siteBuilderLaunch = Boolean(process.env.SITE_BUILDER_REGISTRATION_SECRET);
    if (
      !siteBuilderLaunch &&
      (scenario() === 'verify_required' || registeredEmails.has(email))
    ) {
      throw new BackendApiError({
        status: 403,
        code: 'email_not_verified',
        userMessage: 'Please verify your email before signing in.',
      });
    }
    if (scenario() === 'wrong_password' || scenario() === 'wrong_password_existing') {
      throw new BackendApiError({
        status: 401,
        code: 'invalid_credentials',
        userMessage: 'Invalid username or password',
      });
    }
    return {
      access: 'mock-access',
      refresh: 'mock-refresh',
      user: { id: 1, email, is_owner: true },
      company: { id: mockCompany.id, slug: mockCompany.slug },
    };
  },
  async socialProviders() {
    if (process.env.MOCK_SOCIAL_AUTH === '0') return { providers: [] as const };
    return {
      providers: [
        {
          id: 'google' as const,
          name: 'Google',
          authorize_url: 'https://accounts.google.com/o/oauth2/v2/auth',
          client_id: 'mock-google-client',
          scope: 'openid email profile',
        },
        {
          id: 'microsoft' as const,
          name: 'Microsoft',
          authorize_url: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
          client_id: 'mock-microsoft-client',
          scope: 'openid email profile',
        },
      ],
    };
  },
  async socialVerify(input: {
    provider: string;
    code: string;
    email?: string;
    first_name?: string;
    last_name?: string;
  }) {
    const email = input.email?.trim() || 'social.owner@gmail.com';
    const registered = this.checkRegistrationEmail(email).registered;
    return {
      provider: input.provider,
      email,
      email_verified: true,
      first_name: input.first_name?.trim() || 'Sam',
      last_name: input.last_name?.trim() || 'Social',
      email_exists: registered,
      social_proof_token: `mock-proof-${input.provider}-${input.code}`,
    };
  },
  async socialLogin(socialProofToken: string) {
    const email = socialProofToken.includes('social.owner')
      ? 'social.owner@gmail.com'
      : 'owner@example.com';
    return this.login(email);
  },
  async socialRegister(input: {
    social_proof_token: string;
    email: string;
    firstName?: string;
    lastName?: string;
    companyName: string;
    companyEmail?: string;
  }) {
    const reg = await this.register({ email: input.email });
    if ('access' in reg && reg.access) return reg;
    return {
      ...reg,
      access: 'mock-access',
      refresh: 'mock-refresh',
      tokens: { access: 'mock-access', refresh: 'mock-refresh' },
    };
  },
  launchTenant(
    accessToken: string,
    body: { company_name: string; company_email: string },
    siteBuilderSecret: string | undefined
  ) {
    const expected = process.env.SITE_BUILDER_REGISTRATION_SECRET?.trim();
    if (!expected || siteBuilderSecret?.trim() !== expected) {
      throw new BackendApiError({
        status: 403,
        code: 'forbidden',
        userMessage: 'Site builder secret required',
      });
    }
    if (accessToken !== 'mock-superuser') {
      throw new BackendApiError({
        status: 403,
        code: 'forbidden',
        userMessage: 'Only platform superusers can launch tenants',
      });
    }
    mockCompany.name = body.company_name.trim() || mockCompany.name;
    mockCompany.email = body.company_email.trim() || mockCompany.email;
    return {
      message: 'Tenant launched (mock)',
      account_created: false,
      account_linked: false,
      tenant_launched: true,
      user: {
        id: 2,
        email: MOCK_SUPERUSER_EMAIL,
        is_superuser: true,
        is_staff: true,
      },
      company: {
        id: mockCompany.id,
        name: mockCompany.name,
        slug: mockCompany.slug,
        email: mockCompany.email,
        phone: mockCompany.phone,
        logo: mockCompany.logo_url,
        status: 'active' as const,
        is_owner: false,
      },
    };
  },
  companyCurrent(accessToken: string, companyId?: string | null) {
    const tenantId = companyId?.trim();
    if (!tenantId) {
      throw new BackendApiError({
        status: 400,
        code: 'COMPANY_CONTEXT_REQUIRED',
        userMessage: 'Company context is required',
      });
    }
    if (accessToken === 'mock-superuser') {
      return {
        email: MOCK_SUPERUSER_EMAIL,
        user: {
          email: MOCK_SUPERUSER_EMAIL,
          is_superuser: true,
          is_staff: true,
        },
      };
    }
    if (accessToken === 'mock-access') {
      if (tenantId !== mockCompany.id) {
        throw new BackendApiError({
          status: 404,
          code: 'not_found',
          userMessage: 'Company not found',
        });
      }
      return {
        email: mockCompany.email,
        is_owner: true,
        user: {
          email: mockCompany.email,
          is_superuser: false,
          is_staff: false,
          is_owner: true,
        },
      };
    }
    throw new BackendApiError({
      status: 401,
      code: 'unauthorized',
      userMessage: 'Unauthorized',
    });
  },
  listCompanies(accessToken: string) {
    if (accessToken !== 'mock-superuser') {
      throw new BackendApiError({
        status: 403,
        code: 'forbidden',
        userMessage: 'Forbidden',
      });
    }
    return { results: [mockCompany] };
  },
  async getCompany(companyId?: string) {
    if (companyId === mockSuperuserMemberCompany.id) {
      return {
        id: mockSuperuserMemberCompany.id,
        slug: mockSuperuserMemberCompany.slug,
        name: mockSuperuserMemberCompany.name,
        email: mockSuperuserMemberCompany.email,
        phone: mockCompany.phone,
        description: 'Member tenant (not modified by site-builder onboarding launch).',
        brand_color: mockCompany.brand_color,
        logo_url: mockCompany.logo_url,
        address_street: mockCompany.address_street,
        address_city: mockCompany.address_city,
        address_country: mockCompany.address_country,
      };
    }
    if (companyId && companyId !== mockCompany.id) {
      throw new BackendApiError({
        status: 404,
        code: 'not_found',
        userMessage: 'Company not found',
      });
    }
    return mockCompany;
  },
  async patchCompany(patch: Record<string, unknown>) {
    Object.assign(mockCompany, patch);
    return mockCompany;
  },
  async createCategory(name: string, slug?: string) {
    categoryId = randomUUID();
    const normalizedSlug = (slug || name).toLowerCase().replace(/\s+/g, '-');
    return { id: categoryId, slug: normalizedSlug, name };
  },
  async getOrCreateCategoryBySlug(slug: string, name: string) {
    const normalized = slug.toLowerCase();
    const existing = mockCategories.find((c) => c.slug === normalized);
    if (existing) return existing;
    const created = {
      id: randomUUID(),
      slug: normalized,
      name: name.trim() || normalized,
    };
    mockCategories.push(created);
    categoryId = created.id;
    return created;
  },
  async patchProduct(
    productId: string,
    patch: Partial<{ name: string; description: string; price: string; image: string; images: string[] }>
  ) {
    const product = mockProducts.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found');
    Object.assign(product, patch);
    return product;
  },
  async createProduct(data: {
    name: string;
    description: string;
    price: string;
    image?: string;
    images?: string[];
    category: string;
  }) {
    const id = randomUUID();
    const primary = (data.image || data.images?.[0] || '').trim();
    const images = data.images?.length ? data.images : primary ? [primary] : [];
    const product = {
      id,
      slug: data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: data.name,
      description: data.description,
      price: data.price,
      image: primary || '',
      images,
      category: data.category,
      status: 'active' as const,
      in_stock: true,
      featured: false,
    };
    mockProducts.push(product);
    return product;
  },
  async publicProducts(slug: string) {
    if (slug !== mockCompany.slug) return [];
    ensureMockStorefrontCatalog();
    return mockProducts;
  },

  listOwnerProducts() {
    ensureMockStorefrontCatalog();
    return mockProducts.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      price: p.price,
      image: p.image,
      images: (p as { images?: string[] }).images ?? [p.image],
      category: p.category,
      status: p.status,
      in_stock: p.in_stock,
      stock_quantity: 10,
    }));
  },

  listOwnerCategories() {
    ensureMockStorefrontCatalog();
    return [{ id: categoryId, slug: 'shop', name: 'Shop', description: '' }];
  },

  deleteProduct(productId: string) {
    mockProducts = mockProducts.filter((p) => p.id !== productId);
  },

  clearAllProducts() {
    mockProducts = [];
  },
  async publicCategories(slug: string) {
    if (slug !== mockCompany.slug) return [];
    return [{ id: categoryId, slug: 'shop', name: 'Shop' }];
  },
  articles: [] as {
    id: string;
    slug: string;
    title: string;
    excerpt?: string;
    content: string;
    status: string;
  }[],

  async createArticle(body: {
    title: string;
    content: string;
    excerpt?: string;
    status: string;
  }) {
    const row = {
      id: randomUUID(),
      slug: body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: body.title,
      excerpt: body.excerpt,
      content: body.content,
      status: body.status,
    };
    this.articles.push(row);
    return row;
  },

  listArticles() {
    return this.articles.filter((a) => a.status === 'published');
  },

  resetForTests() {
    mockProducts = [];
    registeredEmails.clear();
    this.articles = [];
    mockCart = { lines: [], subtotal: '0.00', shipping: '0.00', total: '0.00', currency: 'ZAR' };
    mockGuestCarts.clear();
    mockCustomerProfiles.clear();
    mockCustomerAddresses.clear();
    mockOrders = [];
    mockLeads = [];
    mockAiUsage = {};
    mockBillingPlanByCompany.clear();
  },

  aiUsageStore() {
    return mockAiUsage;
  },

  aiUsageReplace(data: Record<string, CompanyAiUsage>) {
    mockAiUsage = data;
  },

  /** QA / screenshots */
  aiUsageSeed(companyId: string, patch: Partial<CompanyAiUsage>) {
    const periodKey = `${new Date().getUTCFullYear()}-${String(new Date().getUTCMonth() + 1).padStart(2, '0')}`;
    const prev = mockAiUsage[companyId];
    mockAiUsage[companyId] = {
      companyId,
      planId: prev?.planId ?? DEFAULT_AI_PLAN_ID,
      periodKey: prev?.periodKey ?? periodKey,
      monthlyUsed: prev?.monthlyUsed ?? 0,
      creditBalance: prev?.creditBalance ?? 0,
      ...patch,
    };
    return mockAiUsage[companyId];
  },

  storeGetCart() {
    return mockCart;
  },

  storeSetCart(cart: StoreCart) {
    mockCart = cart;
    return mockCart;
  },

  storefrontCreateGuestSession() {
    const token = `mock-guest-${randomUUID()}`;
    mockSetCartForToken(token, recomputeMockCart([]));
    return token;
  },

  storefrontGetCart(token: string) {
    return mockCartForToken(token);
  },

  storefrontClearCart(token: string) {
    const empty = recomputeMockCart([]);
    mockSetCartForToken(token, empty);
    return empty;
  },

  storefrontAddItem(token: string, productId: string, quantity: number) {
    ensureMockStorefrontCatalog();
    const product = mockProducts.find((p) => p.id === productId);
    if (!product) throw new Error('Product not found');
    const cart = mockCartForToken(token);
    const existing = cart.lines.find((l) => l.productId === productId);
    const lines = existing
      ? cart.lines.map((l) =>
          l.productId === productId ? { ...l, quantity: l.quantity + quantity } : l
        )
      : [
          ...cart.lines,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            image: product.image,
            price: product.price,
            quantity,
          },
        ];
    const next = recomputeMockCart(lines);
    mockSetCartForToken(token, next);
    return next;
  },

  storefrontUpdateItem(token: string, productId: string, quantity: number) {
    const cart = mockCartForToken(token);
    const lines =
      quantity <= 0
        ? cart.lines.filter((l) => l.productId !== productId)
        : cart.lines.map((l) => (l.productId === productId ? { ...l, quantity } : l));
    const next = recomputeMockCart(lines);
    mockSetCartForToken(token, next);
    return next;
  },

  storefrontRemoveItem(token: string, productId: string) {
    return this.storefrontUpdateItem(token, productId, 0);
  },

  storefrontShippingQuote() {
    return { shipping: '89.00' };
  },

  storefrontCreateFromCart(
    body: {
      customer: { firstName: string; lastName: string; email: string; phone: string };
      payment_method: string;
      delivery_method: string;
    },
    ctx: { guestCartToken?: string; accessToken?: string }
  ) {
    const cart = mockCartForToken(ctx.guestCartToken || '');
    if (cart.lines.length === 0) {
      throw new BackendApiError({
        status: 400,
        code: 'CART_EMPTY',
        userMessage: 'Your cart is empty.',
      });
    }
    const id = randomUUID();
    const row = {
      id,
      order_number: `MOCK-${1000 + mockOrders.length + 1}`,
      status: body.payment_method === 'cash' ? 'paid' : 'pending',
      payment_status: body.payment_method === 'cash' ? 'completed' : 'pending',
      total: cart.total,
      customer_email: body.customer.email,
      created_at: new Date().toISOString(),
    };
    mockOrders.unshift({
      id,
      orderNumber: row.order_number,
      status: row.status,
      paymentStatus: row.payment_status,
      paymentMethod: body.payment_method as StoreOrder['paymentMethod'],
      total: row.total,
      customerEmail: body.customer.email,
      customerName: `${body.customer.firstName} ${body.customer.lastName}`,
      createdAt: row.created_at,
      deliveryMethod: body.delivery_method === 'collect' ? 'collect' : 'standard',
    });
    mockSetCartForToken(ctx.guestCartToken || '', recomputeMockCart([]));
    return row;
  },

  storefrontYocoCheckout(orderId: string) {
    return `https://c.yoco.com/checkout/mock/${orderId}`;
  },

  storefrontPayfastCheckout(
    orderId: string,
    urls: { return_url: string; cancel_url: string }
  ) {
    void urls;
    const order = mockOrders.find((o) => o.id === orderId);
    return {
      action_url: process.env.NEXT_PUBLIC_PAYFAST_URL || 'https://sandbox.payfast.co.za/eng/process',
      fields: {
        merchant_id: process.env.PAYFAST_MERCHANT_ID || '10000100',
        merchant_key: process.env.PAYFAST_MERCHANT_KEY || '46f0cd694581a',
        amount: order?.total || '10.00',
        item_name: `Mock order ${order?.orderNumber || orderId}`,
        return_url: urls.return_url,
        cancel_url: urls.cancel_url,
        m_payment_id: orderId,
        email_address: order?.customerEmail || 'test@example.com',
        name_first: 'Test',
        name_last: 'User',
        signature: 'mock-signature',
      },
    };
  },

  customerProfileGet(accessToken: string) {
    const customerId = mockCustomerTokens.get(accessToken);
    if (!customerId) throw new Error('Unauthorized');
    const customer = mockCustomers.get(customerId);
    if (!customer) throw new Error('Unauthorized');
    const profile = mockCustomerProfiles.get(customerId) || {
      first_name: customer.firstName,
      last_name: customer.lastName,
      phone: customer.phone,
    };
    return profile;
  },

  customerProfilePatch(
    accessToken: string,
    patch: { first_name?: string; last_name?: string; phone?: string }
  ) {
    const customerId = mockCustomerTokens.get(accessToken);
    if (!customerId) throw new Error('Unauthorized');
    const prev = this.customerProfileGet(accessToken);
    const next = { ...prev, ...patch };
    mockCustomerProfiles.set(customerId, next);
    const customer = mockCustomers.get(customerId);
    if (customer) {
      if (patch.first_name) customer.firstName = patch.first_name;
      if (patch.last_name) customer.lastName = patch.last_name;
      if (patch.phone) customer.phone = patch.phone;
    }
    return next;
  },

  customerAddressesList(accessToken: string) {
    const customerId = mockCustomerTokens.get(accessToken);
    if (!customerId) return [];
    return mockCustomerAddresses.get(customerId) || [];
  },

  customerAddressCreate(accessToken: string, body: Record<string, unknown>) {
    const customerId = mockCustomerTokens.get(accessToken);
    if (!customerId) throw new Error('Unauthorized');
    const list = mockCustomerAddresses.get(customerId) || [];
    const row = { id: randomUUID(), ...body };
    if (body.is_default) {
      list.forEach((a) => {
        a.is_default = false;
      });
    }
    list.push(row);
    mockCustomerAddresses.set(customerId, list);
    return row;
  },

  customerAddressUpdate(accessToken: string, id: string, body: Record<string, unknown>) {
    const customerId = mockCustomerTokens.get(accessToken);
    if (!customerId) throw new Error('Unauthorized');
    const list = mockCustomerAddresses.get(customerId) || [];
    const idx = list.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error('Not found');
    if (body.is_default) list.forEach((a) => { a.is_default = false; });
    list[idx] = { ...list[idx], ...body };
    return list[idx];
  },

  customerAddressDelete(accessToken: string, id: string) {
    const customerId = mockCustomerTokens.get(accessToken);
    if (!customerId) throw new Error('Unauthorized');
    const list = (mockCustomerAddresses.get(customerId) || []).filter((a) => a.id !== id);
    mockCustomerAddresses.set(customerId, list);
  },

  customerRegister(input: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
    companyId: string;
    companySlug: string;
  }) {
    const existing = [...mockCustomers.values()].find((c) => c.email === input.email);
    if (existing && existing.password !== input.password) {
      throw new Error('Incorrect password for existing account');
    }
    const customer =
      existing ||
      ({
        id: randomUUID(),
        email: input.email,
        password: input.password,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        isStoreOwner: false,
      } satisfies MockCustomer);
    if (!existing) mockCustomers.set(customer.id, customer);
    const access = `mock-customer-${customer.id}`;
    const refresh = `mock-customer-refresh-${customer.id}`;
    mockCustomerTokens.set(access, customer.id);
    return {
      access,
      refresh,
      companyId: input.companyId,
      companySlug: input.companySlug,
      profile: {
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
        isStoreOwner: customer.isStoreOwner,
        canManageSite: customer.isStoreOwner,
      },
    };
  },

  customerLogin(input: {
    email: string;
    password: string;
    companyId: string;
    companySlug: string;
  }) {
    ensureMockE2EStoreOwner();
    const customer = [...mockCustomers.values()].find((c) => c.email === input.email);
    if (!customer || customer.password !== input.password) {
      throw new Error('Invalid email or password');
    }
    const access = `mock-customer-${customer.id}`;
    const refresh = `mock-customer-refresh-${customer.id}`;
    mockCustomerTokens.set(access, customer.id);
    return {
      access,
      refresh,
      companyId: input.companyId,
      companySlug: input.companySlug,
      profile: {
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
        isStoreOwner: customer.isStoreOwner,
        canManageSite: customer.isStoreOwner,
      },
    };
  },

  customerOrders(accessToken: string) {
    const customerId = mockCustomerTokens.get(accessToken);
    if (!customerId) return [];
    const customer = mockCustomers.get(customerId);
    if (!customer) return [];
    return mockOrders.filter((o) => o.customerEmail === customer.email);
  },

  storeCreateOrder(input: CheckoutPayload & { cart: StoreCart; shippingZar: number; customerUserId?: string }) {
    const id = randomUUID();
    const order: StoreOrder = {
      id,
      orderNumber: `MOCK-${1000 + mockOrders.length + 1}`,
      status: input.paymentMethod === 'cash' ? 'paid' : 'pending',
      paymentStatus: input.paymentMethod === 'cash' ? 'completed' : 'pending',
      paymentMethod: input.paymentMethod,
      total: input.cart.total,
      customerEmail: input.customer.email,
      customerName: `${input.customer.firstName} ${input.customer.lastName}`,
      createdAt: new Date().toISOString(),
      deliveryMethod: input.deliveryMethod,
    };
    mockOrders.unshift(order);
    const result: {
      order: StoreOrder;
      yocoCheckoutUrl?: string;
      payfastForm?: Record<string, string>;
    } = { order };
    if (input.paymentMethod === 'yoco') {
      result.yocoCheckoutUrl = `https://c.yoco.com/checkout/mock/${order.id}`;
    }
    if (input.paymentMethod === 'payfast') {
      result.payfastForm = {
        merchant_id: process.env.PAYFAST_MERCHANT_ID || '10000100',
        merchant_key: process.env.PAYFAST_MERCHANT_KEY || '46f0cd694581a',
        amount: order.total,
        item_name: `Mock order ${order.orderNumber}`,
        return_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/checkout/success`,
        notify_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/store/payfast/notify`,
        m_payment_id: order.id,
        email_address: order.customerEmail,
        name_first: input.customer.firstName,
        name_last: input.customer.lastName,
        signature: 'mock-signature',
      };
    }
    mockCart = { lines: [], subtotal: '0.00', shipping: '0.00', total: '0.00', currency: 'ZAR' };
    return result;
  },

  storeListOrders() {
    return mockOrders;
  },

  storeMarkOrderPaid(orderId: string) {
    const order = mockOrders.find((o) => o.id === orderId);
    if (order) {
      order.status = 'paid';
      order.paymentStatus = 'completed';
    }
  },

  storeSubmitContact(payload: Record<string, string>) {
    const id = randomUUID();
    mockLeads.unshift({
      id,
      createdAt: new Date().toISOString(),
      payload,
      source: 'site-builder',
    });
    return { id };
  },

  storeListLeads() {
    return mockLeads;
  },

  storeNewsletterSubscribe(email: string) {
    if (!registeredEmails.has(email)) registeredEmails.add(email);
  },

  storeAnalyticsStats() {
    return {
      visits7d: 128,
      orders7d: mockOrders.filter((o) => Date.now() - Date.parse(o.createdAt) < 7 * 86400000)
        .length,
      leads7d: mockLeads.length,
    };
  },

  listSiteSettings(companyId: string, key: string) {
    return (mockSiteSettingsByCompany.get(companyId) || []).filter((row) => row.key === key);
  },

  billingPlanGet(companyId: string, checkoutId?: string): BillingPlanSnapshot {
    if (
      checkoutId &&
      mockBillingGet(companyId).pending_checkout?.checkout_id === checkoutId
    ) {
      mockBillingApplyPending(companyId);
    }
    return { ...mockBillingGet(companyId) };
  },

  billingPlanCheckout(
    companyId: string,
    body: {
      plan_id: AiPlanId;
      interval: BillingInterval;
      domain?: { domain: string; tld: string };
      success_url?: string;
      cancel_url?: string;
    }
  ): PlanCheckoutSuccess | PlanCheckoutFailure {
    if (body.domain?.tld && !(body.domain.tld in DOMAIN_SUPPLIER_PRICES_ZAR_PER_YEAR)) {
      return {
        ok: false,
        status: 400,
        error: `Unsupported domain TLD ".${body.domain.tld}".`,
      };
    }
    const checkout_id = randomUUID();
    const template =
      body.success_url?.trim() ||
      `${process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3010'}/owner?billing_return=1&checkout_id={CHECKOUT_ID}`;
    const withCheckout = mockPlanCheckoutRedirectUrl(template, checkout_id);
    const prev = mockBillingGet(companyId);
    mockBillingPlanByCompany.set(companyId, {
      ...prev,
      pending_checkout: {
        plan_id: body.plan_id,
        interval: body.interval,
        checkout_id,
      },
    });
    const quote = planCheckoutPriceBreakdown(body.plan_id, body.interval);
    return {
      ok: true,
      redirect_url: withCheckout,
      checkout_id,
      plan_amount_zar: quote.plan_recurring_zar,
      setup_fee_zar: quote.setup_fee_zar,
      setup_fee_already_paid: false,
    };
  },

  upsertSiteSettingJson(companyId: string, key: string, value: unknown) {
    const rows = mockSiteSettingsByCompany.get(companyId) || [];
    const existing = rows.find((r) => r.key === key);
    const serialized = JSON.stringify(value);
    if (existing) {
      existing.value = serialized;
    } else {
      rows.push({ id: randomUUID(), key, value: serialized, type: 'json' });
    }
    mockSiteSettingsByCompany.set(companyId, rows);
  },
};