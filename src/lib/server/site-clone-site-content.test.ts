import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ownerNotesProvideSiteContent,
  resolveIncludeSourceContentInClonePrompt,
  siteConfigHasExistingContent,
  siteHasExistingContent,
} from './site-clone-site-content';

describe('siteConfigHasExistingContent', () => {
  it('returns false for missing or empty config', () => {
    assert.equal(siteConfigHasExistingContent(null), false);
    assert.equal(siteConfigHasExistingContent({ version: 1, configured: false }), false);
  });

  it('returns true when configured', () => {
    assert.equal(siteConfigHasExistingContent({ configured: true }), true);
  });

  it('returns true when productRefs or copy fields are present', () => {
    assert.equal(
      siteConfigHasExistingContent({
        configured: false,
        productRefs: [{ id: '00000000-0000-4000-8000-000000000001', slug: 'item' }],
      }),
      true
    );
    assert.equal(
      siteConfigHasExistingContent({
        configured: false,
        name: 'Acme',
        description: 'We sell things.',
      }),
      true
    );
    assert.equal(
      siteConfigHasExistingContent({
        configured: false,
        pageContent: { home: { heading: 'Welcome' } },
      }),
      true
    );
  });
});

describe('ownerNotesProvideSiteContent', () => {
  it('detects structured onboarding brief', () => {
    assert.equal(ownerNotesProvideSiteContent(''), false);
    assert.equal(ownerNotesProvideSiteContent('(no additional notes)'), false);
    assert.equal(
      ownerNotesProvideSiteContent(
        '## Owner business details (use these instead of scraped site contact info)\nBusiness name: Acme'
      ),
      true
    );
  });
});

describe('resolveIncludeSourceContentInClonePrompt', () => {
  it('includes source content only when site and owner notes lack copy', () => {
    assert.equal(
      resolveIncludeSourceContentInClonePrompt({ siteConfig: null, ownerNotes: '' }),
      true
    );
    assert.equal(
      resolveIncludeSourceContentInClonePrompt({
        siteConfig: { configured: true },
        ownerNotes: '',
      }),
      false
    );
    assert.equal(
      resolveIncludeSourceContentInClonePrompt({
        siteConfig: null,
        ownerNotes: 'Business name: Solo',
      }),
      false
    );
  });

  it('siteHasExistingContent combines config and owner notes', () => {
    assert.equal(siteHasExistingContent({ siteConfig: null, ownerNotes: '' }), false);
    assert.equal(
      siteHasExistingContent({ siteConfig: { configured: true }, ownerNotes: 'optional tweak' }),
      true
    );
  });
});