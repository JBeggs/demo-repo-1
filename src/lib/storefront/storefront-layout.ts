/** Shared horizontal padding and max width for commerce storefront main content. */
export const STOREFRONT_MAIN_CLASS = 'mx-auto w-full max-w-6xl px-4';

export const STOREFRONT_MAIN_PADDED_CLASS = `${STOREFRONT_MAIN_CLASS} py-10`;

/** WCAG 2.2 target size (24px min height) for text links in storefront chrome. */
export const STOREFRONT_TAP_LINK_CLASS =
  'inline-flex min-h-6 items-center rounded px-0.5 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]';

export function productGridColumnClass(_productCount?: number): string {
  return 'grid w-full min-w-0 grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4';
}