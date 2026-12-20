import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { integrationsSettingsSchema, mergeIntegrationsSettings, newsletterProviderSchema } from './site-config-commerce';

describe('newsletter provider', () => {
  it('accepts only none and backend', () => {
    assert.equal(mergeIntegrationsSettings({ newsletterProvider: 'backend' }).newsletterProvider, 'backend');
    assert.equal(mergeIntegrationsSettings({ newsletterProvider: 'none' }).newsletterProvider, 'none');
    assert.equal(mergeIntegrationsSettings({}).newsletterProvider, 'none');
  });

  it('reads a saved brevo or mailchimp config as none instead of failing the whole site', () => {
    for (const legacy of ['brevo', 'mailchimp']) {
      const parsed = integrationsSettingsSchema.parse({ newsletterProvider: legacy, calcomUrl: 'https://cal.com/x' });
      assert.equal(parsed.newsletterProvider, 'none', legacy);
      assert.equal(parsed.calcomUrl, 'https://cal.com/x');
    }
  });

  it('still reads a legacy value inside a partial overlay', () => {
    const parsed = integrationsSettingsSchema.partial().parse({ newsletterProvider: 'mailchimp' });
    assert.equal(parsed.newsletterProvider, 'none');
  });

  it('gives a plain message for any other value', () => {
    const res = newsletterProviderSchema.safeParse('sendgrid');
    assert.equal(res.success, false);
    assert.equal(res.success ? '' : res.error.issues[0].message, 'Newsletter provider must be "none" or "backend".');
    assert.throws(
      () => mergeIntegrationsSettings({ newsletterProvider: 'sendgrid' as never }),
      (e: { issues?: { message: string }[] }) => e.issues?.[0]?.message === 'Newsletter provider must be "none" or "backend".'
    );
  });

});
