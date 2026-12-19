import type { ChatMessage, OnboardingState } from './types';
import { ONBOARDING_LANGUAGE_PROMPT, seedOpeningMessages } from './opening-turn';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { stripOnboardingHintFromBubble } from './onboarding-options';
import { displayUserChatContent, isInternalQuickReplyToken } from './onboarding-user-message';
import { scrubChatMessageContentForServer } from './onboarding-chat-image-sanitize';
import { outboundTokenForImageUpload } from './onboarding-image-upload-turn';
import { isDataImageUrl } from './onboarding-image-attachments';
import { isOnboardingProtocolMessage } from './brand-colors-protocol';
import type { OnboardingPhase } from './types';
import { stripReadOnlyPricingEmbeds } from './onboarding-plan-chat-content';

/** Legacy copy removed from scripted flow — scrub from AI/history. */
const LEGACY_PASSWORD_PROMPT =
  /password you'd like|email address and a password|one line like:\s*you@|MySecurePass|email\s*\/\s*password on one line/i;

const PASSWORD_IN_CHAT =
  /(?:^|[\s,/])(?:password|passwd|passwort|wagwoord|iphasiwedi)\s*[:/]\s*\S+/i;

export function messageAsksForPassword(text: string): boolean {
  return LEGACY_PASSWORD_PROMPT.test(text) || /\bpassword\b.*\bemail\b/i.test(text);
}

export function scrubPasswordFromUserText(text: string): string {
  if (!text.trim()) return text;
  if (PASSWORD_IN_CHAT.test(text)) {
    const email = text.match(/[\w.+-]+@[\w.-]+\.\w+/);
    if (email) return email[0];
    return '[removed sensitive text]';
  }
  const slashPair = text.split(/\s*\/\s*/);
  if (slashPair.length >= 2 && /@/.test(slashPair[0])) {
    return slashPair[0].trim();
  }
  return text;
}

export function sanitizeAssistantReply(
  text: string,
  state: OnboardingState
): string {
  const cleaned = stripOnboardingHintFromBubble(text);
  if (!messageAsksForPassword(cleaned)) return cleaned;
  const lang = state.chatLanguage && state.chatLanguage !== 'other' ? state.chatLanguage : 'en';
  if (!state.chatLanguage) return ONBOARDING_LANGUAGE_PROMPT;
  if (!state.email) return uiString(lang, 'accountEmailPrompt');
  if (!state.firstName?.trim()) return uiString(lang, 'accountFirstNamePrompt');
  if (!state.lastName?.trim()) return uiString(lang, 'accountLastNamePrompt');
  if (!state.password) return uiString(lang, 'accountPasswordPrompt');
  return cleaned.replace(LEGACY_PASSWORD_PROMPT, uiString(lang, 'accountEmailPrompt'));
}

function isLanguageOpening(content: string): boolean {
  return (
    content.includes('Which language would you like') ||
    content.startsWith(ONBOARDING_LANGUAGE_PROMPT.slice(0, 24))
  );
}

function isLegacyIntro(content: string): boolean {
  return (
    messageAsksForPassword(content) ||
    /I'm your site setup assistant/i.test(content) ||
    /site setup assistant.*one question at a time/i.test(content)
  );
}

/** One client-side opening; drop duplicate language intros and legacy password greets. */
export function normalizeOnboardingMessages(
  messages: ChatMessage[],
  opts?: {
    chatLanguage?: string;
    phase?: OnboardingPhase;
    /** Server path only: keep raw internal quick-reply tokens so intents still match. Display paths must not. */
    keepInternalTokens?: boolean;
  }
): ChatMessage[] {
  const seed = seedOpeningMessages();
  let out: ChatMessage[] = [];
  let sawOpening = false;

  for (const m of messages) {
    if (m.role === 'assistant') {
      if (isLegacyIntro(m.content)) {
        if (!sawOpening) {
          out = [...seed];
          sawOpening = true;
        }
        continue;
      }
      if (isLanguageOpening(m.content)) {
        if (!sawOpening) {
          out.push(m.id === 'opening-language' ? m : seed[0]);
          sawOpening = true;
        }
        continue;
      }
    }
    if (m.role === 'assistant') {
      const content = stripOnboardingHintFromBubble(m.content);
      out.push(content === m.content ? m : { ...m, content });
    } else {
      if (isOnboardingProtocolMessage(m.content)) {
        out.push(m);
        continue;
      }
      let content = m.content;
      const trimmedContent = content.trim();
      if (m.imageAttachmentKind) {
        content = displayUserChatContent(content, opts?.chatLanguage, opts?.phase);
      } else if (isDataImageUrl(content)) {
        content = scrubChatMessageContentForServer(content);
      } else if (opts?.keepInternalTokens && isInternalQuickReplyToken(trimmedContent)) {
        content = trimmedContent;
      } else {
        content = displayUserChatContent(content, opts?.chatLanguage, opts?.phase);
      }
      out.push(
        content === m.content && !m.imageAttachmentId ? m : { ...m, content, imageAttachmentId: m.imageAttachmentId }
      );
    }
  }

  if (!sawOpening && out.length === 0) {
    return seed;
  }
  if (!sawOpening && !out.some((m) => m.role === 'assistant')) {
    return stripReadOnlyPricingEmbeds([...seed, ...out]);
  }
  return stripReadOnlyPricingEmbeds(out);
}

export function countAssistantOpenings(messages: ChatMessage[]): number {
  return messages.filter(
    (m) =>
      m.role === 'assistant' &&
      (isLanguageOpening(m.content) || isLegacyIntro(m.content))
  ).length;
}

export function sanitizeMessagesForServer(
  messages: ChatMessage[],
  state: OnboardingState
): ChatMessage[] {
  const normalized = normalizeOnboardingMessages(messages, {
    chatLanguage: state.chatLanguage,
    phase: state.phase,
    keepInternalTokens: true,
  });
  return normalized.map((m) => {
    if (m.role !== 'user') return m;
    let content = scrubPasswordFromUserText(m.content);
    if (m.imageAttachmentKind) {
      content = outboundTokenForImageUpload(m.imageAttachmentKind);
    } else {
      content = scrubChatMessageContentForServer(content, m.imageAttachmentKind);
    }
    if (
      state.phase === 'account_password' &&
      content !== uiString(state.chatLanguage || 'en', 'passwordSaved')
    ) {
      content = uiString(state.chatLanguage || 'en', 'passwordSaved');
    }
    const { imageAttachmentId: _id, imageAttachmentKind: _k, ...rest } = m;
    return content === m.content && !_id ? m : { ...rest, content };
  });
}

export function redactStateForAiPrompt(state: OnboardingState): OnboardingState {
  const {
    password: _p,
    accessToken: _a,
    refreshToken: _r,
    logoDataUrl: _logo,
    bannerDataUrl: _banner,
    generatedLogoCandidates: _gl,
    generatedBannerCandidates: _gb,
    productDraft,
    products,
    ...rest
  } = state;
  return {
    ...rest,
    password: undefined,
    logoDataUrl: undefined,
    bannerDataUrl: undefined,
    generatedLogoCandidates: undefined,
    generatedBannerCandidates: undefined,
    productDraft: productDraft
      ? { ...productDraft, imageDataUrl: undefined }
      : undefined,
    products: products.map((p) => ({ ...p, imageDataUrl: undefined })),
    ...(state.logoDataUrl ? { logoStoredLocally: true as const } : {}),
    ...(state.bannerDataUrl ? { bannerStoredLocally: true as const } : {}),
  };
}