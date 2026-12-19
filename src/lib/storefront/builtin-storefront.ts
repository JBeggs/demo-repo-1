/**
 * Auth and account URLs included on every configured storefront after onboarding publish.
 * Single-repo deploy: updating the app + redeploying activates these for existing site-config.json files.
 */
export const BUILTIN_STOREFRONT_AUTH = {
  customerLogin: '/login',
  customerSignup: '/account/signup',
  customerAccount: '/account',
  /** @deprecated Use customerLogin; retained for older links/tests. */
  ownerLogin: '/login?next=%2Fowner',
  checkoutLogin: '/login?next=/checkout',
} as const;