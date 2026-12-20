import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { legacyBuilderProxyRedirectUrl } from './legacy-builder-proxy';
import { STOREFRONT_OWNER_ACCOUNT_MENU_HREFS } from './storefront-owner-account-menu';

describe('storefront owner account menu routes', () => {
  it('every menu href path is not redirected by legacy builder proxy', () => {
    for (const href of STOREFRONT_OWNER_ACCOUNT_MENU_HREFS) {
      const path = href.split('?')[0] || href;
      assert.equal(
        legacyBuilderProxyRedirectUrl(path),
        null,
        `expected ${href} to be reachable on tenant deploy (path ${path})`
      );
    }
  });
});