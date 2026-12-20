import {
  STOREFRONT_OWNER_PRIMARY_NAV,
  type StorefrontOwnerNavId,
} from '@/lib/storefront/storefront-owner-nav';

/** Owner account dropdown/mobile links (subset of primary nav — excludes Back to store). */
export const STOREFRONT_OWNER_ACCOUNT_MENU = STOREFRONT_OWNER_PRIMARY_NAV.filter(
  (item) => item.id !== 'store'
).map((item) => ({ label: item.label, href: item.href }));

export const STOREFRONT_OWNER_ACCOUNT_MENU_HREFS = STOREFRONT_OWNER_ACCOUNT_MENU.map(
  (item) => item.href
);

/** Primary management hubs shown in the storefront main header for managers. */
const HEADER_AUTH_LINK_IDS: StorefrontOwnerNavId[] = [
  'dashboard',
  'editor',
  'products',
  'orders',
  'settings',
];

export const STOREFRONT_OWNER_HEADER_AUTH_LINKS = STOREFRONT_OWNER_PRIMARY_NAV.filter((item) =>
  HEADER_AUTH_LINK_IDS.includes(item.id)
).map((item) => ({ id: item.id, label: item.label, href: item.href }));