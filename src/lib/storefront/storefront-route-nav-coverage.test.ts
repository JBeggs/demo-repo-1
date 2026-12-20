import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { legacyBuilderProxyRedirectUrl } from '@/lib/storefront/legacy-builder-proxy';
import {
  GUEST_HEADER_LINK_HREFS,
  MANAGER_NAV_LINK_HREFS,
  SHOPPER_HEADER_LINK_HREFS,
  STOREFRONT_USER_ROUTES,
  managerRoutesRequiringNavLink,
} from '@/lib/storefront/storefront-route-catalog';
function pathOnly(href: string): string {
  return href.split('?')[0].split('#')[0];
}

describe('storefront route nav coverage', () => {
  it('manager primary nav hrefs avoid proxy redirects', () => {
    for (const href of MANAGER_NAV_LINK_HREFS) {
      const path = pathOnly(href);
      assert.equal(
        legacyBuilderProxyRedirectUrl(path),
        null,
        `manager nav href ${href} must not be proxied`
      );
    }
  });

  it('header link hrefs for shoppers and guests avoid proxy redirects', () => {
    for (const href of [...SHOPPER_HEADER_LINK_HREFS, ...GUEST_HEADER_LINK_HREFS]) {
      const path = pathOnly(href);
      assert.equal(legacyBuilderProxyRedirectUrl(path), null);
    }
  });

  it('every manager route in the catalog has at least one linkedFrom entry', () => {
    for (const route of STOREFRONT_USER_ROUTES.filter((r) => r.roles.includes('manager'))) {
      assert.ok(route.linkedFrom.length > 0, `${route.path} must be linked from UI`);
    }
  });

  it('manager owner hub routes appear in primary nav hrefs', () => {
    const required = [
      '/owner?tab=overview',
      '/owner?tab=editor',
      '/owner?tab=orders',
      '/owner?tab=leads',
      '/owner?tab=settings',
      '/owner?tab=seo',
      '/products',
    ];
    for (const href of required) {
      assert.ok(MANAGER_NAV_LINK_HREFS.includes(href), `missing nav link ${href}`);
    }
    assert.ok(managerRoutesRequiringNavLink().length >= required.length);
  });
});