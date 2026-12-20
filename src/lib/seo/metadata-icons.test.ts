import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { mergeSiteMetadataWithIcons, siteIconsMetadata } from './metadata';
import type { SiteConfig } from '@/lib/site-config';

const baseConfig = {
  version: 1,
  configured: true,
  companyId: '00000000-0000-0000-0000-000000000001',
  companySlug: 'demo',
  billingPlanId: 'free',
  layout: 'modern',
  brandColor: '#2563EB',
  logoUrl: '/images/brand/logo.png',
  name: 'Demo Shop',
  description: 'Demo',
  contact: {},
  productRefs: [],
} as SiteConfig;

describe('site icons metadata', () => {
  it('returns icons and manifest when siteIcons and logo are set', () => {
    const config: SiteConfig = {
      ...baseConfig,
      siteIcons: {
        faviconUrl: '/images/brand/favicon.ico',
        iconUrl: '/images/brand/icon.png',
        appleTouchIconUrl: '/images/brand/apple-icon.png',
        icon192Url: '/images/brand/icon-192.png',
        icon512Url: '/images/brand/icon-512.png',
        manifestUrl: '/images/brand/site.webmanifest',
      },
    };
    const icons = siteIconsMetadata(config);
    assert.ok(Array.isArray(icons?.icon));
    assert.equal(icons?.apple?.[0]?.url, '/images/brand/apple-icon.png');
    const merged = mergeSiteMetadataWithIcons({ title: 'Demo' }, config);
    assert.equal(merged.manifest, '/images/brand/site.webmanifest');
  });

  it('keeps default metadata when no custom icons', () => {
    const merged = mergeSiteMetadataWithIcons({ title: 'Default' }, { ...baseConfig, logoUrl: '' });
    assert.equal(merged.icons, undefined);
    assert.equal(merged.manifest, undefined);
  });
});