import { aboutContentForState } from '@/lib/onboarding/about-content';
import { randomUUID } from 'crypto';
import type { ChatMessage } from '@/lib/onboarding/types';
import {
  emptyOnboardingState,
  type OnboardingState,
} from '@/lib/onboarding/types';
import type { StoreLayoutId } from '@/lib/site-config';
import { HOMEPAGE_LAYOUTS, parseLayoutChoice } from '@/config/store-layout-catalog';
import {
  applyContextInput,
  contextPrompt,
  isBusinessContextComplete,
  nextContextField,
  CONTEXT_SKIP,
  type ContextCollectField,
} from '@/lib/onboarding/onboarding-context';
import {
  applyPageHeroDraft,
  isPageContentComplete,
  nextPageContentKey,
  pageContentPrompt,
  PAGE_CONTENT_SKIP,
  PAGE_CONTENT_WRITE,
  pageContentWriteBriefPrompt,
  parsePageContentTriple,
} from '@/lib/onboarding/onboarding-page-content';
import { LANGUAGE_OPTIONS } from '@/lib/i18n/onboarding-languages';
import { parseOwnerAccountName } from '@/lib/onboarding/owner-account-names';
import {
  languageQuickReplyLabels,
  ONBOARDING_LANGUAGE_PROMPT,
} from '@/lib/onboarding/opening-turn';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  applySocialConfirmEdit,
  applySocialConfirmYes,
  clearSocialProfileEditMode,
  reconcileAuthModeAfterEmailEdit,
  socialConfirmAssistantMessage,
} from '@/lib/onboarding/onboarding-social-flow';
import {
  isSocialConfirmEditIntent,
  isSocialConfirmYesIntent,
  socialConfirmEditLabel,
  socialConfirmYesLabel,
} from '@/lib/onboarding/social-auth-tokens';
import {
  asScriptedChatLang,
  isScriptedChatLang,
  type ScriptedChatLang,
} from '@/lib/i18n/scripted-chat-lang';
import { aiConfigured } from './ai-client';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { formatDomainPriceZar } from '@/config/domain-pricing';
import {
  applyCustomDomainQuoteToState,
  quoteCustomDomain,
} from '@/lib/onboarding/custom-domain-quote';
import { supportedDomainPricesList } from '@/lib/i18n/custom-domain-pricing-copy';
import { contactPhoneRegistrationStamp } from '@/lib/onboarding/onboarding-registration-tokens';
import {
  appendOptionsToMessage,
  onboardingOptionsForPhase,
  normalizeOnboardingQuickReply,
} from '@/lib/onboarding/onboarding-options';
import { interpretQuickReply } from '@/lib/onboarding/onboarding-quick-reply-intent';
import {
  assistantLogoDescribeMessage,
  LOGO_NOTES_BUSINESS_NAME_TOKEN,
  LOGO_NOTES_SKIP_TOKEN,
  logoDescribeQuickReplyLabels,
  openLogoDescribeStep,
  prepareLogoGenerationState,
  REGEN_LOGO_TOKEN,
} from '@/lib/onboarding/onboarding-logo-generation-turn';
import {
  assistantBannerDescribeMessage,
  bannerDescribeQuickReplyLabels,
  bannerNotesForGeneration,
  BANNER_NOTES_SKIP_TOKEN,
  BANNER_NOTES_USE_SUGGESTION_TOKEN,
  openBannerDescribeStep,
  prepareBannerGenerationState,
  REGEN_BANNER_TOKEN,
} from '@/lib/onboarding/onboarding-banner-generation-turn';
import { sanitizeLogoGenerationNotes } from '@/lib/onboarding/logo-generation-notes';
import { isDataImageUrl } from '@/lib/onboarding/onboarding-image-attachments';
import { clearBrandImageTransientsForKind } from '@/lib/onboarding/brand-image-generation';
import {
  ONBOARDING_PRODUCT_IMAGE_TOKEN,
  ONBOARDING_USE_BANNER_TOKEN,
  ONBOARDING_USE_LOGO_TOKEN,
  brandingImageUploadPayload,
  shouldApplyBrandingImageUpload,
} from '@/lib/onboarding/onboarding-image-upload-turn';
import { assistantBrandingStepIntro } from '@/lib/onboarding/onboarding-branding-intro';
import {
  isOwnerEmailDifferentIntent,
  isOwnerEmailMyAccountIntent,
  ownerEmailTakenQuickReplyLabels,
} from '@/lib/onboarding/onboarding-registration-tokens';
import {
  parseEmailInput,
  parseHttpUrlInput,
  parseSaPhoneInput,
} from '@/lib/onboarding/onboarding-field-validation';
import { messageForQuickReplyIntent } from '@/lib/onboarding/onboarding-quick-reply-messages';
import type { AddressCollectField } from '@/lib/onboarding/types';
import {
  applyAddressInput,
  formatAddressLine,
  isAddressComplete,
  nextAddressField,
} from '@/lib/onboarding/onboarding-address';
import { isContactComplete, isUseOwnerEmailContactIntent } from '@/lib/onboarding/onboarding-contact';
import { beginFeatureConsentIntro, nextFeatureConsentPrompt } from '@/lib/commerce/feature-consent';
import {
  applyOptionalExtrasSelection,
  OPTIONAL_EXTRAS_CONTINUE_TOKEN,
  OPTIONAL_EXTRAS_SKIP_TOKEN,
} from '@/lib/onboarding/optional-extras';
import { featureConsentPromptForState } from '@/lib/i18n/feature-consent-copy';
import {
  buildDescriptionDraft,
  draftProductFromState,
  finalizeDraftAsProduct,
  isProductsPhaseComplete,
  isServiceOffering,
  onboardingProductLimitMessage,
} from '@/lib/onboarding/onboarding-products';
import {
  isAddAnotherProductIntent,
  isAddLaterIntent,
  isUseDraftDescriptionIntent,
  isOnboardingSkipIntent,
  isPageContentSkipIntent,
  isPageContentWriteIntent,
} from '@/lib/onboarding/onboarding-intent-resolve';
import {
  applyBrandColorsFromMessage,
  BRAND_COLORS_CONTINUE,
  BRAND_COLORS_UNDO,
  isBrandColorProtocolMessage,
  LAYOUT_CONTINUE,
  LAYOUT_UNDO,
  snapshotBrandColors,
} from '@/lib/onboarding/brand-colors-protocol';
import {
  applyNewsBusinessSelection,
  isNewsSite,
} from '@/lib/onboarding/onboarding-news';
import {
  brandImageGenerationChargesUsage,
  brandImageGenerationPricingNote,
} from '@/lib/onboarding/brand-image-generation-billing';
import {
  formatPaidExtrasSummary,
  recordPaidExtra,
  reviewFeatureToPricingId,
} from '@/lib/onboarding/onboarding-pricing';
import {
  buildOnboardingSelectablePlanCards,
  ONBOARDING_SELECTABLE_PLAN_ORDER,
} from '@/lib/onboarding/onboarding-pricing-plans';
import {
  ONBOARDING_CHANGE_PLAN_TOKEN,
  parseOnboardingPlanToken,
  planDisplayTitle,
  planSwitchButtonLabel,
} from '@/lib/onboarding/onboarding-plan-selection';
import { assertCanAddProducts } from '@/lib/commerce/product-limits';
import { parseZarPriceInput } from '@/lib/commerce/parse-zar-price';
import {
  advanceToAnswerReviewBody,
  assistantMessage,
  businessContextIntroMessage,
  imageKindLabel,
  layoutPickerBody,
  paymentsProviderPromptLocalized,
} from '@/lib/i18n/onboarding-assistant-copy';
import { localizeOnboardingOptions } from '@/lib/i18n/onboarding-option-copy';
import type { ProductCollectStep } from '@/lib/onboarding/types';
import {
  shouldIgnoreForSlotFilling,
  slotFillingUserInput,
} from '@/lib/onboarding/onboarding-slot-input';
import {
  markPromptTurn,
  markValidationTurn,
  type OnboardingChatTurnResult,
} from '@/lib/server/onboarding-chat-turn';

function lastUserMessage(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'user') return messages[i].content.trim();
  }
  return '';
}

function parsePrice(text: string): { price?: string; error?: string } {
  const parsed = parseZarPriceInput(text);
  if (!parsed.ok) return { error: parsed.message };
  return { price: parsed.value };
}

function scriptedLang(state: OnboardingState): ScriptedChatLang {
  return asScriptedChatLang(state.chatLanguage);
}

function beginOptionalExtrasMessage(state: OnboardingState): string {
  const lang = scriptedLang(state);
  return `${beginFeatureConsentIntro(lang)}\n\n${uiString(lang, 'optionalExtrasPickBelow')}`;
}

function afterOptionalExtrasSaved(
  next: OnboardingState,
  advance: (
    phase: OnboardingState['phase'],
    assistantMessage: string,
    quickReplies?: string[]
  ) => { assistantMessage: string; state: OnboardingState; quickReplies?: string[] }
) {
  if (next.featureConsent?.custom_domain === true && !next.requestedCustomDomain) {
    return advance(
      'custom_domain_name',
      assistantMessage(scriptedLang(next), 'customDomainAsk')
    );
  }
  if (next.featureConsent?.online_card_checkout === true && !next.paymentProviderChoice) {
    return advance(
      'payments_providers',
      paymentsProviderPromptLocalized(next.chatLanguage)
    );
  }
  if (next.featureConsent?.calcom_bookings === true && !next.calcomBookingUrl) {
    return advance(
      'calcom_booking_link',
      assistantMessage(scriptedLang(next), 'calcomBookingAsk')
    );
  }
  return advanceToAnswerReview(
    advance,
    assistantMessage(scriptedLang(next), 'featureChoicesSaved'),
    scriptedLang(next)
  );
}

function featureConsentAssistantMessage(
  state: OnboardingState,
  id: NonNullable<ReturnType<typeof nextFeatureConsentPrompt>>
): string {
  return featureConsentPromptForState(scriptedLang(state), id);
}

function advanceToAnswerReview(
  advance: (
    phase: OnboardingState['phase'],
    assistantMessage: string,
    quickReplies?: string[]
  ) => { assistantMessage: string; state: OnboardingState; quickReplies?: string[] },
  message: string,
  lang: ScriptedChatLang
) {
  return advance('open_chat', advanceToAnswerReviewBody(lang, message));
}

function addressPrompt(lang: ScriptedChatLang, field?: AddressCollectField): string {
  if (!field) return uiString(lang, 'addressIntroPrompt');
  if (field === 'street') return uiString(lang, 'addressStreetPrompt');
  if (field === 'suburb') return uiString(lang, 'addressSuburbPrompt');
  if (field === 'city') return uiString(lang, 'addressCityPrompt');
  return uiString(lang, 'addressPostalPrompt');
}

function productStepPrompt(lang: ScriptedChatLang, state: OnboardingState, step: ProductCollectStep): string {
  const svc = isServiceOffering(state);
  switch (step) {
    case 'intro':
      return uiString(lang, svc ? 'productsIntroServicesPrompt' : 'productsIntroPrompt');
    case 'name':
      return uiString(lang, svc ? 'productsNameServicesPrompt' : 'productsNamePrompt');
    case 'price':
      return uiString(lang, 'productsPricePrompt');
    case 'description': {
      const draft = state.productDraft?.descriptionDraft?.trim();
      const base = uiString(lang, 'productsDescriptionPrompt');
      return draft ? `${base}\n\n${draft}` : base;
    }
    case 'description_confirm': {
      const draft = state.productDraft?.descriptionDraft || '';
      return `${uiString(lang, 'productsDescriptionConfirmPrompt')}\n\n${draft}`;
    }
    case 'category':
      return uiString(lang, 'productsCategoryPrompt');
    case 'photo':
      return uiString(lang, 'productsPhotoPrompt');
    case 'stock':
      return uiString(lang, 'productsStockPrompt');
    case 'after_item':
      return uiString(lang, 'productsAfterItemPrompt');
    default:
      return uiString(lang, 'productsIntroPrompt');
  }
}

function applyContactFieldsFromText(state: OnboardingState, text: string): boolean {
  const segments = text.split(/[,;]+/).map((s) => s.trim()).filter(Boolean);
  const parts = segments.length > 1 ? segments : [text];
  let applied = false;
  for (const part of parts) {
    const emailParsed = parseEmailInput(part);
    if (emailParsed.ok && !state.contactEmail) {
      state.contactEmail = emailParsed.value;
      applied = true;
    }
    const phoneParsed = parseSaPhoneInput(part);
    if (phoneParsed.ok) {
      state.contactPhone = phoneParsed.value;
      state.contactPhoneRegistration = contactPhoneRegistrationStamp(phoneParsed.value, true);
      applied = true;
    }
  }
  return applied;
}

function syncAboutFromPageContent(state: OnboardingState): void {
  const about = state.pageContent?.about;
  if (about?.heading && state.pageContent) {
    state.pageContent = {
      ...state.pageContent,
      about: {
        ...about,
        heading: about.heading.trim() || `About ${state.companyName || 'us'}`,
      },
    };
  }
}

function afterLayoutContentPhase(
  next: OnboardingState,
  langCode: ScriptedChatLang,
  advance: (
    phase: OnboardingState['phase'],
    assistantMessage: string,
    quickReplies?: string[]
  ) => { assistantMessage: string; state: OnboardingState; quickReplies?: string[] }
) {
  syncAboutFromPageContent(next);
  if (isNewsSite(next)) {
    next.productsSkipped = true;
    const summary = formatPaidExtrasSummary(next);
    const msg = summary
      ? assistantMessage(langCode, 'newsroomReadyWithExtras', { extras: summary })
      : assistantMessage(langCode, 'newsroomReady');
    return advance('optional_extras', `${msg}\n\n${beginOptionalExtrasMessage(next)}`);
  }
  next.productCollectStep = 'intro';
  next.phase = 'products';
  const introOpts = onboardingOptionsForPhase('products', next);
  return {
    assistantMessage: productStepPrompt(langCode, next, 'intro'),
    quickReplies: introOpts.options,
    state: next,
  };
}

function typedIntentReply(
  raw: string,
  phase: OnboardingState['phase'],
  state: OnboardingState
): { assistantMessage: string; quickReplies: string[]; state: OnboardingState } | null {
  if (!raw.trim()) return null;
  const intent = interpretQuickReply(raw, phase, state);
  if (intent.kind === 'ask_typed' || intent.kind === 'example_email') {
    return {
      assistantMessage: messageForQuickReplyIntent(intent, state.chatLanguage),
      quickReplies: [],
      state,
    };
  }
  return null;
}

export { ONBOARDING_LANGUAGE_PROMPT, languageQuickReplyLabels as languageQuickReplies };

function startLogoImageGenerationTurn(
  next: OnboardingState,
  langCode: ScriptedChatLang,
  notes: string | undefined
) {
  const charges = brandImageGenerationChargesUsage(next, 'logo');
  const base = charges ? recordPaidExtra(next, 'ai_image_generation').state : next;
  const prepared = prepareLogoGenerationState(base, notes);
  Object.assign(next, prepared);
  const pricingNote = `\n\n${brandImageGenerationPricingNote(next.chatLanguage, charges)}`;
  return {
    assistantMessage: `${assistantMessage(langCode, 'creatingImageOptions', {
      kind: imageKindLabel(langCode, 'logo'),
    })}${pricingNote}`,
    quickReplies: [] as string[],
    state: next,
  };
}

function startBannerImageGenerationTurn(
  next: OnboardingState,
  langCode: ScriptedChatLang,
  notes: string | undefined
) {
  const charges = brandImageGenerationChargesUsage(next, 'banner');
  const base = charges ? recordPaidExtra(next, 'ai_image_generation').state : next;
  const prepared = prepareBannerGenerationState(base, notes);
  Object.assign(next, prepared);
  const pricingNote = `\n\n${brandImageGenerationPricingNote(next.chatLanguage, charges)}`;
  return {
    assistantMessage: `${assistantMessage(langCode, 'creatingImageOptions', {
      kind: imageKindLabel(langCode, 'banner'),
    })}${pricingNote}`,
    quickReplies: [] as string[],
    state: next,
  };
}

function choosePlanEmbed(
  state: OnboardingState,
  assistantMessage: string,
  quickReplies: string[] = []
) {
  const built = buildOnboardingSelectablePlanCards(state.chatLanguage);
  return {
    assistantMessage,
    state,
    quickReplies,
    embedPricingPlans: true as const,
    pricingPlansSelectable: true as const,
    pricingPlansLead: built.lead,
    selectedBillingPlanId: state.billingPlanId,
  };
}

function productLimitBlockedTurn(next: OnboardingState) {
  const limitMsg = onboardingProductLimitMessage(next);
  if (!limitMsg) return null;
  const langCode = scriptedLang(next);
  const planId = next.billingPlanId || 'free';
  const count = next.products.filter((p) => p.confirmed && p.name?.trim()).length;
  const block = assertCanAddProducts(planId, count, 1);
  const quickReplies: string[] = [];
  if (block?.upgradePlanId) {
    quickReplies.push(planSwitchButtonLabel(next.chatLanguage, block.upgradePlanId));
    quickReplies.push(uiString(langCode, 'planUpgradeStay'));
  }
  const hint = uiString(langCode, 'planUpgradeProductHint');
  return {
    assistantMessage: `${limitMsg}\n\n${hint}`,
    quickReplies,
    state: next,
  };
}

export function runScriptedOnboardingTurn(
  messages: ChatMessage[],
  state: OnboardingState = emptyOnboardingState()
): OnboardingChatTurnResult {
  const input = lastUserMessage(messages);
  let next = resolvePhaseFromAnswers({ ...state, products: [...state.products] });

  if (!messages.length && next.phase === 'language') {
    const opts = onboardingOptionsForPhase('language', next);
    return {
      assistantMessage: appendOptionsToMessage(ONBOARDING_LANGUAGE_PROMPT, 'language', next),
      quickReplies: opts.options,
      state: next,
    };
  }

  const rawInput = input;
  const slotInput = slotFillingUserInput(rawInput, next);
  const normalizedInput = slotInput
    ? normalizeOnboardingQuickReply(slotInput, next.phase, next.chatLanguage)
    : '';

  const advance = (
    phase: OnboardingState['phase'],
    assistantMessage: string,
    quickReplies?: string[]
  ) => {
    next.phase = phase;
    const opts = onboardingOptionsForPhase(phase, next);
    return markPromptTurn({
      assistantMessage: appendOptionsToMessage(
        assistantMessage,
        phase,
        next
      ),
      state: next,
      quickReplies: quickReplies ?? opts.options,
    });
  };

  if (rawInput === ONBOARDING_CHANGE_PLAN_TOKEN) {
    const langCode = scriptedLang(next);
    return choosePlanEmbed(next, uiString(langCode, 'choosePlanPrompt'));
  }

  const matchedUpgradePlan = ONBOARDING_SELECTABLE_PLAN_ORDER.find(
    (id) => planSwitchButtonLabel(next.chatLanguage, id) === rawInput
  );
  const planFromToken =
    parseOnboardingPlanToken(normalizedInput || rawInput) || matchedUpgradePlan || null;
  if (planFromToken) {
    next.billingPlanId = planFromToken;
    const langCode = scriptedLang(next);
    if (next.phase === 'choose_plan') {
      return advance('account_email', uiString(langCode, 'accountEmailPrompt'));
    }
    return {
      assistantMessage: uiString(langCode, 'planChangedMessage').replace(
        '{plan}',
        planDisplayTitle(next.chatLanguage, planFromToken)
      ),
      state: next,
      quickReplies: [],
    };
  }

  if (
    rawInput === uiString(scriptedLang(next), 'planUpgradeStay') &&
    onboardingProductLimitMessage(next)
  ) {
    return {
      assistantMessage: uiString(scriptedLang(next), 'productsAfterItemPrompt'),
      quickReplies: [],
      state: next,
    };
  }

  if (
    next.password &&
    !next.companyName &&
    shouldIgnoreForSlotFilling(rawInput, next)
  ) {
    const langCode = scriptedLang(next);
    return advance(
      'company_name',
      assistantMessage(langCode, 'passwordSavedCompanyName')
    );
  }

  switch (next.phase) {
    case 'language': {
      if (next.awaitingLanguageName && input) {
        next.chatLanguage = 'other';
        next.chatLanguageCustom = input.trim();
        next.awaitingLanguageName = false;
      } else {
        const pick = LANGUAGE_OPTIONS.find(
          (l) =>
            input.toLowerCase() === l.label.toLowerCase() ||
            input.toLowerCase() === l.code ||
            (l.code !== 'other' && input.toLowerCase().includes(l.label.toLowerCase()))
        );
        if (pick?.code === 'other') {
          if (!aiConfigured()) {
            return {
              assistantMessage: uiString('en', 'moreLanguagesNeedAi'),
              quickReplies: languageQuickReplyLabels(),
              state: { ...next, chatLanguage: undefined, awaitingLanguageName: false },
            };
          }
          next.awaitingLanguageName = true;
          return {
            assistantMessage: assistantMessage('en', 'languageOtherPrompt'),
            quickReplies: [],
            state: { ...next, chatLanguage: undefined },
          };
        }
        if (pick) {
          next.chatLanguage = pick.code;
          next.awaitingLanguageName = false;
        } else if (input) {
          return {
            assistantMessage: appendOptionsToMessage(
              assistantMessage(next.chatLanguage, 'languageTapFirst'),
              'language',
              next
            ),
            quickReplies: languageQuickReplyLabels(),
            state: { ...next, chatLanguage: undefined, awaitingLanguageName: false },
          };
        }
      }
      if (!next.chatLanguage) {
        return {
          assistantMessage: appendOptionsToMessage(
            ONBOARDING_LANGUAGE_PROMPT,
            'language',
            next
          ),
          quickReplies: languageQuickReplyLabels(),
          state: next,
        };
      }
      const lang = next.chatLanguage;
      if (!isScriptedChatLang(lang) && !aiConfigured()) {
        return {
          assistantMessage: uiString(
            isScriptedChatLang(lang) ? lang : 'en',
            'moreLanguagesNeedAi'
          ),
          quickReplies: languageQuickReplyLabels(),
          state: { ...next, chatLanguage: undefined },
        };
      }
      const langCode = isScriptedChatLang(lang) ? lang : asScriptedChatLang('en');
      const turned = advance('choose_plan', uiString(langCode, 'choosePlanPrompt'));
      return choosePlanEmbed(turned.state, turned.assistantMessage, []);
    }
    case 'choose_plan': {
      const langCode = scriptedLang(next);
      const embedded = choosePlanEmbed(
        next,
        uiString(langCode, rawInput ? 'choosePlanInvalid' : 'choosePlanPrompt')
      );
      return rawInput ? markValidationTurn(embedded) : markPromptTurn(embedded);
    }
    case 'account_email': {
      const langCode = scriptedLang(next);
      if (next.socialProfileEditMode && next.socialEditPhase === 'email') {
        const baselineEmail = next.socialEditOriginalEmail?.trim() || next.email?.trim() || '';
        if (rawInput?.trim()) {
          const parsed = parseEmailInput(rawInput);
          if (!parsed.ok) {
            return markValidationTurn({
              assistantMessage: messageForQuickReplyIntent(
                { kind: 'invalid', reason: 'email' },
                next.chatLanguage
              ),
              quickReplies: [],
              state: next,
            });
          }
          const previousEmail = baselineEmail || next.email;
          next.email = parsed.value;
          next = reconcileAuthModeAfterEmailEdit(next, previousEmail, parsed.value);
          next = clearSocialProfileEditMode(next);
          if (next.authMode === 'password') {
            return advance('account_password', uiString(langCode, 'accountPasswordPrompt'));
          }
          return advance(
            'company_name',
            assistantMessage(langCode, 'companyNamePrompt')
          );
        }
        const current = next.email?.trim() || '—';
        return {
          assistantMessage: `${uiString(langCode, 'accountEmailPrompt')}\n(${current})`,
          quickReplies: [],
          state: next,
        };
      }
      if (rawInput) {
        if (isOwnerEmailMyAccountIntent(rawInput, next.chatLanguage)) {
          const email = next.pendingOwnerEmail || next.ownerEmailRegistration?.email;
          if (email) {
            next.email = email;
            next.pendingOwnerEmail = undefined;
            next.ownerEmailUseExistingAccount = true;
            next.ownerEmailRegistration = {
              email,
              available: false,
              checkedAt: Date.now(),
            };
            return advance('account_password', uiString(langCode, 'accountPasswordPrompt'));
          }
        }
        if (isOwnerEmailDifferentIntent(rawInput, next.chatLanguage)) {
          next.pendingOwnerEmail = undefined;
          next.email = undefined;
          next.ownerEmailRegistration = undefined;
          next.ownerEmailUseExistingAccount = false;
          const opts = onboardingOptionsForPhase('account_email', next);
          return {
            assistantMessage: uiString(langCode, 'ownerEmailTypePrompt'),
            quickReplies: opts.options,
            state: next,
          };
        }

        const intent = interpretQuickReply(rawInput, 'account_email', next);
        if (intent.kind === 'ask_typed' || intent.kind === 'example_email') {
          return {
            assistantMessage: messageForQuickReplyIntent(intent, next.chatLanguage),
            quickReplies: [],
            state: next,
          };
        }
        if (intent.kind === 'invalid') {
          const opts = onboardingOptionsForPhase('account_email', next);
          return markValidationTurn({
            assistantMessage: messageForQuickReplyIntent(intent, next.chatLanguage),
            quickReplies: opts.options,
            state: next,
          });
        }
        if (intent.kind === 'value') {
          if (isOwnerEmailMyAccountIntent(intent.value, next.chatLanguage)) {
            const email = next.pendingOwnerEmail || next.ownerEmailRegistration?.email;
            if (email) {
              next.email = email;
              next.pendingOwnerEmail = undefined;
              next.ownerEmailUseExistingAccount = true;
              next.ownerEmailRegistration = {
                email,
                available: false,
                checkedAt: Date.now(),
              };
              return advance('account_password', uiString(langCode, 'accountPasswordPrompt'));
            }
          }
          if (isOwnerEmailDifferentIntent(intent.value, next.chatLanguage)) {
            next.pendingOwnerEmail = undefined;
            next.email = undefined;
            next.ownerEmailRegistration = undefined;
            next.ownerEmailUseExistingAccount = false;
            const opts = onboardingOptionsForPhase('account_email', next);
            return {
              assistantMessage: uiString(langCode, 'ownerEmailTypePrompt'),
              quickReplies: opts.options,
              state: next,
            };
          }
          const parsed = parseEmailInput(intent.value);
          if (!parsed.ok) {
            const opts = onboardingOptionsForPhase('account_email', next);
            return markValidationTurn({
              assistantMessage: messageForQuickReplyIntent(
                { kind: 'invalid', reason: 'email' },
                next.chatLanguage
              ),
              quickReplies: opts.options,
              state: next,
            });
          }
          const stamp = next.ownerEmailRegistration;
          const fresh =
            stamp?.email === parsed.value &&
            stamp.checkedAt &&
            Date.now() - stamp.checkedAt < 10 * 60 * 1000;
          if (!fresh) {
            if (stamp?.email === parsed.value && stamp.available === false) {
              return {
                assistantMessage: uiString(langCode, 'ownerEmailAlreadyRegisteredChat'),
                quickReplies: ownerEmailTakenQuickReplyLabels(next.chatLanguage),
                state: {
                  ...next,
                  pendingOwnerEmail: parsed.value,
                  email: undefined,
                },
              };
            }
            if (stamp?.email === parsed.value && stamp.available === true) {
              const previousEmail = next.email;
              next.email = parsed.value;
              next = reconcileAuthModeAfterEmailEdit(next, previousEmail, parsed.value);
              next.pendingOwnerEmail = undefined;
              next.ownerEmailUseExistingAccount = false;
              return advance('account_names', uiString(langCode, 'accountFirstNamePrompt'));
            }
            return {
              assistantMessage: uiString(langCode, 'ownerEmailRecheckRequired'),
              quickReplies: [],
              state: next,
            };
          }
          if (!stamp.available) {
            return {
              assistantMessage: uiString(langCode, 'ownerEmailAlreadyRegisteredChat'),
              quickReplies: ownerEmailTakenQuickReplyLabels(next.chatLanguage),
              state: {
                ...next,
                pendingOwnerEmail: parsed.value,
                email: undefined,
              },
            };
          }
          const previousEmail = next.email;
          next.email = parsed.value;
          next = reconcileAuthModeAfterEmailEdit(next, previousEmail, parsed.value);
          next.pendingOwnerEmail = undefined;
          next.ownerEmailUseExistingAccount = false;
          return advance('account_names', uiString(langCode, 'accountFirstNamePrompt'));
        }
      }
      const opts = onboardingOptionsForPhase('account_email', next);
      return {
        assistantMessage: uiString(langCode, 'accountEmailPrompt'),
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'social_confirm': {
      const langCode = scriptedLang(next);
      if (rawInput) {
        if (isSocialConfirmYesIntent(rawInput, next.chatLanguage)) {
          next = applySocialConfirmYes(next);
          if (next.phase === 'company_name') {
            return advance(
              'company_name',
              assistantMessage(langCode, 'companyNamePrompt')
            );
          }
          return advance(
            'account_names',
            uiString(
              langCode,
              next.firstName?.trim() ? 'accountLastNamePrompt' : 'accountFirstNamePrompt'
            )
          );
        }
        if (isSocialConfirmEditIntent(rawInput, next.chatLanguage)) {
          next = applySocialConfirmEdit(next);
          const currentFirst = next.firstName?.trim();
          const editPrompt = currentFirst
            ? `${uiString(langCode, 'accountFirstNamePrompt')}\n(${currentFirst})`
            : uiString(langCode, 'accountFirstNamePrompt');
          return advance('account_names', editPrompt);
        }
      }
      return {
        assistantMessage: socialConfirmAssistantMessage(next),
        quickReplies: [
          socialConfirmYesLabel(next.chatLanguage),
          socialConfirmEditLabel(next.chatLanguage),
        ],
        state: next,
      };
    }
    case 'account_names': {
      const langCode = scriptedLang(next);
      if (next.ownerEmailUseExistingAccount && next.authMode !== 'social') {
        return advance('account_password', uiString(langCode, 'accountPasswordPrompt'));
      }
      const socialEdit = Boolean(next.socialProfileEditMode);
      const editStep = next.socialEditPhase ?? 'first_name';
      // Two separate questions: first name, then surname. Never asked together.
      const askingSurname = socialEdit
        ? editStep === 'last_name'
        : Boolean(next.firstName?.trim());
      if (rawInput?.trim()) {
        const parsed = parseOwnerAccountName(rawInput);
        if (!parsed) {
          return markValidationTurn({
            assistantMessage: uiString(
              langCode,
              askingSurname ? 'accountLastNameInvalid' : 'accountFirstNameInvalid'
            ),
            quickReplies: [],
            state: next,
          });
        }
        if (socialEdit) {
          if (editStep === 'first_name') {
            next.firstName = parsed;
            next.socialEditPhase = 'last_name';
            const current = next.lastName?.trim();
            return {
              assistantMessage: current
                ? `${uiString(langCode, 'accountLastNamePrompt')}\n(${current})`
                : uiString(langCode, 'accountLastNamePrompt'),
              quickReplies: [],
              state: next,
            };
          }
          if (editStep === 'last_name') {
            next.lastName = parsed;
            next.socialEditPhase = 'email';
            next.phase = 'account_email';
            const currentEmail = next.email?.trim() || '—';
            return {
              assistantMessage: `${uiString(langCode, 'accountEmailPrompt')}\n(${currentEmail})`,
              quickReplies: [],
              state: next,
            };
          }
        }
        if (!askingSurname) {
          next.firstName = parsed;
          return {
            assistantMessage: uiString(langCode, 'accountLastNamePrompt'),
            quickReplies: [],
            state: next,
          };
        }
        next.lastName = parsed;
        if (next.authMode === 'social') {
          return advance(
            'company_name',
            assistantMessage(langCode, 'companyNamePrompt')
          );
        }
        return advance('account_password', uiString(langCode, 'accountPasswordPrompt'));
      }
      if (
        !socialEdit &&
        next.firstName?.trim() &&
        next.lastName?.trim()
      ) {
        if (next.authMode === 'social') {
          return advance(
            'company_name',
            assistantMessage(langCode, 'companyNamePrompt')
          );
        }
        return advance('account_password', uiString(langCode, 'accountPasswordPrompt'));
      }
      if (socialEdit && editStep === 'first_name') {
        const current = next.firstName?.trim();
        return {
          assistantMessage: current
            ? `${uiString(langCode, 'accountFirstNamePrompt')}\n(${current})`
            : uiString(langCode, 'accountFirstNamePrompt'),
          quickReplies: [],
          state: next,
        };
      }
      if (socialEdit && editStep === 'last_name') {
        const current = next.lastName?.trim();
        return {
          assistantMessage: current
            ? `${uiString(langCode, 'accountLastNamePrompt')}\n(${current})`
            : uiString(langCode, 'accountLastNamePrompt'),
          quickReplies: [],
          state: next,
        };
      }
      return {
        assistantMessage: uiString(
          langCode,
          askingSurname ? 'accountLastNamePrompt' : 'accountFirstNamePrompt'
        ),
        quickReplies: [],
        state: next,
      };
    }
    case 'account_password': {
      const langCode = scriptedLang(next);
      if (next.password) {
        return advance(
          'company_name',
          `${uiString(langCode, 'passwordSaved')}. ${assistantMessage(langCode, 'companyNamePrompt')}`
        );
      }
      return {
        assistantMessage: '',
        quickReplies: [],
        state: next,
      };
    }
    case 'company_name': {
      const langCode = scriptedLang(next);
      if (slotInput) {
        const followUp = typedIntentReply(slotInput, 'company_name', next);
        if (followUp) return followUp;
        const intent = interpretQuickReply(slotInput, 'company_name', next);
        if (intent.kind === 'value' && intent.value.trim()) {
          next.companyName = intent.value.trim();
        }
      }
      if (!next.companyName) {
        const opts = onboardingOptionsForPhase('company_name', next);
        return {
          assistantMessage: assistantMessage(langCode, 'companyNamePrompt'),
          quickReplies: opts.options,
          state: next,
        };
      }
      return advance(
        'what_you_sell',
        assistantMessage(scriptedLang(next), 'loveItBusinessType', { name: next.companyName })
      );
    }
    case 'what_you_sell': {
      if (slotInput) {
        const followUp = typedIntentReply(slotInput, 'what_you_sell', next);
        if (followUp) return followUp;
        const intent = interpretQuickReply(slotInput, 'what_you_sell', next);
        if (intent.kind === 'value' && intent.value.trim()) {
          next.whatYouSell = intent.value.trim();
          next = applyNewsBusinessSelection(next);
        }
      }
      if (!next.whatYouSell) {
        const opts = onboardingOptionsForPhase('what_you_sell', next);
        return {
          assistantMessage: assistantMessage(scriptedLang(next), 'whatTypeSite'),
          quickReplies: opts.options,
          state: next,
        };
      }
      next = applyNewsBusinessSelection(next);
      next.description = next.whatYouSell;
      const langAfterSell = scriptedLang(next);
      next.contextCollectField = nextContextField(next) || 'target_customers';
      const field = next.contextCollectField as ContextCollectField;
      return advance(
        'business_context',
        businessContextIntroMessage(langAfterSell, contextPrompt(field, langAfterSell))
      );
    }
    case 'business_context': {
      const langCode = scriptedLang(next);
      const field = (next.contextCollectField as ContextCollectField) || nextContextField(next) || 'target_customers';
      if (!slotInput) {
        next.contextCollectField = field;
        const opts = onboardingOptionsForPhase('business_context', next);
        return {
          assistantMessage: contextPrompt(field, langCode),
          quickReplies: opts.options,
          state: next,
        };
      }
      if (slotInput && field) {
        if (field === 'social' && !isOnboardingSkipIntent(slotInput, next.chatLanguage)) {
          const url = parseHttpUrlInput(slotInput);
          if (!url.ok) {
            return markValidationTurn({
              assistantMessage: messageForQuickReplyIntent(
                { kind: 'invalid', reason: 'url' },
                next.chatLanguage
              ),
              quickReplies: onboardingOptionsForPhase('business_context', next).options,
              state: next,
            });
          }
          next = applyContextInput(next, field, url.value);
        } else {
          next = applyContextInput(next, field, slotInput);
        }
        next.contextCollectField = nextContextField(next) || undefined;
      }
      if (!isBusinessContextComplete(next)) {
        const nextField = nextContextField(next);
        if (!nextField) {
          next.contextCollectField = undefined;
        } else {
          next.contextCollectField = nextField;
          const opts = onboardingOptionsForPhase('business_context', next);
          return {
            assistantMessage: contextPrompt(nextField, langCode),
            quickReplies: opts.options,
            state: next,
          };
        }
      }
      next.contextCollectField = undefined;
      if (isNewsSite(next)) {
        const { state: withPlan, mention } = recordPaidExtra(next, 'plan_news');
        next = withPlan;
        const pub = next.companyName || 'your publication';
        const intro = mention
          ? assistantMessage(langCode, 'newsCoverageAreasWithPlan', {
              planMention: mention,
              name: pub,
            })
          : assistantMessage(langCode, 'newsCoverageAreas', { name: pub });
        return advance('news_coverage', intro);
      }
      return advance('address', uiString(langCode, 'addressIntroPrompt'));
    }
    case 'news_coverage': {
      if (rawInput && isOnboardingSkipIntent(rawInput, scriptedLang(next))) {
        next.newsCoverageSkipped = true;
        return advance(
          'news_sections',
          assistantMessage(scriptedLang(next), 'newsSectionsPrompt')
        );
      }
      if (slotInput) next.newsCoverageAreas = slotInput;
      if (!next.newsCoverageAreas) {
        return {
          assistantMessage: assistantMessage(scriptedLang(next), 'newsTownsPrompt'),
          quickReplies: [],
          state: next,
        };
      }
      return advance(
        'news_sections',
        assistantMessage(scriptedLang(next), 'newsSectionsPrompt')
      );
    }
    case 'news_sections': {
      if (rawInput && isOnboardingSkipIntent(rawInput, scriptedLang(next))) {
        next.newsSectionsSkipped = true;
        return advance(
          'news_editors',
          assistantMessage(scriptedLang(next), 'newsEditorsPrompt')
        );
      }
      if (slotInput) next.newsSectionsRaw = slotInput;
      if (!next.newsSectionsRaw) {
        return {
          assistantMessage: assistantMessage(scriptedLang(next), 'newsSectionsListPrompt'),
          quickReplies: [],
          state: next,
        };
      }
      return advance(
        'news_editors',
        assistantMessage(scriptedLang(next), 'newsEditorsPrompt')
      );
    }
    case 'news_editors': {
      if (rawInput && isOnboardingSkipIntent(rawInput, scriptedLang(next))) {
        next.newsEditorsSkipped = true;
        const langAfterNews = scriptedLang(next);
        return advance('address', uiString(langAfterNews, 'addressIntroPrompt'));
      }
      if (slotInput) next.newsEditorsRaw = slotInput;
      if (!next.newsEditorsRaw) {
        return {
          assistantMessage: assistantMessage(scriptedLang(next), 'newsEditorsMinPrompt'),
          quickReplies: [],
          state: next,
        };
      }
      const langAfterNews = scriptedLang(next);
      return advance('address', uiString(langAfterNews, 'addressIntroPrompt'));
    }
    case 'address': {
      const langCode = scriptedLang(next);
      const parts = { ...(next.addressParts ?? {}) };

      if (rawInput) {
        const intent = interpretQuickReply(rawInput, 'address', next);
        if (intent.kind === 'value' && intent.value === '__online_only__') {
          parts.onlineOnly = true;
          next.addressParts = parts;
          next.addressLine = formatAddressLine(parts);
          next.addressCollectField = undefined;
          return advance('contact', uiString(langCode, 'contactIntroPrompt'));
        }
        if (intent.kind === 'value' && intent.value === '__skip_field__') {
          if (next.addressCollectField === 'suburb') parts.suburbSkipped = true;
          if (next.addressCollectField === 'postal') parts.postalSkipped = true;
        } else {
          const merged = applyAddressInput(parts, rawInput, next.addressCollectField);
          Object.assign(parts, merged);
        }
        next.addressParts = parts;
      }

      if (isAddressComplete({ addressParts: parts, addressLine: next.addressLine })) {
        if (!next.addressLine) next.addressLine = formatAddressLine(parts);
        next.addressCollectField = undefined;
        return advance('contact', uiString(langCode, 'contactIntroPrompt'));
      }

      const missing = nextAddressField(parts);
      if (!missing) {
        next.addressLine = formatAddressLine(parts);
        next.addressCollectField = undefined;
        return advance('contact', uiString(langCode, 'contactIntroPrompt'));
      }

      const firstAddressTurn =
        !rawInput &&
        !parts.street &&
        !parts.city &&
        !parts.onlineOnly &&
        !parts.suburb &&
        !parts.postalCode;
      if (firstAddressTurn) {
        const introOpts = onboardingOptionsForPhase('address', next);
        return {
          assistantMessage: uiString(langCode, 'addressIntroPrompt'),
          quickReplies: introOpts.options,
          state: { ...next, addressParts: parts },
        };
      }

      next.addressCollectField = missing;
      const opts = onboardingOptionsForPhase('address', next);
      return {
        assistantMessage: addressPrompt(langCode, missing),
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'contact': {
      const langCode = scriptedLang(next);
      if (rawInput && /email\s*,\s*phone|phone\s*,\s*email/i.test(rawInput.trim())) {
        next.contactCollectField = 'phone';
        const opts = onboardingOptionsForPhase('contact', next);
        return {
          assistantMessage: uiString(langCode, 'contactPhonePrompt'),
          quickReplies: opts.options,
          state: next,
        };
      }
      const intent = rawInput ? interpretQuickReply(rawInput, 'contact', next) : null;

      if (rawInput && intent?.kind === 'value' && intent.value === '__use_owner_email__') {
        next.contactEmail = next.email;
        next.contactCollectField = 'phone';
      } else if (rawInput && intent?.kind === 'value' && intent.value === '__contact_email_and_phone__') {
        if (!next.contactEmail && next.email) next.contactEmail = next.email;
        next.contactCollectField = 'phone';
      } else if (rawInput && intent?.kind === 'value' && intent.value === '__contact_skip__') {
        if (next.contactCollectField === 'phone') {
          next.contactPhoneSkipped = true;
        } else {
          next.contactStepSkipped = true;
          if (next.email && !next.contactEmail) next.contactEmail = next.email;
        }
      } else if (rawInput) {
        const text = (normalizedInput || rawInput).trim();
        if (applyContactFieldsFromText(next, text)) {
          // comma-separated email + phone in one message
        } else if (intent?.kind === 'invalid') {
          const field = next.contactCollectField === 'phone' ? 'phone' : 'email';
          return markValidationTurn({
            assistantMessage: messageForQuickReplyIntent(
              { kind: 'invalid', reason: field },
              next.chatLanguage
            ),
            quickReplies: onboardingOptionsForPhase('contact', next).options,
            state: next,
          });
        }
        if (isUseOwnerEmailContactIntent(text, next.email)) {
          next.contactEmail = next.email;
          next.contactCollectField = 'phone';
        } else if (intent?.kind === 'value') {
          const emailParsed = parseEmailInput(text);
          const phoneParsed = parseSaPhoneInput(text);
          if (emailParsed.ok && !next.contactEmail) {
            next.contactEmail = emailParsed.value;
            if (!phoneParsed.ok) next.contactCollectField = 'phone';
          } else if (phoneParsed.ok) {
            next.contactPhone = phoneParsed.value;
            if (
              !next.contactPhoneRegistration ||
              next.contactPhoneRegistration.phone !== phoneParsed.value
            ) {
              next.contactPhoneRegistration = contactPhoneRegistrationStamp(
                phoneParsed.value,
                true
              );
            }
          }
        }
      }

      if (isContactComplete(next)) {
        next.contactCollectField = undefined;
        return advance('brand_colors', assistantMessage(langCode, 'pickBrandColoursPicker'));
      }

      const opts = onboardingOptionsForPhase('contact', next);
      if (next.contactCollectField === 'phone' || (next.contactEmail && !next.contactPhone && !next.contactPhoneSkipped)) {
        if (!next.contactCollectField) next.contactCollectField = 'phone';
        const phoneOpts = onboardingOptionsForPhase('contact', next);
        return {
          assistantMessage: uiString(langCode, 'contactPhonePrompt'),
          quickReplies: phoneOpts.options,
          state: next,
        };
      }
      return {
        assistantMessage: uiString(langCode, 'contactIntroPrompt'),
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'social': {
      const langCode = scriptedLang(next);
      if (rawInput) {
        const followUp = typedIntentReply(rawInput, 'social', next);
        if (followUp) {
          if (/facebook/i.test(rawInput)) next.socialAwaitingLink = 'facebook';
          if (/instagram/i.test(rawInput)) next.socialAwaitingLink = 'instagram';
          return { ...followUp, state: next, quickReplies: [] };
        }
      }
      const text = (normalizedInput || rawInput).trim();
      const intent = text ? interpretQuickReply(text, 'social', next) : null;
      if (intent?.kind === 'invalid') {
        return markValidationTurn({
          assistantMessage: messageForQuickReplyIntent(intent, next.chatLanguage),
          quickReplies: [],
          state: next,
        });
      }
      if (next.socialAwaitingLink && text) {
        const url = parseHttpUrlInput(text);
        if (url.ok) {
          next.social = {
            ...next.social,
            ...(next.socialAwaitingLink === 'facebook' ? { facebook: url.value } : {}),
            ...(next.socialAwaitingLink === 'instagram' ? { instagram: url.value } : {}),
          };
          next.socialAwaitingLink = undefined;
          return advance('brand_colors', assistantMessage(langCode, 'pickBrandColourStorefront'));
        }
        return markValidationTurn({
          assistantMessage: messageForQuickReplyIntent(
            { kind: 'invalid', reason: 'url' },
            next.chatLanguage
          ),
          quickReplies: [],
          state: next,
        });
      }
      if (isOnboardingSkipIntent(text, next.chatLanguage) || text === 'skip') {
        next.socialAwaitingLink = undefined;
        return advance('brand_colors', assistantMessage(langCode, 'pickBrandColourStorefront'));
      }
      if (text && !next.socialAwaitingLink) {
        const url = parseHttpUrlInput(text);
        if (url.ok) {
          next.social = {
            ...(url.value.match(/facebook\.com/i) ? { facebook: url.value } : {}),
            ...(url.value.match(/instagram\.com/i) ? { instagram: url.value } : {}),
            ...(url.value.match(/linkedin\.com/i) ? { linkedin: url.value } : {}),
          };
          return advance('brand_colors', assistantMessage(langCode, 'pickBrandColourStorefront'));
        }
        if (text.length > 0) {
          return markValidationTurn({
            assistantMessage: messageForQuickReplyIntent(
              { kind: 'invalid', reason: 'url' },
              next.chatLanguage
            ),
            quickReplies: onboardingOptionsForPhase('social', next).options,
            state: next,
          });
        }
      }
      const opts = onboardingOptionsForPhase('social', next);
      return {
        assistantMessage: next.socialAwaitingLink
          ? uiString(langCode, 'socialUrlPrompt')
          : assistantMessage(langCode, 'socialLinksIntro'),
        quickReplies: next.socialAwaitingLink ? [] : opts.options,
        state: next,
      };
    }
    case 'brand_colors': {
      const langCode = scriptedLang(next);
      if (rawInput) {
        const followUp = typedIntentReply(rawInput, 'brand_colors', next);
        if (followUp) return followUp;
      }
      const text = (normalizedInput || rawInput).trim();

      if (text === BRAND_COLORS_UNDO) {
        if (next.brandColorUndo) {
          next.brandColor = next.brandColorUndo.primary;
          next.secondaryColor = next.brandColorUndo.accent;
          next.selectedPaletteId = next.brandColorUndo.paletteId;
        }
        next.brandColorsConfirmed = false;
        return {
          assistantMessage: assistantMessage(langCode, 'pickBrandColoursPicker'),
          quickReplies: [],
          state: next,
        };
      }

      if (text === BRAND_COLORS_CONTINUE) {
        if (!next.brandColorsConfirmed || !next.brandColor) {
          return {
            assistantMessage: assistantMessage(langCode, 'pickBrandColoursPicker'),
            quickReplies: [],
            state: next,
          };
        }
        if (!next.brandingStep) next.brandingStep = 'logo_intro';
        return {
          assistantMessage: assistantMessage(langCode, 'logoTimeIntro'),
          quickReplies: onboardingOptionsForPhase('logo', next).options,
          state: { ...next, phase: 'logo' },
        };
      }

      const patch = text ? applyBrandColorsFromMessage(text, next) : null;
      if (patch) {
        next.brandColorUndo = snapshotBrandColors(next) ?? {
          primary: next.brandColor || '#64748B',
          accent: next.secondaryColor || '#94A3B8',
          paletteId: next.selectedPaletteId,
        };
        Object.assign(next, patch);
        next.brandColorsConfirmed = true;
        return {
          assistantMessage: assistantMessage(langCode, 'brandColorsConfirmedAck'),
          quickReplies: [],
          state: next,
        };
      }

      if (!text) {
        return {
          assistantMessage: assistantMessage(
            langCode,
            next.brandColorsConfirmed ? 'brandColorsChangeHint' : 'pickBrandColoursPicker'
          ),
          quickReplies: [],
          state: next,
        };
      }

      return {
        assistantMessage: assistantMessage(langCode, 'pickBrandColoursPicker'),
        quickReplies: [],
        state: next,
      };
    }
    case 'logo': {
      const langCode = scriptedLang(next);
      if (!next.brandingStep) next.brandingStep = 'logo_intro';
      const step = next.brandingStep;
      let pricingNote = '';

      if (rawInput && isBrandColorProtocolMessage(rawInput)) {
        return {
          assistantMessage: assistantMessage(
            langCode,
            step.startsWith('banner') ? 'bannerIntro' : 'logoIntroShort'
          ),
          quickReplies: onboardingOptionsForPhase('logo', next).options,
          state: next,
        };
      }

      const goLayout = () => {
        Object.assign(next, clearBrandImageTransientsForKind(next, 'logo'));
        Object.assign(next, clearBrandImageTransientsForKind(next, 'banner'));
        next.brandingStep = undefined;
        next.generatedLogoCandidates = undefined;
        next.generatedBannerCandidates = undefined;
        next.layoutOptionsOffered = HOMEPAGE_LAYOUTS.map((l) => l.id);
        return advance('layout', layoutPickerBody(langCode));
      };

      const startBanner = () => {
        Object.assign(next, clearBrandImageTransientsForKind(next, 'logo'));
        next.brandingStep = 'banner_intro';
        const opts = onboardingOptionsForPhase('logo', next);
        return {
          assistantMessage: assistantMessage(langCode, 'bannerIntro'),
          quickReplies: opts.options,
          state: next,
        };
      };

      if (rawInput) {
        const intent = interpretQuickReply(rawInput, 'logo', next);
        const val = intent.kind === 'value' ? intent.value : '';

        if (step === 'logo_describe') {
          if (val === LOGO_NOTES_SKIP_TOKEN || isOnboardingSkipIntent(rawInput, next.chatLanguage)) {
            const keepNotes = Boolean(next.logoDescribeRegenerate && next.logoGenerationNotes);
            return startLogoImageGenerationTurn(
              next,
              langCode,
              keepNotes ? next.logoGenerationNotes : undefined
            );
          }
          if (val === LOGO_NOTES_BUSINESS_NAME_TOKEN) {
            const name = sanitizeLogoGenerationNotes(next.companyName || '');
            return startLogoImageGenerationTurn(next, langCode, name || undefined);
          }
          if (val && !val.startsWith('data:image')) {
            const typed = sanitizeLogoGenerationNotes(val);
            return startLogoImageGenerationTurn(next, langCode, typed || undefined);
          }
        }

        if (step === 'banner_describe') {
          if (
            val === BANNER_NOTES_USE_SUGGESTION_TOKEN ||
            val === BANNER_NOTES_SKIP_TOKEN ||
            isOnboardingSkipIntent(rawInput, next.chatLanguage)
          ) {
            const choice =
              val === BANNER_NOTES_USE_SUGGESTION_TOKEN ? 'suggestion' : 'skip';
            const notes = bannerNotesForGeneration(next, choice);
            return startBannerImageGenerationTurn(next, langCode, notes);
          }
          if (val && !val.startsWith('data:image')) {
            const typed = sanitizeLogoGenerationNotes(val);
            return startBannerImageGenerationTurn(
              next,
              langCode,
              bannerNotesForGeneration(next, 'typed', typed)
            );
          }
        }

        if (val === '__gen_logo__') {
          Object.assign(next, openLogoDescribeStep(next, { regenerate: false }));
          return {
            assistantMessage: assistantLogoDescribeMessage(next.chatLanguage, {
              regenerate: false,
            }),
            quickReplies: logoDescribeQuickReplyLabels(next.chatLanguage),
            state: next,
          };
        }

        if (val === REGEN_LOGO_TOKEN) {
          Object.assign(next, openLogoDescribeStep(next, { regenerate: true }));
          return {
            assistantMessage: assistantLogoDescribeMessage(next.chatLanguage, {
              regenerate: true,
              existingNotes: next.logoGenerationNotes,
            }),
            quickReplies: logoDescribeQuickReplyLabels(next.chatLanguage),
            state: next,
          };
        }

        if (val === '__gen_banner__') {
          Object.assign(next, openBannerDescribeStep(next, { regenerate: false }));
          return {
            assistantMessage: assistantBannerDescribeMessage(next, { regenerate: false }),
            quickReplies: bannerDescribeQuickReplyLabels(next.chatLanguage),
            state: next,
          };
        }

        if (val === REGEN_BANNER_TOKEN) {
          Object.assign(next, openBannerDescribeStep(next, { regenerate: true }));
          return {
            assistantMessage: assistantBannerDescribeMessage(next, {
              regenerate: true,
              existingNotes: next.bannerGenerationNotes,
            }),
            quickReplies: bannerDescribeQuickReplyLabels(next.chatLanguage),
            state: next,
          };
        }

        if (val === ONBOARDING_USE_LOGO_TOKEN) {
          if (next.logoDataUrl && step.startsWith('logo')) {
            return startBanner();
          }
        }
        if (val === ONBOARDING_USE_BANNER_TOKEN) {
          if (
            next.bannerDataUrl &&
            (step.startsWith('banner') || step === 'banner_pick')
          ) {
            return goLayout();
          }
        }

        const brandingUpload = brandingImageUploadPayload(rawInput, next);
        if (
          brandingUpload?.kind === 'banner' &&
          shouldApplyBrandingImageUpload('banner', step, rawInput)
        ) {
          Object.assign(next, clearBrandImageTransientsForKind(next, 'banner'));
          next.bannerDataUrl = brandingUpload.dataUrl;
          return goLayout();
        }
        if (
          brandingUpload?.kind === 'logo' &&
          shouldApplyBrandingImageUpload('logo', step, rawInput)
        ) {
          Object.assign(next, clearBrandImageTransientsForKind(next, 'logo'));
          next.logoDataUrl = brandingUpload.dataUrl;
          next.generatedLogoCandidates = undefined;
          return startBanner();
        }

        if (val === '__branding_skip__' || isOnboardingSkipIntent(rawInput, next.chatLanguage)) {
          if (step.startsWith('banner') || step === 'banner_intro') {
            return goLayout();
          }
          return startBanner();
        }

        if (val === '__upload_logo__' || val === '__upload_banner__') {
          return {
            assistantMessage: assistantMessage(langCode, 'uploadImageHint'),
            quickReplies: [],
            state: next,
          };
        }

        if (step === 'logo_pick' && next.generatedLogoCandidates?.includes(rawInput)) {
          Object.assign(next, clearBrandImageTransientsForKind(next, 'logo'));
          next.logoDataUrl = rawInput;
          next.generatedLogoCandidates = undefined;
          return startBanner();
        }
        if (step === 'banner_pick' && next.generatedBannerCandidates?.includes(rawInput)) {
          Object.assign(next, clearBrandImageTransientsForKind(next, 'banner'));
          next.bannerDataUrl = rawInput;
          next.generatedBannerCandidates = undefined;
          return goLayout();
        }
      }

      const opts = onboardingOptionsForPhase('logo', next);
      const introMsg = assistantBrandingStepIntro(langCode, step, next);
      return {
        assistantMessage: introMsg,
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'layout': {
      const langLayout = scriptedLang(next);
      const text = (normalizedInput || rawInput).trim();

      if (text === LAYOUT_UNDO) {
        if (next.layoutUndo) {
          next.layout = next.layoutUndo.layout;
          next.headerVariant = next.layoutUndo.headerVariant;
          next.footerVariant = next.layoutUndo.footerVariant;
        }
        next.layoutConfirmed = false;
        return {
          assistantMessage: layoutPickerBody(langLayout),
          quickReplies: [],
          state: next,
        };
      }

      if (text === LAYOUT_CONTINUE) {
        if (!next.layoutConfirmed || !next.layout) {
          return {
            assistantMessage: layoutPickerBody(langLayout),
            quickReplies: [],
            state: next,
          };
        }
        next.pageContentCollect = nextPageContentKey(next) || undefined;
        const firstPage = nextPageContentKey(next);
        if (!firstPage) {
          return afterLayoutContentPhase(next, langLayout, advance);
        }
        return advance('page_content', pageContentPrompt(firstPage, langLayout));
      }

      const layoutMeta = text.match(/^layout:([a-z]+)(?:;header=([a-z]+))?(?:;footer=([a-z]+))?/i);
      if (layoutMeta) {
        if (next.layout) {
          next.layoutUndo = {
            layout: next.layout,
            headerVariant: next.headerVariant || 'balanced',
            footerVariant: next.footerVariant || 'standard',
          };
        }
        next.layout = layoutMeta[1] as StoreLayoutId;
        if (layoutMeta[2]) next.headerVariant = layoutMeta[2] as OnboardingState['headerVariant'];
        if (layoutMeta[3]) next.footerVariant = layoutMeta[3] as OnboardingState['footerVariant'];
        if (!next.headerVariant) next.headerVariant = 'balanced';
        if (!next.footerVariant) next.footerVariant = 'standard';
        next.layoutConfirmed = true;
        return {
          assistantMessage: assistantMessage(langLayout, 'layoutConfirmedAck'),
          quickReplies: [],
          state: next,
        };
      }

      if (!text) {
        return {
          assistantMessage: layoutPickerBody(langLayout),
          quickReplies: [],
          state: next,
        };
      }

      const pick = parseLayoutChoice(text);
      if (pick) {
        if (next.layout) {
          next.layoutUndo = {
            layout: next.layout,
            headerVariant: next.headerVariant || 'balanced',
            footerVariant: next.footerVariant || 'standard',
          };
        }
        next.layout = pick;
        if (!next.headerVariant) next.headerVariant = 'balanced';
        if (!next.footerVariant) next.footerVariant = 'standard';
        next.layoutConfirmed = true;
        return {
          assistantMessage: assistantMessage(langLayout, 'layoutConfirmedAck'),
          quickReplies: [],
          state: next,
        };
      }

      return {
        assistantMessage: layoutPickerBody(langLayout),
        quickReplies: [],
        state: next,
      };
    }
    case 'page_content': {
      const langCode = scriptedLang(next);
      const key = next.pageContentCollect || nextPageContentKey(next);
      if (!key) {
        return afterLayoutContentPhase(next, langCode, advance);
      }
      if (next.pageContentWriteAwaitingKey) {
        const awaiting = next.pageContentWriteAwaitingKey;
        const text = (slotInput || rawInput).trim();
        const langPage = next.chatLanguage;
        if (isPageContentWriteIntent(text, langPage)) {
          next = applyPageHeroDraft(next, awaiting, undefined);
        } else {
          const notes =
            isPageContentSkipIntent(text, langPage) ||
            isOnboardingSkipIntent(rawInput || '', langPage)
              ? undefined
              : text || undefined;
          next = applyPageHeroDraft(next, awaiting, notes);
        }
        next.pageContentWriteAwaitingKey = undefined;
        next.pageContentCollect = nextPageContentKey(next) || undefined;
        const nextKey = nextPageContentKey(next);
        if (nextKey) {
          next.pageContentCollect = nextKey;
          const opts = onboardingOptionsForPhase('page_content', next);
          return {
            assistantMessage: pageContentPrompt(nextKey, langCode),
            quickReplies: opts.options,
            state: next,
          };
        }
        syncAboutFromPageContent(next);
        return afterLayoutContentPhase(next, langCode, advance);
      }
      if (!slotInput) {
        next.pageContentCollect = key;
        const opts = onboardingOptionsForPhase('page_content', next);
        return {
          assistantMessage: pageContentPrompt(key, langCode),
          quickReplies: opts.options,
          state: next,
        };
      }
      const text = (slotInput || rawInput).trim();
      const langPage = next.chatLanguage;
      if (isPageContentWriteIntent(text, langPage)) {
        next.pageContentWriteAwaitingKey = key;
        return {
          assistantMessage: pageContentWriteBriefPrompt(key, langCode),
          quickReplies: onboardingOptionsForPhase('page_content', next).options,
          state: next,
        };
      } else if (isPageContentSkipIntent(text, langPage)) {
        next.pageContentSkipped = { ...next.pageContentSkipped, [key]: true };
        next.pageContentCollect = nextPageContentKey(next) || undefined;
      } else if (text) {
        const parsed = parsePageContentTriple(text);
        if (parsed) {
          next.pageContent = { ...next.pageContent, [key]: parsed };
          next.pageContentCollect = nextPageContentKey(next) || undefined;
        } else {
          next.pageContent = {
            ...next.pageContent,
            [key]: {
              title: key === 'about' ? 'About' : key === 'contact' ? 'Contact' : 'Shop',
              heading: text.length > 80 ? `${text.slice(0, 77)}…` : text,
              intro: text,
            },
          };
          next.pageContentCollect = nextPageContentKey(next) || undefined;
        }
      }
      const nextKey = nextPageContentKey(next);
      if (nextKey) {
        next.pageContentCollect = nextKey;
        const opts = onboardingOptionsForPhase('page_content', next);
        return {
          assistantMessage: pageContentPrompt(nextKey, langCode),
          quickReplies: opts.options,
          state: next,
        };
      }
      syncAboutFromPageContent(next);
      return afterLayoutContentPhase(next, langCode, advance);
    }
    case 'products': {
      const langCode = scriptedLang(next);
      if (next.productCollectStep === undefined && next.products.length === 0 && !next.productsSkipped) {
        next.productCollectStep = 'intro';
      }
      let step = next.productCollectStep || 'intro';
      const draft = draftProductFromState(next);

      if (rawInput) {
        const intent = interpretQuickReply(rawInput, 'products', next);
        const val = intent.kind === 'value' ? intent.value : '';

        if (val === '__products_later__' || isAddLaterIntent(rawInput, next.chatLanguage)) {
          if (step === 'intro' && next.products.length === 0) {
            next.productsSkipped = true;
          }
          next.productCollectStep = undefined;
          next.productDraft = undefined;
          next.aboutContent = aboutContentForState(next);
          return advance('optional_extras', beginOptionalExtrasMessage(next));
        }

        if (val === '__products_another__' || isAddAnotherProductIntent(rawInput, next.chatLanguage)) {
          next.productDraft = {};
          next.productCollectStep = 'name';
          step = 'name';
        } else if (
          val === '__products_use_draft__' ||
          isUseDraftDescriptionIntent(rawInput, next.chatLanguage)
        ) {
          draft.description = draft.descriptionDraft || draft.description;
          next.productDraft = draft;
          next.productCollectStep = 'category';
          step = 'category';
        } else if (val === '__skip_optional__') {
          if (step === 'category') {
            draft.categoryName = undefined;
            next.productDraft = draft;
            next.productCollectStep = 'photo';
            step = 'photo';
          } else if (step === 'photo') {
            next.productCollectStep = 'stock';
            step = 'stock';
          } else if (step === 'stock') {
            const blocked = productLimitBlockedTurn(next);
            if (blocked) return blocked;
            const saved = finalizeDraftAsProduct(draft);
            if (saved) next.products.push(saved);
            next.productDraft = undefined;
            next.productCollectStep = 'after_item';
            step = 'after_item';
          }
        } else if (step === 'intro' && rawInput.trim()) {
          draft.name = rawInput.trim();
          next.productDraft = draft;
          next.productCollectStep = 'price';
          step = 'price';
        } else if (step === 'name' && rawInput.trim()) {
          draft.name = rawInput.trim();
          next.productDraft = draft;
          next.productCollectStep = 'price';
          step = 'price';
        } else if (step === 'price') {
          const parsedPrice = parsePrice(rawInput);
          if (!parsedPrice.price) {
            return {
              assistantMessage:
                parsedPrice.error ||
                uiString(langCode, 'productsPricePrompt'),
              quickReplies: [],
              state: next,
            };
          }
          draft.price = parsedPrice.price;
          draft.descriptionDraft = buildDescriptionDraft(
            next,
            draft.name?.trim() || 'this item'
          );
          next.productDraft = draft;
          next.productCollectStep = 'description';
          step = 'description';
        } else if (step === 'description' && rawInput.trim()) {
          draft.ownerDescriptionInput = rawInput.trim();
          draft.descriptionDraft = rawInput.trim();
          next.productDraft = draft;
          next.productCollectStep = 'description_confirm';
          step = 'description_confirm';
        } else if (step === 'description_confirm' && rawInput.trim()) {
          draft.description =
            rawInput.trim() || draft.ownerDescriptionInput?.trim() || draft.descriptionDraft?.trim() || '';
          next.productDraft = draft;
          next.productCollectStep = 'category';
          step = 'category';
        } else if (step === 'category' && rawInput.trim()) {
          draft.categoryName = rawInput.trim();
          next.productDraft = draft;
          next.productCollectStep = 'photo';
          step = 'photo';
        } else if (step === 'photo') {
          if (isDataImageUrl(rawInput)) {
            draft.imageDataUrl = rawInput;
          } else if (rawInput === ONBOARDING_PRODUCT_IMAGE_TOKEN && next.productDraft?.imageDataUrl) {
            draft.imageDataUrl = next.productDraft.imageDataUrl;
          } else if (rawInput.trim()) {
            const url = parseHttpUrlInput(rawInput.trim());
            if (!url.ok) {
              return {
                assistantMessage: uiString(langCode, 'productsPhotoPrompt'),
                quickReplies: onboardingOptionsForPhase('products', next).options,
                state: next,
              };
            }
            draft.imageDataUrl = url.value;
          }
          next.productDraft = draft;
          next.productCollectStep = 'stock';
          step = 'stock';
        } else if (step === 'stock' && rawInput.trim()) {
          draft.stockNote = rawInput.trim();
          const blocked = productLimitBlockedTurn(next);
          if (blocked) return blocked;
          const saved = finalizeDraftAsProduct(draft);
          if (saved) next.products.push(saved);
          next.productDraft = undefined;
          next.productCollectStep = 'after_item';
          step = 'after_item';
        }
      }

      if (isProductsPhaseComplete(next) && (next.products.length > 0 || next.productsSkipped)) {
        next.aboutContent = aboutContentForState(next);
        const summary = formatPaidExtrasSummary(next);
        const msg = summary
          ? assistantMessage(langCode, 'productsAllSetWithExtras', { extras: summary })
          : assistantMessage(langCode, 'productsAllSet');
        return advance('optional_extras', beginOptionalExtrasMessage(next));
      }

      const opts = onboardingOptionsForPhase('products', next);
      return {
        assistantMessage: productStepPrompt(langCode, next, step),
        quickReplies: opts.options,
        state: next,
      };
    }
    case 'optional_extras':
    case 'feature_consent': {
      if (
        (rawInput === OPTIONAL_EXTRAS_SKIP_TOKEN ||
          rawInput === OPTIONAL_EXTRAS_CONTINUE_TOKEN) &&
        !next.optionalExtrasCompleted
      ) {
        if (rawInput === OPTIONAL_EXTRAS_SKIP_TOKEN) {
          next = applyOptionalExtrasSelection(next, []);
        }
      }
      if (!next.optionalExtrasCompleted) {
        return {
          assistantMessage: beginOptionalExtrasMessage(next),
          quickReplies: [],
          state: { ...next, phase: 'optional_extras' },
        };
      }
      return afterOptionalExtrasSaved(next, advance);
    }
    case 'calcom_booking_link': {
      const langCal = scriptedLang(next);
      if (rawInput?.trim()) {
        const parsed = parseHttpUrlInput(rawInput.trim());
        if (!parsed.ok) {
          return markValidationTurn({
            assistantMessage: assistantMessage(langCal, 'calcomBookingInvalid'),
            quickReplies: [],
            state: next,
          });
        }
        next.calcomBookingUrl = parsed.value;
      }
      if (!next.calcomBookingUrl) {
        return {
          assistantMessage: assistantMessage(langCal, 'calcomBookingAsk'),
          quickReplies: [],
          state: next,
        };
      }
      if (next.featureConsent?.custom_domain === true && !next.requestedCustomDomain) {
        return advance(
          'custom_domain_name',
          assistantMessage(langCal, 'customDomainAsk')
        );
      }
      if (next.featureConsent?.online_card_checkout === true && !next.paymentProviderChoice) {
        return advance(
          'payments_providers',
          paymentsProviderPromptLocalized(next.chatLanguage)
        );
      }
      return advanceToAnswerReview(
        advance,
        assistantMessage(langCal, 'featureChoicesSaved'),
        langCal
      );
    }
    case 'custom_domain_name': {
      const langDom = scriptedLang(next);
      const priceList = supportedDomainPricesList(langDom);
      if (!rawInput?.trim()) {
        return {
          assistantMessage: assistantMessage(langDom, 'customDomainTypePrompt', { priceList }),
          quickReplies: [],
          state: next,
        };
      }
      const quoted = quoteCustomDomain(rawInput);
      if (!quoted.ok) {
        const cleared = applyCustomDomainQuoteToState(next, null);
        if (quoted.error === 'unsupported_tld') {
          return markValidationTurn({
            assistantMessage: assistantMessage(langDom, 'customDomainUnsupportedTld', {
              priceList,
            }),
            quickReplies: [],
            state: { ...cleared, phase: 'custom_domain_name' },
          });
        }
        if (quoted.error === 'invalid_host') {
          return markValidationTurn({
            assistantMessage: assistantMessage(langDom, 'customDomainInvalidHost', { priceList }),
            quickReplies: [],
            state: { ...cleared, phase: 'custom_domain_name' },
          });
        }
        return {
          assistantMessage: assistantMessage(langDom, 'customDomainTypePrompt', { priceList }),
          quickReplies: [],
          state: cleared,
        };
      }
      Object.assign(next, applyCustomDomainQuoteToState(next, quoted.quote));
      const dnsVars = {
        domain: quoted.quote.domain,
        tld: quoted.quote.tld,
        priceYear: formatDomainPriceZar(quoted.quote.priceZar),
      };
      if (next.featureConsent?.calcom_bookings === true && !next.calcomBookingUrl) {
        return advance('calcom_booking_link', assistantMessage(langDom, 'calcomBookingAsk'));
      }
      if (next.featureConsent?.online_card_checkout === true && !next.paymentProviderChoice) {
        return advance(
          'payments_providers',
          paymentsProviderPromptLocalized(next.chatLanguage)
        );
      }
      const summary = formatPaidExtrasSummary(next);
      return advanceToAnswerReview(
        advance,
        summary
          ? assistantMessage(langDom, 'dnsAfterLaunchWithExtras', { extras: summary, ...dnsVars })
          : assistantMessage(langDom, 'dnsAfterLaunch', dnsVars),
        langDom
      );
    }
    case 'answer_review': {
      const langRev = scriptedLang(next);
      if (/continue to review/i.test(rawInput)) {
        return {
          assistantMessage: '',
          quickReplies: [],
          state: { ...next, phase: 'review' },
        };
      }
      return {
        assistantMessage: assistantMessage(langRev, 'answerReviewGate'),
        quickReplies: localizeOnboardingOptions(['Continue to review'], next.chatLanguage),
        state: next,
      };
    }
    case 'payments_providers': {
      const text = (normalizedInput || rawInput).toLowerCase();
      if (text.includes('payfast') || text === '__pay_payfast__') {
        next.paymentProviderChoice = 'yoco';
      } else if (text.includes('yoco') || text === '__pay_yoco__') {
        next.paymentProviderChoice = 'yoco';
      } else if (/later|decide/.test(text) || text === '__pay_later__') {
        next.paymentProviderChoice = 'undecided';
      } else if (rawInput?.trim()) {
        return {
          assistantMessage: paymentsProviderPromptLocalized(next.chatLanguage),
          quickReplies: onboardingOptionsForPhase('payments_providers', next).options,
          state: next,
        };
      }
      if (!next.paymentProviderChoice) {
        return {
          assistantMessage: paymentsProviderPromptLocalized(next.chatLanguage),
          quickReplies: onboardingOptionsForPhase('payments_providers', next).options,
          state: next,
        };
      }
      const summary = formatPaidExtrasSummary(next);
      const langPay = scriptedLang(next);
      return advanceToAnswerReview(
        advance,
        summary
          ? assistantMessage(langPay, 'paymentsNotedWithExtras', { extras: summary })
          : assistantMessage(langPay, 'paymentsNoted'),
        langPay
      );
    }
    case 'review':
    case 'open_chat': {
      if (/go to review/i.test(rawInput)) {
        return {
          assistantMessage: '',
          quickReplies: [],
          state: { ...next, phase: 'review' },
        };
      }
      // Saving optional extras lands here: the app switches screens itself, so no narration.
      const silent =
        rawInput === OPTIONAL_EXTRAS_CONTINUE_TOKEN || rawInput === OPTIONAL_EXTRAS_SKIP_TOKEN;
      return {
        assistantMessage: silent
          ? ''
          : assistantMessage(scriptedLang(next), 'defaultChangePrompt'),
        quickReplies: onboardingOptionsForPhase('open_chat', next).options,
        state: { ...next, phase: 'open_chat' },
      };
    }
    default:
      return {
        assistantMessage: assistantMessage(scriptedLang(next), 'defaultChangePrompt'),
        state: next,
      };
  }
}