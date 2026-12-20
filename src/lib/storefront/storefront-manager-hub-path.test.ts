import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isStorefrontManagerHubPath } from './storefront-manager-hub-path';

describe('isStorefrontManagerHubPath', () => {
  it('matches owner and products settings hubs', () => {
    assert.equal(isStorefrontManagerHubPath('/owner'), true);
    assert.equal(isStorefrontManagerHubPath('/owner?tab=editor'), true);
    assert.equal(isStorefrontManagerHubPath('/products'), true);
    assert.equal(isStorefrontManagerHubPath('/products/edit/abc'), true);
    assert.equal(isStorefrontManagerHubPath('/settings'), true);
  });

  it('does not match customer storefront routes', () => {
    assert.equal(isStorefrontManagerHubPath('/'), false);
    assert.equal(isStorefrontManagerHubPath('/shop'), false);
    assert.equal(isStorefrontManagerHubPath('/shop/loaf'), false);
  });
});