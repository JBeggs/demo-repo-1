import assert from 'node:assert/strict';
import React from 'react';
import { describe, it } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { StorefrontManagerHeaderLinks } from '@/components/storefront/storefront-header-auth-links';
import { STOREFRONT_OWNER_HEADER_AUTH_LINKS } from '@/lib/storefront/storefront-owner-account-menu';

describe('StorefrontManagerHeaderLinks', () => {
  it('renders all five manager header links with accessible nav', () => {
    assert.equal(STOREFRONT_OWNER_HEADER_AUTH_LINKS.length, 5);
    const html = renderToStaticMarkup(React.createElement(StorefrontManagerHeaderLinks));
    assert.match(html, /aria-label="Store management"/);
    for (const item of STOREFRONT_OWNER_HEADER_AUTH_LINKS) {
      assert.match(html, new RegExp(`href="${item.href.replace(/[?]/g, '\\?')}"`));
      assert.match(html, new RegExp(`>${item.label}<`));
    }
  });
});