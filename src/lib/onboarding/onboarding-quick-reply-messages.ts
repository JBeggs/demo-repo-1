import { uiString } from '@/lib/i18n/onboarding-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import type { QuickReplyIntent } from './onboarding-quick-reply-intent';

export function messageForQuickReplyIntent(
  intent: QuickReplyIntent,
  chatLanguage: string | undefined
): string {
  const lang = asScriptedChatLang(chatLanguage);
  switch (intent.kind) {
    case 'example_email':
      return uiString(lang, 'ownerEmailExampleTap');
    case 'invalid':
      if (intent.reason === 'email') return uiString(lang, 'ownerEmailInvalid');
      if (intent.reason === 'phone') return uiString(lang, 'contactPhoneInvalid');
      return uiString(lang, 'socialUrlInvalid');
    case 'ask_typed':
      if (intent.reason === 'email') return uiString(lang, 'ownerEmailTypePrompt');
      if (intent.reason === 'company') return uiString(lang, 'companyNameTypePrompt');
      if (intent.reason === 'business') return uiString(lang, 'businessTypeTypePrompt');
      if (intent.reason === 'hex') return uiString(lang, 'brandColorTypePrompt');
      if (intent.reason === 'logo') return uiString(lang, 'logoDescribePrompt');
      if (intent.reason === 'social') return uiString(lang, 'socialUrlPrompt');
      return uiString(lang, 'contactTypeDetailsPrompt');
    default:
      return uiString(lang, 'accountEmailPrompt');
  }
}