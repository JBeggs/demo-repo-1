import { buildSiteConfig, type SiteConfig } from '@/lib/site-config';

/** Minimal company payload matching what onboarding confirm passes into buildSiteConfig. */
export function freshOnboardingSiteConfig(overrides?: Partial<Parameters<typeof buildSiteConfig>[0]>): SiteConfig {
  const base = {
    company: {
      id: '11111111-1111-4111-8111-111111111111',
      slug: 'fresh-bakery-demo',
      name: 'Fresh Bakery Demo',
      email: 'hello@fresh-bakery.test',
      description: 'A demo store created by onboarding.',
      brand_color: '#2563EB',
    },
    layout: 'modern' as const,
    brandColor: '#2563EB',
    productRefs: [{ id: '22222222-2222-4222-8222-222222222222', slug: 'sourdough' }],
    tagline: 'Baked daily',
    about: 'We love bread.',
    deployId: 'deploy-test',
    ...overrides,
  };
  return buildSiteConfig(base);
}