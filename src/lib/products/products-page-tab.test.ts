import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseProductsPageTab, PRODUCTS_QUICK_ADD_HREF } from './products-page-tab';
import { STOREFRONT_OWNER_PRIMARY_NAV } from '@/lib/storefront/storefront-owner-nav';
import { STOREFRONT_OWNER_HEADER_AUTH_LINKS } from '@/lib/storefront/storefront-owner-account-menu';

describe('products page tabs', () => {
  it('maps quick-add alias to quick tab', () => {
    assert.equal(parseProductsPageTab('quick-add'), 'quick');
    assert.equal(parseProductsPageTab('quick'), 'quick');
    assert.equal(PRODUCTS_QUICK_ADD_HREF, '/products?tab=quick');
  });

  it('owner nav has Products but not Add product', () => {
    const labels = STOREFRONT_OWNER_PRIMARY_NAV.map((i) => i.label);
    assert.ok(labels.includes('Products'));
    assert.ok(!labels.includes('Add product'));
    assert.ok(!STOREFRONT_OWNER_PRIMARY_NAV.some((i) => i.href === '/products/new'));
    assert.ok(!STOREFRONT_OWNER_HEADER_AUTH_LINKS.some((i) => /new/.test(i.href)));
  });
});