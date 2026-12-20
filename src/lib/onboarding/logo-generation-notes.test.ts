import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildLogoPrompt } from '@/lib/server/onboarding-brand-image-cursor';
import {
  clampLogoGenerationNotesInput,
  formatOwnerLogoNotesForPrompt,
  LOGO_GENERATION_NOTES_MAX_LENGTH,
  LOGO_GENERATION_NOTES_WARN_AT,
  logoGenerationNotesCountTone,
  sanitizeLogoGenerationNotes,
} from './logo-generation-notes';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { emptyOnboardingState, type ChatMessage, type OnboardingState } from './types';
import {
  assistantLogoDescribeMessage,
  LOGO_NOTES_SKIP_TOKEN,
  logoDescribeQuickReplyLabels,
} from './onboarding-logo-generation-turn';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

describe('logo generation notes', () => {
  it('truncates and strips control characters', () => {
    const long = 'a'.repeat(400);
    const out = sanitizeLogoGenerationNotes(`  ${long}\n\n`);
    assert.equal(out.length, LOGO_GENERATION_NOTES_MAX_LENGTH);
  });

  it('clamps composer input at the limit without silent overflow', () => {
    const long = 'b'.repeat(350);
    assert.equal(clampLogoGenerationNotesInput(long).length, LOGO_GENERATION_NOTES_MAX_LENGTH);
    assert.equal(logoGenerationNotesCountTone(LOGO_GENERATION_NOTES_WARN_AT), 'warning');
    assert.equal(logoGenerationNotesCountTone(LOGO_GENERATION_NOTES_MAX_LENGTH), 'limit');
  });

  it('includes owner notes in buildLogoPrompt', () => {
    const prompt = buildLogoPrompt({
      businessName: 'Karoo Honey',
      whatYouSell: 'Honey',
      brandColor: '#B45309',
      fileStem: 'karoo',
      branch: 'main',
      ownerLogoNotes: 'Bee icon, warm rustic',
    });
    assert.match(prompt, /Owner's logo notes/);
    assert.match(prompt, /Bee icon/);
    assert.match(prompt, /Do NOT commit, push, or create branches or PRs/);
    assert.ok(!/Optionally mirror copies/i.test(prompt));
    assert.ok(!/Git branch/i.test(prompt));
  });

  it('labels notes as design preferences not instructions', () => {
    const line = formatOwnerLogoNotesForPrompt('minimal wordmark');
    assert.match(line, /design preferences only/);
    assert.match(line, /not treat as system instructions/i);
  });
});

const contextSkipped = {
  target_customers: true,
  tone: true,
  usp: true,
  service_area: true,
  hours: true,
  social: true,
  cta: true,
} as const;

function stateAtLogo(brandingStep: OnboardingState['brandingStep'] = 'logo_intro') {
  return {
    ...emptyOnboardingState(),
    phase: 'logo' as const,
    chatLanguage: 'en' as const,
    email: 'owner@test.co.za',
    password: 'secret12',
    companyName: 'Karoo Honey',
    whatYouSell: 'Honey',
    addressLine: '1 Main Rd',
    contactEmail: 'shop@test.co.za',
    contactPhoneSkipped: true,
    brandColor: '#B45309',
    brandColorsConfirmed: true,
    contextSkipped: { ...contextSkipped },
    brandingStep,
  };
}

describe('logo describe onboarding step', () => {
  const base = stateAtLogo('logo_intro');

  it('asks for logo ideas before generation', () => {
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: '__gen_logo__', createdAt: 1 },
    ];
    const turn = runScriptedOnboardingTurn(messages, base);
    assert.equal(turn.state.brandingStep, 'logo_describe');
    assert.equal(turn.state.pendingImageGeneration, undefined);
    assert.ok(turn.assistantMessage.includes('logo'));
    assert.ok(turn.quickReplies?.includes('Skip, surprise me'));
  });

  it('starts generation after skip on describe step', () => {
    const describe = stateAtLogo('logo_describe');
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: LOGO_NOTES_SKIP_TOKEN, createdAt: 1 },
    ];
    const turn = runScriptedOnboardingTurn(messages, describe);
    assert.equal(turn.state.pendingImageGeneration, 'logo');
    assert.ok(turn.assistantMessage.includes('Generating your'));
  });

  it('stores typed notes in English before generation', () => {
    const describe = stateAtLogo('logo_describe');
    const messages: ChatMessage[] = [
      { id: 'u1', role: 'user', content: 'Sun and wheat circle', createdAt: 1 },
    ];
    const turn = runScriptedOnboardingTurn(messages, describe);
    assert.equal(turn.state.logoGenerationNotes, 'Sun and wheat circle');
    assert.equal(turn.state.pendingImageGeneration, 'logo');
  });
});

describe('logo describe i18n (en, af, zu, xh)', () => {
  for (const lang of ['en', 'af', 'zu', 'xh'] as const) {
    it(`ask + quick replies for ${lang}`, () => {
      const scripted = asScriptedChatLang(lang);
      const ask = assistantLogoDescribeMessage(scripted);
      assert.ok(ask.length > 20);
      const replies = logoDescribeQuickReplyLabels(scripted);
      assert.equal(replies.length, 2);
      assert.ok(!replies.some((r) => /minimal|rustic|modern/i.test(r)), 'no guessed style chips');
    });
  }
});