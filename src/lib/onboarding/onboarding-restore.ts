import type { ChatMessage, OnboardingPhase, OnboardingState } from './types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { onboardingOptionsForPhase, normalizeOnboardingQuickReply } from './onboarding-options';
import {
  LOGO_NOTES_BUSINESS_NAME_TOKEN,
  LOGO_NOTES_SKIP_TOKEN,
  REGEN_LOGO_TOKEN,
  assistantLogoDescribeMessage,
} from './onboarding-logo-generation-turn';
import { assistantBannerDescribeMessage } from './onboarding-banner-generation-turn';
import {
  ONBOARDING_USE_BANNER_TOKEN,
  ONBOARDING_USE_LOGO_TOKEN,
} from './onboarding-image-upload-turn';
import {
  isInternalQuickReplyToken,
  displayInternalQuickReplyToken,
} from './onboarding-user-message';
import {
  isOwnerEmailDifferentIntent,
  isOwnerEmailMyAccountIntent,
} from './onboarding-registration-tokens';
import { resolvePhaseFromAnswers } from './phase-resume';
import { buildOnboardingSelectablePlanCards } from './onboarding-pricing-plans';
import { stripReadOnlyPricingEmbeds } from './onboarding-plan-chat-content';
import {
  ONBOARDING_CHANGE_PLAN_TOKEN,
  parseOnboardingPlanToken,
  planDisplayTitle,
} from './onboarding-plan-selection';
import type { OnboardingPersisted, OnboardingScreen } from './onboarding-persist';
import { brandImageCursorJobIsStale } from './brand-image-job-client';

const PHASE_PIPELINE: OnboardingPhase[] = [
  'language',
  'choose_plan',
  'account_email',
  'social_confirm',
  'account_names',
  'account_password',
  'company_name',
  'what_you_sell',
  'business_context',
  'news_coverage',
  'news_sections',
  'news_editors',
  'address',
  'contact',
  'social',
  'brand_colors',
  'logo',
  'layout',
  'page_content',
  'products',
  'feature_consent',
  'optional_extras',
  'payments_providers',
  'custom_domain_name',
  'calcom_booking_link',
  'answer_review',
  'review',
  'open_chat',
  'complete',
];

const POST_SETUP_LOOP = new Set<OnboardingPhase>(['answer_review', 'review', 'open_chat']);

function phaseIndex(phase: OnboardingPhase): number {
  const i = PHASE_PIPELINE.indexOf(phase);
  return i < 0 ? 0 : i;
}

function inferMessagePhaseHint(content: string): OnboardingPhase | null {
  const t = content.toLowerCase();
  if (/owner account|e-posadres.*eienaars|owner email/i.test(content)) return 'account_email';
  if (
    /describe your logo|logo describe|pick a logo|generating your logo|logo option|banner option|homepage banner/i.test(
      t
    )
  ) {
    return 'logo';
  }
  if (/company name|business name|what do you sell|what you sell/i.test(t)) return 'company_name';
  if (/password/i.test(t) && /8 character|character/i.test(t)) return 'account_password';
  if (/brand colou?r|hex code/i.test(t)) return 'brand_colors';
  if (/layout/i.test(t) && /modern|classic|minimal/i.test(t)) return 'layout';
  return null;
}

export function snapshotTimestampMs(snap: OnboardingPersisted | null | undefined): number {
  if (!snap) return 0;
  if (typeof snap.updatedAt === 'number' && snap.updatedAt > 0) return snap.updatedAt;
  return 0;
}

/** Never merge state from one save and messages from another — pick the newer whole snapshot. */
export function pickNewestOnboardingSnapshot(
  local: OnboardingPersisted | null,
  server: OnboardingPersisted | null
): OnboardingPersisted | null {
  if (!local?.state && !server?.state) return null;
  if (!local?.state) return server;
  if (!server?.state) return local;
  const lt = snapshotTimestampMs(local);
  const st = snapshotTimestampMs(server);
  if (server?.state && local?.state) {
    const serverIdx = phaseIndex(server.state.phase);
    const localIdx = phaseIndex(local.state.phase);
    const bothPostSetup =
      POST_SETUP_LOOP.has(server.state.phase) && POST_SETUP_LOOP.has(local.state.phase);
    if (!bothPostSetup) {
      if (serverIdx > localIdx) return server;
      if (localIdx > serverIdx) return local;
    }
  }
  if (st > lt) return server;
  if (lt > st) return local;
  const lr = local.revision ?? 0;
  const sr = server.revision ?? 0;
  if (sr > lr) return server;
  if (lr > sr) return local;
  return local;
}

export function serverDraftToPersisted(draft: {
  state?: OnboardingState;
  messages?: ChatMessage[];
  screen?: OnboardingScreen;
  updatedAt?: string;
} | null): OnboardingPersisted | null {
  if (!draft?.state) return null;
  const updatedAt = draft.updatedAt ? Date.parse(draft.updatedAt) : 0;
  return {
    version: 1,
    updatedAt: Number.isFinite(updatedAt) ? updatedAt : 0,
    revision: 0,
    state: draft.state,
    messages: draft.messages ?? [],
    screen: (draft.screen as OnboardingScreen) || 'chat',
  };
}

export function detectOnboardingRestoreMismatch(
  state: OnboardingState,
  messages: ChatMessage[]
): boolean {
  const phase = state.phase;
  const phaseIdx = phaseIndex(phase);
  let maxHint = phaseIdx;
  for (const m of messages) {
    if (m.role !== 'assistant') continue;
    const hint = inferMessagePhaseHint(m.content);
    if (hint) maxHint = Math.max(maxHint, phaseIndex(hint));
  }
  if (maxHint > phaseIdx + 1) return true;
  if (phase === 'account_email' && messages.some((m) => m.role === 'assistant' && inferMessagePhaseHint(m.content) === 'logo')) {
    return true;
  }
  return false;
}

function currentStepAssistantMessage(state: OnboardingState): string {
  const lang = state.chatLanguage;
  switch (state.phase) {
    case 'account_email':
      return uiString(lang, 'ownerEmailTypePrompt');
    case 'account_password':
      return uiString(lang, 'accountPasswordPrompt');
    case 'logo': {
      const step = state.brandingStep || 'logo_intro';
      if (step === 'logo_describe') {
        return assistantLogoDescribeMessage(lang, {
          regenerate: state.logoDescribeRegenerate,
          existingNotes: state.logoGenerationNotes,
        });
      }
      if (step === 'banner_describe') {
        return assistantBannerDescribeMessage(state, {
          regenerate: state.bannerDescribeRegenerate,
          existingNotes: state.bannerGenerationNotes,
        });
      }
      if (step === 'logo_pick' && (state.generatedLogoCandidates?.length ?? 0) > 0) {
        return 'Pick a logo option below.';
      }
      return uiString(lang, 'logoDescribeAsk');
    }
    default:
      return uiString(lang, 'inputPlaceholder');
  }
}

function truncateMessagesAheadOfPhase(
  state: OnboardingState,
  messages: ChatMessage[]
): ChatMessage[] {
  const target = phaseIndex(state.phase);
  let cut = messages.length;
  for (let i = 0; i < messages.length; i += 1) {
    const m = messages[i]!;
    if (m.role !== 'assistant') continue;
    const hint = inferMessagePhaseHint(m.content);
    if (hint && phaseIndex(hint) > target) {
      cut = i;
      break;
    }
  }
  return messages.slice(0, cut);
}

function lastAssistantContent(messages: ChatMessage[]): string | undefined {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === 'assistant') return messages[i]!.content;
  }
  return undefined;
}

export function repairOnboardingRestore(input: {
  state: OnboardingState;
  messages: ChatMessage[];
  quickReplies?: string[];
  screen?: OnboardingScreen;
}): {
  state: OnboardingState;
  messages: ChatMessage[];
  quickReplies: string[];
  screen: OnboardingScreen;
  repaired: boolean;
} {
  let state = resolvePhaseFromAnswers(input.state);
  if (state.brandImageCursorJob && brandImageCursorJobIsStale(state.brandImageCursorJob)) {
    state = {
      ...state,
      brandImageCursorJob: undefined,
      brandImageGenerationStartedAt: undefined,
    };
  }
  let messages = [...input.messages];
  let repaired = false;

  if (detectOnboardingRestoreMismatch(state, messages)) {
    messages = truncateMessagesAheadOfPhase(state, messages);
    const prompt = currentStepAssistantMessage(state);
    const last = lastAssistantContent(messages);
    if (!last || !last.includes(prompt.slice(0, Math.min(24, prompt.length)))) {
      messages = [
        ...messages,
        {
          id: `restore-${Date.now()}`,
          role: 'assistant',
          content: prompt,
          createdAt: Date.now(),
        },
      ];
    }
    state = {
      ...state,
      pendingImageGeneration: state.phase === 'logo' ? state.pendingImageGeneration : undefined,
      brandImageCursorJob: state.phase === 'logo' ? state.brandImageCursorJob : undefined,
      imageGenerationError: state.phase === 'logo' ? state.imageGenerationError : undefined,
    };
    repaired = true;
  }

  if (
    state.phase === 'choose_plan' &&
    state.chatLanguage &&
    !messages.some((m) => m.embedPricingPlans && m.pricingPlansSelectable)
  ) {
    const built = buildOnboardingSelectablePlanCards(state.chatLanguage);
    messages = [
      ...messages,
      {
        id: `restore-choose-plan-${Date.now()}`,
        role: 'assistant',
        content: uiString(state.chatLanguage, 'choosePlanPrompt'),
        createdAt: Date.now(),
        embedPricingPlans: true,
        pricingPlansSelectable: true,
        pricingPlansLead: built.lead,
      },
    ];
    repaired = true;
  }

  const opts = onboardingOptionsForPhase(state.phase, state);
  const quickReplies =
    repaired || !input.quickReplies?.length ? opts.options : input.quickReplies;

  return {
    state,
    messages: stripReadOnlyPricingEmbeds(messages),
    quickReplies,
    screen: input.screen ?? 'chat',
    repaired,
  };
}

function isLogoPhaseOnlyToken(normalized: string): boolean {
  return (
    normalized === REGEN_LOGO_TOKEN ||
    normalized === '__gen_logo__' ||
    normalized === '__gen_banner__' ||
    normalized === '__upload_logo__' ||
    normalized === '__upload_banner__' ||
    normalized === LOGO_NOTES_SKIP_TOKEN ||
    normalized === LOGO_NOTES_BUSINESS_NAME_TOKEN ||
    normalized === ONBOARDING_USE_LOGO_TOKEN ||
    normalized === ONBOARDING_USE_BANNER_TOKEN
  );
}

/** Returns false when a chip label belongs to an earlier onboarding step. */
export function isQuickReplyAllowedForState(label: string, state: OnboardingState): boolean {
  const normalized = normalizeOnboardingQuickReply(label, state.phase, state.chatLanguage);
  if (!normalized) return true;
  if (isInternalQuickReplyToken(normalized)) {
    if (state.phase === 'account_email') {
      if (isOwnerEmailMyAccountIntent(normalized, state.chatLanguage)) return true;
      if (isOwnerEmailDifferentIntent(normalized, state.chatLanguage)) return true;
      if (isLogoPhaseOnlyToken(normalized)) return false;
      if (normalized.startsWith('__owner_email')) return true;
    }
    if (isLogoPhaseOnlyToken(normalized) && state.phase !== 'logo') return false;
  }
  if (state.phase === 'account_email') {
    if (/regenerate logo|skip, surprise|generate logo|upload my logo/i.test(label)) return false;
  }
  return true;
}

export type OutboundChatPrepareResult =
  | { ok: true; outbound: string; display: string }
  | { ok: false; reason: 'empty' | 'stale_quick_reply' };

export function prepareOutboundChatMessage(
  text: string,
  state: OnboardingState
): OutboundChatPrepareResult {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, reason: 'empty' };
  if (!isQuickReplyAllowedForState(trimmed, state)) {
    return { ok: false, reason: 'stale_quick_reply' };
  }
  const normalized = normalizeOnboardingQuickReply(trimmed, state.phase, state.chatLanguage);
  const outbound = normalized !== '' ? normalized : trimmed;
  if (!isQuickReplyAllowedForState(outbound, state)) {
    return { ok: false, reason: 'stale_quick_reply' };
  }
  const pickedPlan = parseOnboardingPlanToken(outbound) || parseOnboardingPlanToken(trimmed);
  let display = trimmed;
  if (pickedPlan) {
    display = planDisplayTitle(state.chatLanguage, pickedPlan);
  } else if (trimmed === ONBOARDING_CHANGE_PLAN_TOKEN || outbound === ONBOARDING_CHANGE_PLAN_TOKEN) {
    display = displayInternalQuickReplyToken(ONBOARDING_CHANGE_PLAN_TOKEN, state.chatLanguage);
  } else if (isInternalQuickReplyToken(trimmed)) {
    display = displayInternalQuickReplyToken(trimmed, state.chatLanguage);
  } else if (isInternalQuickReplyToken(outbound)) {
    display = displayInternalQuickReplyToken(outbound, state.chatLanguage);
  }
  return { ok: true, outbound: pickedPlan ? trimmed : outbound, display };
}