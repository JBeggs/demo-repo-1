import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  legacyBuilderProxyRedirectUrl,
  pathnameBlockedByLegacyBuilderProxy,
} from './legacy-builder-proxy';
import {
  storefrontManagerReturnPath,
  storefrontPostAuthDestination,
} from './storefront-post-auth';

describe('legacyBuilderProxyRedirectUrl', () => {
  it('sends dashboard to owner hub', () => {
    assert.equal(legacyBuilderProxyRedirectUrl('/dashboard'), '/owner');
    assert.equal(legacyBuilderProxyRedirectUrl('/dashboard/stats'), '/owner');
  });

  it('sends settings to owner settings tab', () => {
    assert.equal(legacyBuilderProxyRedirectUrl('/settings'), '/owner?tab=settings');
  });

  it('sends other legacy builder routes home', () => {
    assert.equal(legacyBuilderProxyRedirectUrl('/wizard'), '/');
    assert.equal(legacyBuilderProxyRedirectUrl('/composer'), '/');
    assert.equal(legacyBuilderProxyRedirectUrl('/calendar'), '/');
    assert.equal(legacyBuilderProxyRedirectUrl('/preview'), '/');
  });

  it('does not remap owner, products, or login', () => {
    assert.equal(legacyBuilderProxyRedirectUrl('/owner'), null);
    assert.equal(legacyBuilderProxyRedirectUrl('/products'), null);
    assert.equal(legacyBuilderProxyRedirectUrl('/login'), null);
  });
});

describe('storefrontManagerReturnPath', () => {
  it('maps legacy builder paths to owner destinations', () => {
    assert.equal(storefrontManagerReturnPath('/dashboard'), '/owner');
    assert.equal(storefrontManagerReturnPath('/settings'), '/owner?tab=settings');
    assert.equal(storefrontManagerReturnPath('/wizard'), '/owner');
    assert.equal(storefrontManagerReturnPath(null), '/owner');
    assert.equal(storefrontManagerReturnPath('/login'), '/owner');
  });

  it('keeps safe next paths', () => {
    assert.equal(storefrontManagerReturnPath('/owner'), '/owner');
    assert.equal(storefrontManagerReturnPath('/owner?tab=orders'), '/owner?tab=orders');
    assert.equal(storefrontManagerReturnPath('/products'), '/products');
  });
});

describe('pathnameBlockedByLegacyBuilderProxy', () => {
  it('blocks legacy prefixes', () => {
    assert.equal(pathnameBlockedByLegacyBuilderProxy('/dashboard'), true);
    assert.equal(pathnameBlockedByLegacyBuilderProxy('/settings'), true);
    assert.equal(pathnameBlockedByLegacyBuilderProxy('/owner'), false);
    assert.equal(pathnameBlockedByLegacyBuilderProxy('/products'), false);
  });
});

describe('storefrontPostAuthDestination', () => {
  it('never sends managers back to the login page', () => {
    assert.equal(
      storefrontPostAuthDestination({ role: 'manager', next: '/login' }),
      '/owner'
    );
  });
});