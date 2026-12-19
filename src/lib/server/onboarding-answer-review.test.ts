import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { buildAnswerReviewProposals } from './onboarding-answer-review';
import { emptyOnboardingState } from '@/lib/onboarding/types';

const badEmailState = {
  ...emptyOnboardingState(),
  companyName: 'Acme',
  email: 'not-an-email',
  contactEmail: 'also-bad',
  contactPhone: '123',
  whatYouSell: 'widgets',
};

describe('onboarding answer review', () => {
  const savedKey = process.env.AI_API_KEY;
  const savedFetch = globalThis.fetch;

  afterEach(() => {
    if (savedKey === undefined) delete process.env.AI_API_KEY;
    else process.env.AI_API_KEY = savedKey;
    globalThis.fetch = savedFetch;
  });

  it('throws when AI is not configured (no silent rules-only path)', async () => {
    delete process.env.AI_API_KEY;
    await assert.rejects(
      () => buildAnswerReviewProposals(badEmailState),
      /AI_API_KEY/
    );
  });

  it('throws when the AI call fails (no silent rules-only fallback)', async () => {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_MODEL = 'test-model';
    globalThis.fetch = (async () => ({
      ok: false,
      text: async () => '',
    })) as typeof fetch;

    await assert.rejects(() => buildAnswerReviewProposals(badEmailState));
  });

  it('merges rule checks with AI fixes when the provider succeeds', async () => {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_MODEL = 'test-model';
    globalThis.fetch = (async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                fixes: [
                  {
                    field: 'whatYouSell',
                    fieldLabel: 'What you sell',
                    currentValue: 'widgets',
                    suggestedValue: 'quality widgets',
                    reason: 'Clarity',
                  },
                ],
              }),
            },
          },
        ],
      }),
    })) as typeof fetch;

    const result = await buildAnswerReviewProposals(badEmailState);
    assert.equal(result.aiStatus, 'ok');
    assert.ok(result.proposals.some((p) => p.field === 'email' || p.field === 'contactEmail'));
    assert.ok(result.proposals.some((p) => p.suggestedValue === 'quality widgets'));
  });

  function mockAi(fixes: unknown[]) {
    process.env.AI_API_KEY = 'test-key';
    process.env.AI_MODEL = 'test-model';
    globalThis.fetch = (async () => ({
      ok: true,
      json: async () => ({ choices: [{ message: { content: JSON.stringify({ fixes }) } }] }),
    })) as typeof fetch;
  }

  it('renders AI proposal label and reason in the wizard language, never English', async () => {
    mockAi([
      {
        field: 'whatYouSell',
        fieldLabel: 'What you sell',
        currentValue: 'Iimveliso zase Afirka',
        suggestedValue: 'Iimveliso zase Afrika',
        reason: 'Spelling mistake in the product description',
        kind: 'typo',
      },
    ]);
    const state = { ...emptyOnboardingState(), chatLanguage: 'xh', companyName: 'Indlu', whatYouSell: 'Iimveliso zase Afirka' };
    const result = await buildAnswerReviewProposals(state);
    const fix = result.proposals.find((p) => p.field === 'whatYouSell');
    assert.ok(fix);
    assert.equal(fix.fieldLabel, 'Into oyithengisayo');
    assert.match(fix.reason, /^Ukupela: Afirka → Afrika/);
    assert.doesNotMatch(`${fix.fieldLabel} ${fix.reason}`, /What you sell|Spelling|mistake/);
    assert.equal(fix.currentValue, 'Iimveliso zase Afirka');
  });

  it('uses the stored value as currentValue and drops unsupported or no-op AI fixes', async () => {
    mockAi([
      { field: 'password', suggestedValue: 'x', kind: 'other' },
      { field: 'products.0.name', suggestedValue: 'x', kind: 'typo' },
      { field: 'whatYouSell', suggestedValue: 'widgets', kind: 'other' },
      { field: 'description', suggestedValue: '', kind: 'missing' },
      { field: 'description', currentValue: 'made up', suggestedValue: 'Fine widgets', kind: 'other' },
    ]);
    const state = { ...emptyOnboardingState(), companyName: 'Acme', whatYouSell: 'widgets', description: 'Fyne widgets' };
    const result = await buildAnswerReviewProposals(state);
    const ai = result.proposals.filter((p) => p.source === 'ai');
    assert.deepEqual(ai.map((p) => p.field), ['description']);
    assert.equal(ai[0].currentValue, 'Fyne widgets');
    assert.ok(result.debugNotes?.some((n) => /unsupported field "password"/.test(n)));
  });
});