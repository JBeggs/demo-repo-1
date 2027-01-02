import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { socialOAuthPendingCookieAttributes } from './social-auth-cookies';

describe('social OAuth pending cookie attributes', () => {
  const envSnapshot = { ...process.env };

  beforeEach(() => {
    process.env = { ...envSnapshot };
    delete process.env.NODE_ENV;
    delete process.env.VERCEL;
    delete process.env.VERCEL_ENV;
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
  });

  afterEach(() => {
    process.env = { ...envSnapshot };
  });

  it('uses SameSite=Lax without Secure on local http', () => {
    const attrs = socialOAuthPendingCookieAttributes();
    assert.equal(attrs.sameSite, 'lax');
    assert.equal(attrs.secure, false);
  });

  it('uses SameSite=None and Secure in production (HTTPS)', () => {
    process.env.NODE_ENV = 'production';
    const attrs = socialOAuthPendingCookieAttributes();
    assert.equal(attrs.sameSite, 'none');
    assert.equal(attrs.secure, true);
  });

  it('uses SameSite=None and Secure when app URL is https', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://app.example.com';
    const attrs = socialOAuthPendingCookieAttributes();
    assert.equal(attrs.sameSite, 'none');
    assert.equal(attrs.secure, true);
  });

  it('uses SameSite=None on Vercel preview hosts', () => {
    process.env.VERCEL = '1';
    const attrs = socialOAuthPendingCookieAttributes();
    assert.equal(attrs.sameSite, 'none');
    assert.equal(attrs.secure, true);
  });
});