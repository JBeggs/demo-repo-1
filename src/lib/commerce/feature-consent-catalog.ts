import type { AiPlanId } from '@/config/ai-allowances';

export const FEATURE_CONSENT_IDS = [
  'whatsapp_email_enquiries',
  'ai_assisted_edits',
  'online_card_checkout',
  'custom_domain',
  'newsletter_signup',
  'calcom_bookings',
  'courier_guy_shipping',
  'news_publisher_site',
  'storefront_contact_form',
  'storefront_about_page',
  'storefront_shipping_page',
  'storefront_returns_page',
  'storefront_faq_page',
  'storefront_privacy_page',
  'storefront_terms_page',
  'storefront_articles_promo',
  'storefront_community_band',
  'storefront_cookie_notice',
] as const;

export type FeatureConsentId = (typeof FEATURE_CONSENT_IDS)[number];

export const OWNER_FEATURE_CONSENT_LINKS = {
  upgrade: '/owner?tab=overview#owner-plan-upgrade',
  settingsCommerce: '/owner?tab=settings#owner-settings-commerce',
  settingsIntegrations: '/owner?tab=settings#owner-settings-integrations',
  settingsAnalytics: '/owner?tab=settings#owner-settings-analytics',
  leads: '/owner?tab=leads',
  editor: '/owner?tab=editor',
} as const;

export type FeatureConsentSetupHint = {
  text: string;
  ownerHref?: (typeof OWNER_FEATURE_CONSENT_LINKS)[keyof typeof OWNER_FEATURE_CONSENT_LINKS];
  ownerLinkLabel?: string;
};

export type FeatureConsentMeta = {
  id: FeatureConsentId;
  label: string;
  /** Plain-language benefit for owners (English — onboarding reuses via feature-consent-copy). */
  description: string;
  /** Shown in onboarding optional-extras prompts. */
  onboardingPlanNote: string;
  setupHint?: FeatureConsentSetupHint;
  minPlan: AiPlanId;
  commerceOnly?: boolean;
  newsOnly?: boolean;
};

export const FEATURE_CONSENT_CATALOG: FeatureConsentMeta[] = [
  {
    id: 'whatsapp_email_enquiries',
    label: 'WhatsApp & email enquiries',
    description:
      'Visitors add items to a cart and send you the order by WhatsApp or email at checkout instead of paying by card.',
    onboardingPlanNote: 'Included on Free.',
    setupHint: {
      text: 'Set the WhatsApp number and enquiry email customers should use (onboarding or Edit site).',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.editor,
      ownerLinkLabel: 'Edit site',
    },
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'ai_assisted_edits',
    label: 'AI-assisted site edits in your dashboard',
    description:
      'You can update copy, colours, products, and posts in plain language from your owner dashboard within your monthly AI allowance.',
    onboardingPlanNote: 'Available on every plan (limits vary).',
    setupHint: {
      text: 'Allowance resets each month — check usage on your dashboard.',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.upgrade,
      ownerLinkLabel: 'View plans',
    },
    minPlan: 'free',
  },
  {
    id: 'online_card_checkout',
    label: 'Online card checkout (Yoco)',
    description:
      'Customers pay by card at checkout. Set up and verify your own Yoco merchant account; our team connects it for you — you never paste secret keys in this dashboard.',
    onboardingPlanNote: 'Requires Start plan or higher.',
    setupHint: {
      text: 'Create and verify your own Yoco merchant account, then enable Yoco under Commerce & payments (or ask our team to connect keys).',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.settingsCommerce,
      ownerLinkLabel: 'Commerce & payments',
    },
    minPlan: 'start',
    commerceOnly: true,
  },
  {
    id: 'custom_domain',
    label: 'Custom domain (your own .co.za, etc.)',
    description:
      'Visitors open your shop at your own domain name instead of the free .vercel.app address.',
    onboardingPlanNote: 'Requires Start plan or higher.',
    setupHint: {
      text: 'Register a domain you control, then ask our team to help point DNS to your site after you upgrade.',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.upgrade,
      ownerLinkLabel: 'Upgrade plan',
    },
    minPlan: 'start',
  },
  {
    id: 'newsletter_signup',
    label: 'Newsletter sign-up in your storefront footer',
    description:
      'Visitors can leave their email in your footer to join your mailing list.',
    onboardingPlanNote: 'Included on every plan (opt-in at setup).',
    setupHint: {
      text: 'Pick the 3pillars backend under Integrations; new sign-ups also land in your Leads inbox when we capture them.',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.settingsIntegrations,
      ownerLinkLabel: 'Integrations',
    },
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'calcom_bookings',
    label: 'Cal.com booking embed on your contact page',
    description:
      'Visitors book a time with you from a calendar embedded on your contact page.',
    onboardingPlanNote: 'Requires Grow plan or higher.',
    setupHint: {
      text: 'Create a Cal.com account, copy your public booking link, and paste it under Integrations.',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.settingsIntegrations,
      ownerLinkLabel: 'Integrations',
    },
    minPlan: 'grow',
  },
  {
    id: 'courier_guy_shipping',
    label: 'Courier Guy live shipping quotes at checkout',
    description:
      'Shoppers see live Courier Guy shipping prices during checkout based on their address.',
    onboardingPlanNote: 'Requires Grow plan or higher.',
    setupHint: {
      text: 'Open a Courier Guy business account, then turn on live rates under Commerce & payments once our team enables API access.',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.settingsCommerce,
      ownerLinkLabel: 'Commerce & payments',
    },
    minPlan: 'grow',
    commerceOnly: true,
  },
  {
    id: 'news_publisher_site',
    label: 'Public news site (articles, categories, search)',
    description:
      'Readers browse published articles, sections, and search — a full local news experience.',
    onboardingPlanNote: 'News / newspaper plan.',
    setupHint: {
      text: 'Write and publish articles from Edit site or your article manager; this toggle controls the public news layout.',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.editor,
      ownerLinkLabel: 'Edit site',
    },
    minPlan: 'news',
    newsOnly: true,
  },
  {
    id: 'storefront_contact_form',
    label: 'Contact form on your storefront',
    description:
      'Visitors send you a message from a form on your site without opening WhatsApp or email first.',
    onboardingPlanNote: 'Included on Free.',
    setupHint: {
      text: 'Submitted messages appear in your Leads inbox.',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.leads,
      ownerLinkLabel: 'Leads inbox',
    },
    minPlan: 'free',
  },
  {
    id: 'storefront_about_page',
    label: 'About / Our Story page',
    description:
      'Adds an About page and can show an “Our Story” entry point on your home page.',
    onboardingPlanNote: 'Optional — skip if you do not need it.',
    setupHint: {
      text: 'Edit the About page copy under Edit site after you turn this on.',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.editor,
      ownerLinkLabel: 'Edit site',
    },
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_shipping_page',
    label: 'Shipping information page',
    description:
      'A /shipping page with starter wording you can edit — useful when you post orders to customers.',
    onboardingPlanNote: 'Optional — we do not invent couriers or SLAs.',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_returns_page',
    label: 'Returns & exchanges page',
    description:
      'A /returns page for your return policy so customers know what to expect.',
    onboardingPlanNote: 'Optional.',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_faq_page',
    label: 'FAQ page',
    description:
      'A short FAQ page on your storefront that you can expand over time.',
    onboardingPlanNote: 'Optional.',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_privacy_page',
    label: 'Privacy policy page',
    description:
      'A starter privacy page using your shop name and contact details for visitors.',
    onboardingPlanNote: 'Optional but common for online shops.',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_terms_page',
    label: 'Terms of service page',
    description:
      'A starter terms page you can review with your adviser before going live.',
    onboardingPlanNote: 'Optional.',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_articles_promo',
    label: 'Articles in navigation & home',
    description:
      'Shows Articles in your menu and a home shelf when you have published blog posts.',
    onboardingPlanNote: 'Optional — only useful if you write articles.',
    setupHint: {
      text: 'Publish posts under Edit site to populate the shelf.',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.editor,
      ownerLinkLabel: 'Edit site',
    },
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_community_band',
    label: '“Join our community” sign-up band on home',
    description:
      'A band on your home page inviting visitors to create a customer account on your shop.',
    onboardingPlanNote: 'Optional.',
    minPlan: 'free',
    commerceOnly: true,
  },
  {
    id: 'storefront_cookie_notice',
    label: 'Cookie notice banner',
    description:
      'A small banner explains cookies to visitors; we also show it when analytics that use cookies are on.',
    onboardingPlanNote: 'Optional unless analytics need it.',
    setupHint: {
      text: 'If you add Google Analytics or Vercel Analytics, keep this on so visitors know cookies may be used.',
      ownerHref: OWNER_FEATURE_CONSENT_LINKS.settingsAnalytics,
      ownerLinkLabel: 'Analytics',
    },
    minPlan: 'free',
  },
];