import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { emptyOnboardingState, type OnboardingState } from './types';
import {
  applyImageUploadToState,
  imageUploadChatLabel,
  ONBOARDING_BANNER_IMAGE_TOKEN,
  ONBOARDING_LOGO_IMAGE_TOKEN,
  ONBOARDING_USE_BANNER_TOKEN,
  ONBOARDING_USE_LOGO_TOKEN,
  outboundTokenForImageUpload,
} from './onboarding-image-upload-turn';
import { assistantBrandingStepIntro } from './onboarding-branding-intro';
import { shouldShowBrandColorsUi } from './brand-colors-protocol';
import {
  onboardingMessagesForScriptedApi,
  scrubChatMessageContentForServer,
} from './onboarding-chat-image-sanitize';
import { sanitizeMessagesForServer } from './onboarding-chat-sanitize';
import { onboardingOptionsForPhase } from './onboarding-options';
import { sanitizeOnboardingMessagesForServer } from './sanitize-draft';
import { runScriptedOnboardingTurn } from '@/lib/server/onboarding-script';
import { shouldShowBrandImageGenerationError } from './brand-image-generation';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

const tinyPng =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const contextSkipped = {
  target_customers: true,
  tone: true,
  usp: true,
  service_area: true,
  hours: true,
  social: true,
  cta: true,
} as const;

function stateAtBranding(step: OnboardingState['brandingStep']) {
  return {
    ...emptyOnboardingState(),
    phase: 'logo' as const,
    chatLanguage: 'en' as const,
    email: 'o@test.co.za',
    password: 'secret12',
    companyName: 'Shop',
    whatYouSell: 'Goods',
    addressLine: '1 Rd',
    contactEmail: 'c@t.co',
    contactPhoneSkipped: true,
    brandColor: '#E11D48',
    secondaryColor: '#FB7185',
    brandColorsConfirmed: true,
    contextSkipped: { ...contextSkipped },
    brandingStep: step,
    logoDataUrl: tinyPng,
  };
}

describe('onboarding image upload chat', () => {
  it('labels uploads in all scripted languages', () => {
    for (const lang of ['en', 'af', 'zu', 'xh'] as const) {
      const label = imageUploadChatLabel(lang, 'logo');
      assert.ok(label.length > 3);
      assert.ok(!label.startsWith('data:image'));
    }
  });

  it('never sends base64 in scripted API messages', () => {
    const api = onboardingMessagesForScriptedApi([
      {
        id: '1',
        role: 'user',
        content: imageUploadChatLabel('en', 'logo'),
        createdAt: 1,
        imageAttachmentId: 'obimg_x',
        imageAttachmentKind: 'logo',
      },
    ]);
    assert.equal(api[0]?.content, ONBOARDING_LOGO_IMAGE_TOKEN);
    assert.ok(!JSON.stringify(api).includes('base64'));
  });

  it('scrubs data URLs from server-bound chat lines', () => {
    const out = scrubChatMessageContentForServer(tinyPng, 'logo');
    assert.ok(!out.includes('base64'));
    assert.match(out, /logo/i);
  });

  it('sanitize progress messages drops attachment ids', () => {
    const out = sanitizeOnboardingMessagesForServer([
      { id: '1', role: 'user', content: tinyPng, createdAt: 1, imageAttachmentId: 'x' },
    ]);
    assert.equal(out[0]?.imageAttachmentId, undefined);
    assert.ok(!out[0]?.content.includes('base64'));
  });

  it('server sanitize keeps logo upload token for the scripted turn', () => {
    const token = outboundTokenForImageUpload('logo');
    assert.equal(scrubChatMessageContentForServer(token, 'logo'), token);
    const state = stateAtBranding('logo_intro');
    const sanitized = sanitizeMessagesForServer(
      [
        { id: 'a1', role: 'assistant', content: 'Thanks — pick logo options.', createdAt: 1 },
        {
          id: 'u1',
          role: 'user',
          content: imageUploadChatLabel('en', 'logo'),
          createdAt: 2,
          imageAttachmentKind: 'logo',
        },
      ],
      state
    );
    const lastUser = [...sanitized].reverse().find((m) => m.role === 'user');
    assert.equal(lastUser?.content, token);
    const turn = runScriptedOnboardingTurn(sanitized, {
      ...state,
      logoDataUrl: tinyPng,
    });
    assert.equal(turn.state.brandingStep, 'banner_intro');
  });

  it('shows Use this logo instead of skip when a logo is already saved', () => {
    const state = { ...stateAtBranding('logo_intro'), logoDataUrl: tinyPng };
    const opts = onboardingOptionsForPhase('logo', state);
    assert.ok(opts.options.some((o) => /use this logo/i.test(o)));
    assert.ok(!opts.options.some((o) => /skip logo/i.test(o)));
  });

  it('use logo token advances to banner when logo is saved', () => {
    const base = { ...stateAtBranding('logo_intro'), logoDataUrl: tinyPng };
    const turn = runScriptedOnboardingTurn(
      [{ id: 'u1', role: 'user', content: ONBOARDING_USE_LOGO_TOKEN, createdAt: 1 }],
      base
    );
    assert.equal(turn.state.brandingStep, 'banner_intro');
  });

  it('script accepts logo upload token from state', () => {
    const base = {
      ...stateAtBranding('logo_intro'),
      logoDataUrl: tinyPng,
    };
    const turn = runScriptedOnboardingTurn(
      [
        {
          id: 'u1',
          role: 'user',
          content: outboundTokenForImageUpload('logo'),
          createdAt: 1,
        },
      ],
      base
    );
    assert.equal(turn.state.logoDataUrl, tinyPng);
    assert.equal(turn.state.brandingStep, 'banner_intro');
    assert.equal(turn.state.imageGenerationError, undefined);
    assert.equal(shouldShowBrandImageGenerationError(turn.state), false);
  });

  it('clears logo agent error after upload when generation had failed', () => {
    const base = {
      ...stateAtBranding('logo_intro'),
      logoDataUrl: tinyPng,
      imageGenerationError: {
        kind: 'logo' as const,
        code: 'image_run_failed' as const,
      },
    };
    const turn = runScriptedOnboardingTurn(
      [{ id: 'u1', role: 'user', content: outboundTokenForImageUpload('logo'), createdAt: 1 }],
      base
    );
    assert.equal(turn.state.brandingStep, 'banner_intro');
    assert.equal(turn.state.imageGenerationError, undefined);
    assert.equal(shouldShowBrandImageGenerationError(turn.state), false);
  });

  it('applyImageUploadToState sets logo on state', () => {
    const next = applyImageUploadToState(emptyOnboardingState(), 'logo', tinyPng);
    assert.equal(next.logoDataUrl, tinyPng);
  });

  it('banner upload saves image and advances to layout', () => {
    const base = {
      ...stateAtBranding('banner_intro'),
      bannerDataUrl: tinyPng,
    };
    const turn = runScriptedOnboardingTurn(
      [{ id: 'u1', role: 'user', content: ONBOARDING_BANNER_IMAGE_TOKEN, createdAt: 1 }],
      base
    );
    assert.equal(turn.state.phase, 'layout');
    assert.equal(turn.state.bannerDataUrl, tinyPng);
    assert.equal(turn.state.brandingStep, undefined);
  });

  it('server sanitize keeps banner upload token and advances to layout', () => {
    const token = outboundTokenForImageUpload('banner');
    const base = {
      ...stateAtBranding('banner_intro'),
      bannerDataUrl: tinyPng,
    };
    const sanitized = sanitizeMessagesForServer(
      [
        {
          id: 'u1',
          role: 'user',
          content: imageUploadChatLabel('en', 'banner'),
          createdAt: 1,
          imageAttachmentKind: 'banner',
        },
      ],
      base
    );
    const lastUser = [...sanitized].reverse().find((m) => m.role === 'user');
    assert.equal(lastUser?.content, token);
    const turn = runScriptedOnboardingTurn(sanitized, base);
    assert.equal(turn.state.phase, 'layout');
    assert.equal(turn.state.bannerDataUrl, tinyPng);
  });

  it('banner_pick fallback intro uses banner copy not logo', () => {
    const lang = asScriptedChatLang('en');
    const intro = assistantBrandingStepIntro(lang, 'banner_pick', stateAtBranding('banner_pick'));
    assert.match(intro, /banner/i);
    assert.ok(!/\bLogo\s*[—-]/i.test(intro));
    const turn = runScriptedOnboardingTurn(
      [{ id: 'u1', role: 'user', content: 'palette:rose', createdAt: 1 }],
      stateAtBranding('banner_pick')
    );
    assert.match(turn.assistantMessage, /banner/i);
    assert.ok(!/\bLogo\s*[—-]/i.test(turn.assistantMessage));
  });

  it('shows Use this banner instead of skip when banner is saved', () => {
    const state = { ...stateAtBranding('banner_intro'), bannerDataUrl: tinyPng };
    const opts = onboardingOptionsForPhase('logo', state);
    assert.ok(opts.options.some((o) => /use this banner/i.test(o)));
    assert.ok(!opts.options.some((o) => /skip banner/i.test(o)));
  });

  it('use banner token advances to layout when banner is saved', () => {
    const base = { ...stateAtBranding('banner_intro'), bannerDataUrl: tinyPng };
    const turn = runScriptedOnboardingTurn(
      [{ id: 'u1', role: 'user', content: ONBOARDING_USE_BANNER_TOKEN, createdAt: 1 }],
      base
    );
    assert.equal(turn.state.phase, 'layout');
  });

  it('logo then banner uploads advance through branding', () => {
    let state = { ...stateAtBranding('logo_intro'), logoDataUrl: tinyPng };
  let messages: { id: string; role: 'user' | 'assistant'; content: string; createdAt: number }[] =
      [];

    const logoSanitized = sanitizeMessagesForServer(
      [
        {
          id: 'u-logo',
          role: 'user',
          content: imageUploadChatLabel('en', 'logo'),
          createdAt: 1,
          imageAttachmentKind: 'logo',
        },
      ],
      state
    );
    const logoTurn = runScriptedOnboardingTurn(logoSanitized, state);
    assert.equal(logoTurn.state.brandingStep, 'banner_intro');
    state = logoTurn.state;
    messages = [...messages, ...logoSanitized];

    state = { ...state, bannerDataUrl: tinyPng };
    const bannerSanitized = sanitizeMessagesForServer(
      [
        ...messages,
        {
          id: 'u-banner',
          role: 'user',
          content: imageUploadChatLabel('en', 'banner'),
          createdAt: 2,
          imageAttachmentKind: 'banner',
        },
      ],
      state
    );
    const bannerTurn = runScriptedOnboardingTurn(bannerSanitized, state);
    assert.equal(bannerTurn.state.phase, 'layout');
    assert.equal(bannerTurn.state.bannerDataUrl, tinyPng);
  });

  it('does not treat stale palette pick as a user message on the banner step', () => {
    const base = stateAtBranding('banner_intro');
    assert.equal(shouldShowBrandColorsUi(base), false);
    const turn = runScriptedOnboardingTurn(
      [{ id: 'u1', role: 'user', content: 'palette:rose', createdAt: 1 }],
      base
    );
    assert.equal(turn.state.phase, 'logo');
    assert.equal(turn.state.brandingStep, 'banner_intro');
    assert.equal(turn.state.selectedPaletteId, undefined);
    assert.ok(/banner/i.test(turn.assistantMessage));
  });

  it('routes product photo upload to product draft', () => {
    const withPhoto = applyImageUploadToState(
      {
        ...emptyOnboardingState(),
        phase: 'products',
        productCollectStep: 'photo',
        productDraft: { name: 'Item' },
      },
      'product',
      tinyPng
    );
    assert.equal(withPhoto.productDraft?.imageDataUrl, tinyPng);
  });
});