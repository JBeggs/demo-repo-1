import type { ChatMessage } from '@/lib/onboarding/types';
import type { OnboardingPhase, OnboardingState } from '@/lib/onboarding/types';
import { runScriptedOnboardingTurn } from './onboarding-script';
import { localizeScriptedTurnResult } from './onboarding-ai-i18n';
import { aiConfigured, chatCompletion } from './ai-client';
import { languageLabel } from '@/lib/i18n/onboarding-languages';
import { isScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import {
  appendOptionsToMessage,
  onboardingOptionsForPhase,
} from '@/lib/onboarding/onboarding-options';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { mustChooseLanguageFirst } from '@/lib/onboarding/language-gate';
import {
  messageAsksForPassword,
  redactStateForAiPrompt,
  sanitizeAssistantReply,
  scrubPasswordFromUserText,
} from '@/lib/onboarding/onboarding-chat-sanitize';
import { scrubChatMessageContentForServer } from '@/lib/onboarding/onboarding-chat-image-sanitize';
import { onboardingChatUsesLlm } from './onboarding-chat-ai-path';
import { OnboardingGenerationError } from './onboarding-generation-error';
import type { OnboardingChatTurnResult } from './onboarding-chat-turn';

const UPDATE_STATE_TOOL = {
  type: 'function' as const,
  function: {
    name: 'update_onboarding_state',
    description:
      'Merge onboarding fields. ALL string fields must be English (translate from user). Never set password — password is collected via secure UI only.',
    parameters: {
      type: 'object',
      properties: {
        phase: { type: 'string' },
        chatLanguage: { type: 'string' },
        email: { type: 'string' },
        companyName: { type: 'string' },
        whatYouSell: { type: 'string' },
        description: { type: 'string' },
        addressLine: { type: 'string' },
        contactEmail: { type: 'string' },
        contactPhone: { type: 'string' },
        brandColor: { type: 'string' },
        layout: { type: 'string', enum: ['modern', 'classic', 'minimal', 'bold'] },
      },
    },
  },
};

/** Onboarding phases tied to fields the LLM may set via update_onboarding_state. */
const TOOL_PATCH_COLLECT_PHASE: Partial<Record<keyof OnboardingState, OnboardingPhase>> = {
  chatLanguage: 'language',
  email: 'account_email',
  companyName: 'company_name',
  whatYouSell: 'what_you_sell',
  description: 'what_you_sell',
  addressLine: 'address',
  contactEmail: 'contact',
  contactPhone: 'contact',
  brandColor: 'brand_colors',
  layout: 'layout',
};

const COLLECT_PHASE_ORDER: OnboardingPhase[] = [
  'language',
  'account_email',
  'company_name',
  'what_you_sell',
  'address',
  'contact',
  'brand_colors',
  'layout',
];

function collectPhaseIndex(phase: OnboardingPhase): number {
  const i = COLLECT_PHASE_ORDER.indexOf(phase);
  return i < 0 ? 0 : i;
}

function entryPhaseForToolPatches(
  patchedKeys: Set<string>,
  explicitPhase?: OnboardingPhase
): OnboardingPhase | null {
  if (explicitPhase) return explicitPhase;
  let best: OnboardingPhase | null = null;
  let bestIdx = -1;
  for (const key of patchedKeys) {
    const phase = TOOL_PATCH_COLLECT_PHASE[key as keyof OnboardingState];
    if (!phase) continue;
    const idx = collectPhaseIndex(phase);
    if (idx > bestIdx) {
      bestIdx = idx;
      best = phase;
    }
  }
  return best;
}

function applyOnboardingStateToolCalls(
  resolved: OnboardingState,
  toolCalls: { name: string; arguments: string }[] | undefined
): {
  state: OnboardingState;
  appliedUpdateCalls: number;
  patchedKeys: Set<string>;
  explicitPhase?: OnboardingPhase;
} {
  let state = resolvePhaseFromAnswers({ ...resolved });
  const patchedKeys = new Set<string>();
  let appliedUpdateCalls = 0;
  let explicitPhase: OnboardingPhase | undefined;

  for (const call of toolCalls || []) {
    if (call.name !== 'update_onboarding_state') continue;
    appliedUpdateCalls += 1;
    const patch = JSON.parse(call.arguments) as Partial<OnboardingState>;
    const { password: _drop, ...safe } = patch as Partial<OnboardingState> & { password?: string };
    void _drop;
    for (const key of Object.keys(safe)) {
      patchedKeys.add(key);
    }
    if (safe.phase) {
      explicitPhase = safe.phase;
    }
    state = resolvePhaseFromAnswers({ ...state, ...safe, products: state.products });
  }

  return { state, appliedUpdateCalls, patchedKeys, explicitPhase };
}

function runScriptedOnboardingAfterToolOnlyUpdate(params: {
  messages: ChatMessage[];
  state: OnboardingState;
  patchedKeys: Set<string>;
  explicitPhase?: OnboardingPhase;
}): OnboardingChatTurnResult {
  const scriptedMessages =
    params.messages.length && params.messages[params.messages.length - 1]?.role === 'user'
      ? params.messages.slice(0, -1)
      : params.messages;
  const entryPhase = entryPhaseForToolPatches(params.patchedKeys, params.explicitPhase);
  const scriptedState = entryPhase
    ? { ...params.state, phase: entryPhase }
    : params.state;
  return runScriptedOnboardingTurn(scriptedMessages, scriptedState);
}

function assertAssistantReplyPolicy(assistantMessage: string): void {
  if (messageAsksForPassword(assistantMessage) || /site setup assistant/i.test(assistantMessage)) {
    throw new OnboardingGenerationError(
      'chat_policy_violation',
      'Chat AI returned disallowed content (password or duplicate greeting)',
      'chat_llm'
    );
  }
}

export async function runOnboardingAiTurn(params: {
  messages: ChatMessage[];
  state: OnboardingState;
}): Promise<import('./onboarding-chat-turn').OnboardingChatTurnResult> {
  const resolved = resolvePhaseFromAnswers(params.state);

  const scripted = async () =>
    localizeScriptedTurnResult(runScriptedOnboardingTurn(params.messages, resolved));

  if (!onboardingChatUsesLlm(resolved)) {
    return scripted();
  }

  if (!aiConfigured()) {
    throw new OnboardingGenerationError('ai_not_configured', 'AI_API_KEY is not configured', 'chat_llm');
  }

  const lang = resolved.chatLanguage || 'en';
  const langName =
    lang === 'other' && resolved.chatLanguageCustom?.trim()
      ? resolved.chatLanguageCustom.trim()
      : languageLabel(lang);

  const system = `You are a friendly website onboarding assistant.
- Chat language: ${langName} (${lang}). Reply ONLY in that language.
- Store all business data in ENGLISH via update_onboarding_state (translate user answers).
- Ask ONE question at a time. NEVER ask open-ended without listing concrete choices.
- Language is already chosen. NEVER ask for password in chat — passwords use a masked field only.
- NEVER say "email and password on one line" or similar. Account email in chat only; password is UI-only.
- Do NOT repeat a welcome or "I'm your site setup assistant" intro — the app already showed the language greeting.
- Quick-reply choices are shown as separate UI chips/cards — do NOT duplicate them as bullets in your message and do NOT say "What can I do here?".
- NEVER invent example emails, phone numbers, street addresses, business names, URLs, or prices as suggestions or quick-reply labels. Only intents (Skip, Online only, layout names, etc.) or the user's real data already in state JSON may appear as choices — the app builds buttons.
- Pricing (ZAR): Free plan includes limited monthly AI edits; paid plan prices are only Start R99, Grow R249, Business R449/month and credit packs from project config — never invent other prices. Give a brief free-vs-paid note once early in onboarding, not every step. When the user asks for paid-only capabilities (online payments, extra AI, AI images beyond allowance), mention the configured price/plan gently and let them continue on Free.
- Keep replies short; ask one clear question when collecting a field.
- Collect: company name, business type, address, contact, social (or skip), brand colour hex, layout. Products are collected separately in chat — NEVER invent or suggest product names, prices, or descriptions.
Current state JSON: ${JSON.stringify(redactStateForAiPrompt(resolved))}`;

  const { content, toolCalls } = await chatCompletion({
    system,
    messages: params.messages.map((m) => ({
      role: m.role,
      content:
        m.role === 'user'
          ? scrubPasswordFromUserText(
              scrubChatMessageContentForServer(m.content, m.imageAttachmentKind)
            )
          : m.content,
    })),
    tools: [UPDATE_STATE_TOOL],
  });

  const { state, appliedUpdateCalls, patchedKeys, explicitPhase } = applyOnboardingStateToolCalls(
    resolved,
    toolCalls
  );

  const trimmed = content?.trim() ?? '';

  let turn: OnboardingChatTurnResult;
  if (!trimmed) {
    if (appliedUpdateCalls === 0) {
      throw new OnboardingGenerationError(
        'chat_empty_response',
        'Chat AI returned an empty reply',
        'chat_llm'
      );
    }
    const scripted = runScriptedOnboardingAfterToolOnlyUpdate({
      messages: params.messages,
      state,
      patchedKeys,
      explicitPhase,
    });
    turn = await localizeScriptedTurnResult({
      ...scripted,
      assistantMessage: sanitizeAssistantReply(scripted.assistantMessage, state),
    });
  } else {
    assertAssistantReplyPolicy(trimmed);
    const phase = state.phase;
    const opts = onboardingOptionsForPhase(phase, state);
    const base = sanitizeAssistantReply(trimmed, state);
    turn = await localizeScriptedTurnResult({
      assistantMessage: appendOptionsToMessage(base, phase, state),
      state,
      quickReplies: opts.options,
      validationError: false,
    });
  }

  assertAssistantReplyPolicy(turn.assistantMessage);
  return turn;
}