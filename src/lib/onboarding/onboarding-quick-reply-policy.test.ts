import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  auditStatesForQuickReplies,
  findPlaceholderQuickReplies,
  ownerEmailContactLabel,
} from './onboarding-quick-reply-policy';

describe('onboarding quick-reply policy', () => {
  it('allows owner email intent with real collected email only', () => {
    const label = ownerEmailContactLabel('jody.real@gmail.com');
    const hits = findPlaceholderQuickReplies({
      ...auditStatesForQuickReplies()[3],
      email: 'jody.real@gmail.com',
      phase: 'contact',
    }).filter((h) => h.option === label);
    assert.equal(hits.length, 0);
  });

  it('has no placeholder emails, phones, addresses, or invented URLs in any step options', () => {
    const allHits = auditStatesForQuickReplies().flatMap((state) =>
      findPlaceholderQuickReplies(state)
    );
    assert.deepEqual(
      allHits,
      [],
      allHits.map((h) => `${h.phase}: "${h.option}" (${h.reason})`).join('\n') || 'none'
    );
  });
});