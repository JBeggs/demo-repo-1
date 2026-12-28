import { uiString } from '@/lib/i18n/onboarding-ui';

export const SOCIAL_CONFIRM_YES_TOKEN = '__social_confirm_yes__';
export const SOCIAL_CONFIRM_EDIT_TOKEN = '__social_confirm_edit__';

export function socialConfirmYesLabel(lang: string | undefined): string {
  return uiString(lang, 'socialConfirmYesContinue');
}

export function socialConfirmEditLabel(lang: string | undefined): string {
  return uiString(lang, 'socialConfirmEditDetails');
}

export function isSocialConfirmYesIntent(raw: string, lang: string | undefined): boolean {
  const t = raw.trim();
  return t === SOCIAL_CONFIRM_YES_TOKEN || t === socialConfirmYesLabel(lang);
}

export function isSocialConfirmEditIntent(raw: string, lang: string | undefined): boolean {
  const t = raw.trim();
  return t === SOCIAL_CONFIRM_EDIT_TOKEN || t === socialConfirmEditLabel(lang);
}