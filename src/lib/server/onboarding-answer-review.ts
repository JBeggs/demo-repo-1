import type { OnboardingState } from '@/lib/onboarding/types';
import type { AnswerFixProposal } from '@/lib/onboarding/onboarding-answer-review-types';
import { ruleBasedAnswerFixes } from '@/lib/onboarding/onboarding-answer-audit';
import { contactIsPhoneOnly } from '@/lib/onboarding/onboarding-contact';
import { aiConfigured, chatCompletion } from './ai-client';
import { redactStateForAiPrompt } from '@/lib/onboarding/onboarding-chat-sanitize';
import { coerceAnswerReviewProposalValue } from '@/lib/onboarding/onboarding-answer-review-values';
import { asScriptedChatLang, isScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import {
  ANSWER_REVIEW_LANGUAGE_NAME,
  ANSWER_REVIEW_REASON_KINDS,
  answerReviewFieldLabel,
  answerReviewText,
  isAnswerReviewReasonKind,
  type AnswerReviewReasonKind,
} from '@/lib/i18n/answer-review-copy';
import {
  ANSWER_TEXT_FIELDS,
  answerReviewFieldValue,
  isAnswerReviewField,
} from '@/lib/onboarding/answer-review-fields';
import { answerFixReplacements } from '@/lib/onboarding/answer-fix-propagate';

export type AnswerReviewAiStatus = 'none' | 'ok' | 'failed';

export type AnswerReviewBuildResult = {
  proposals: AnswerFixProposal[];
  usedOwnerAiAllowance: boolean;
  aiStatus: AnswerReviewAiStatus;
  /** Present when proposals were dropped (superuser debug). */
  debugNotes?: string[];
};

function mergeProposals(...lists: AnswerFixProposal[][]): AnswerFixProposal[] {
  const seen = new Set<string>();
  const out: AnswerFixProposal[] = [];
  for (const list of lists) {
    for (const p of list) {
      const key = `${p.field}:${p.currentValue}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...p, id: `fix-${out.length + 1}` });
    }
  }
  return out;
}

function ruleProposals(state: OnboardingState): AnswerFixProposal[] {
  return ruleBasedAnswerFixes(state);
}

export async function aiAnswerProposals(
  state: OnboardingState,
  debugNotes: string[] = []
): Promise<AnswerFixProposal[]> {
  const lang = asScriptedChatLang(state.chatLanguage);
  const languageName = isScriptedChatLang(state.chatLanguage)
    ? ANSWER_REVIEW_LANGUAGE_NAME[lang]
    : state.chatLanguage || 'English';
  const system = `You review onboarding form answers for a South African small-business site builder. The owner answered in ${languageName}.
Return JSON: { "fixes": [ { "field", "suggestedValue", "kind" } ] }
kind is one of: ${ANSWER_REVIEW_REASON_KINDS.join(', ')}. Do not write explanations or labels — only field, suggestedValue and kind.
suggestedValue must be written in ${languageName}, in the same language as the answer, and must be the full corrected text of that field.
Only propose fixes you are confident about: typos, wrong field content (e.g. password text in name), invalid emails/phones/URLs, inconsistencies, missing required page copy.
For a typo, propose one fix at the field where the text was typed; the same correction is applied to every other place that text was copied to.
Never suggest adding or changing contactEmail when the owner chose phone-only contact (contactPhone set, contactEmail empty).
Do not propose changing password. Max 8 fixes.
Field paths: ${ANSWER_TEXT_FIELDS.join(', ')}, email, contactEmail, contactPhone, social.instagram, social.facebook, social.twitter, social.linkedin, social.tiktok, social.website, pageContent.about, pageContent.contact, pageContent.shop.`;

  const { content } = await chatCompletion({
    system,
    messages: [
      {
        role: 'user',
        content: JSON.stringify(redactStateForAiPrompt(state), null, 2),
      },
    ],
    jsonMode: true,
  });

  const parsed = JSON.parse(content) as {
    fixes?: { field: string; suggestedValue: unknown; kind?: string }[];
  };
  const out: AnswerFixProposal[] = [];
  for (const [i, f] of (parsed.fixes || []).entries()) {
    if (!isAnswerReviewField(f.field) || f.field.startsWith('featureConsent')) {
      debugNotes.push(`Dropped AI proposal for unsupported field "${f.field}".`);
      continue;
    }
    // The review compares against what is really stored, never the AI's copy of it.
    const currentValue = answerReviewFieldValue(state, f.field);
    const suggestedValue = coerceAnswerReviewProposalValue(f.suggestedValue, f.field);
    if (!suggestedValue.trim() || suggestedValue.trim() === currentValue.trim()) {
      debugNotes.push(`Dropped AI proposal for "${f.field}": nothing to change.`);
      continue;
    }
    const kind: AnswerReviewReasonKind = isAnswerReviewReasonKind(f.kind) ? f.kind : 'other';
    const pairs = kind === 'typo' ? answerFixReplacements(currentValue, suggestedValue) : [];
    const reason =
      kind === 'typo' && pairs.length
        ? answerReviewText(lang, 'typo', { pairs: pairs.map(([a, b]) => `${a} → ${b}`).join(', ') })
        : answerReviewText(lang, kind === 'typo' ? 'other' : kind);
    out.push({
      id: `ai-${i}`,
      source: 'ai',
      field: f.field,
      fieldLabel: answerReviewFieldLabel(lang, f.field) ?? f.field,
      currentValue,
      suggestedValue,
      reason,
    });
  }
  return out;
}

function dropContactEmailProposalsWhenPhoneOnly(
  state: OnboardingState,
  proposals: AnswerFixProposal[]
): { proposals: AnswerFixProposal[]; debugNotes: string[] } {
  if (!contactIsPhoneOnly(state)) {
    return { proposals, debugNotes: [] };
  }
  const dropped = proposals.filter((p) => p.field === 'contactEmail');
  if (!dropped.length) {
    return { proposals, debugNotes: [] };
  }
  const note = `Dropped ${dropped.length} contactEmail proposal(s): phone-only contact choice.`;
  return {
    proposals: proposals.filter((p) => p.field !== 'contactEmail'),
    debugNotes: [note],
  };
}

export async function buildAnswerReviewProposals(
  state: OnboardingState
): Promise<AnswerReviewBuildResult> {
  if (!aiConfigured()) {
    throw new Error('Answer review requires AI configuration (AI_API_KEY is not set).');
  }

  const rules = ruleProposals(state);
  const aiNotes: string[] = [];
  const aiFixes = await aiAnswerProposals(state, aiNotes);
  const merged = mergeProposals(rules, aiFixes);
  const filtered = dropContactEmailProposalsWhenPhoneOnly(state, merged);
  const debugNotes = [...aiNotes, ...filtered.debugNotes];
  if (debugNotes.length) {
    console.info('[answer-review]', debugNotes.join(' '));
  }
  return {
    proposals: filtered.proposals,
    usedOwnerAiAllowance: false,
    aiStatus: 'ok',
    debugNotes: debugNotes.length ? debugNotes : undefined,
  };
}