import { BUILTIN_STOREFRONT_AUTH } from '@/lib/storefront/builtin-storefront';
import { STOREFRONT_OWNER_PRIMARY_NAV } from '@/lib/storefront/storefront-owner-nav';

export type StorefrontRole = 'guest' | 'shopper' | 'manager';

/** User-facing storefront routes and where they are linked today (for audits/tests). */
export const STOREFRONT_USER_ROUTES: ReadonlyArray<{
  path: string;
  roles: StorefrontRole[];
  linkedFrom: string[];
  notes?: string;
}> = [
  { path: '/', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['site-nav-home', 'logo', 'owner-nav-store'] },
  { path: '/shop', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['site-nav-products'] },
  { path: '/shop/:slug', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['product-cards', 'category-shelves'] },
  { path: '/about', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['site-nav-about-optional'] },
  { path: '/contact', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['site-nav-contact', 'utility-bar'] },
  { path: '/blog', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['site-nav-articles-optional'] },
  { path: '/blog/:slug', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['article-lists'] },
  { path: '/articles', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['news-nav'] },
  { path: '/articles/:slug', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['article-lists'] },
  { path: '/search', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['news-nav'] },
  { path: '/category/:slug', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['news-nav-sections'] },
  { path: '/account', roles: ['shopper', 'manager'], linkedFrom: ['header-shopper-links', 'account-menu', 'footer'] },
  { path: '/account#orders', roles: ['shopper', 'manager'], linkedFrom: ['header-shopper-links', 'account-menu'] },
  { path: '/login', roles: ['guest'], linkedFrom: ['header-sign-in', 'account-guard-redirect', 'legacy-account-login-redirect'] },
  { path: '/account/signup', roles: ['guest'], linkedFrom: ['header-sign-up', 'login-page'] },
  { path: '/checkout', roles: ['guest', 'shopper', 'manager'], linkedFrom: ['cart-drawer'] },
  { path: '/checkout/success', roles: ['shopper', 'manager'], linkedFrom: ['checkout-flow'] },
  { path: '/owner', roles: ['manager'], linkedFrom: ['owner-primary-nav', 'header-dashboard'] },
  { path: '/owner?tab=overview', roles: ['manager'], linkedFrom: ['owner-primary-nav', 'header-dashboard', 'account-menu'] },
  { path: '/owner?tab=editor', roles: ['manager'], linkedFrom: ['owner-primary-nav', 'account-menu'] },
  { path: '/owner?tab=orders', roles: ['manager'], linkedFrom: ['owner-primary-nav', 'account-menu'] },
  { path: '/owner?tab=leads', roles: ['manager'], linkedFrom: ['owner-primary-nav', 'account-menu'] },
  { path: '/owner?tab=settings', roles: ['manager'], linkedFrom: ['owner-primary-nav', 'account-menu'] },
  { path: '/owner?tab=seo', roles: ['manager'], linkedFrom: ['owner-primary-nav', 'account-menu'] },
  { path: '/products', roles: ['manager'], linkedFrom: ['owner-primary-nav', 'account-menu'] },
  { path: '/products?tab=quick', roles: ['manager'], linkedFrom: ['products-quick-tab'] },
  { path: '/products/new', roles: ['manager'], linkedFrom: ['legacy-add-product-redirect'] },
  { path: '/products/edit/:id', roles: ['manager'], linkedFrom: ['owner-primary-nav', 'product-edit-link'] },
  { path: BUILTIN_STOREFRONT_AUTH.customerLogin, roles: ['guest'], linkedFrom: ['header-sign-in'] },
];

export const MANAGER_NAV_LINK_HREFS = STOREFRONT_OWNER_PRIMARY_NAV.map((item) => item.href);

export const SHOPPER_HEADER_LINK_HREFS = ['/account', '/account#orders'] as const;

export const GUEST_HEADER_LINK_HREFS = [
  BUILTIN_STOREFRONT_AUTH.customerLogin,
  BUILTIN_STOREFRONT_AUTH.customerSignup,
] as const;

export function managerRoutesRequiringNavLink(): string[] {
  return STOREFRONT_USER_ROUTES.filter((r) => r.roles.includes('manager')).map((r) => r.path);
}