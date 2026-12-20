import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { storefrontSettingsForPublish } from './publish-storefront-copy';
import { announcementTextForSite } from './storefront-settings';
import { buildSiteConfig } from '@/lib/site-config';

describe('publish storefront copy', () => {
  it('does not inject collection-only announcement at launch', () => {
    const settings = storefrontSettingsForPublish({
      companyName: 'Test Shop',
      commerce: { collectionEnabled: true, flatRateShippingZar: 0, paymentProviders: ['cash'] },
    });
    assert.deepEqual(settings, {});
  });

  it('announcement bar stays empty for collection-only until owner sets copy', () => {
    const config = buildSiteConfig({
      company: {
        id: '1',
        slug: 's',
        name: 'S',
        email: 'a@b.co',
        brand_color: '#000',
      },
      billingPlanId: 'free',
      commerce: { collectionEnabled: true, flatRateShippingZar: 0, paymentProviders: ['cash'] },
    });
    assert.equal(announcementTextForSite(config), '');
  });
});