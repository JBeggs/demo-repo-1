import type { OnboardingState } from './types';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { isOnboardingSkipIntent } from './onboarding-intent-resolve';

export type ContextCollectField =
  | 'target_customers'
  | 'tone'
  | 'usp'
  | 'service_area'
  | 'hours'
  | 'social'
  | 'cta';

export const CONTEXT_SKIP = 'Skip';

export const CONTEXT_FIELD_ORDER: ContextCollectField[] = [
  'target_customers',
  'tone',
  'usp',
  'service_area',
  'hours',
  'social',
  'cta',
];

export function contextPrompt(field: ContextCollectField, lang: ScriptedChatLang): string {
  const en: Record<ContextCollectField, string> = {
    target_customers: 'Who do you most want walking through the door?',
    tone: 'How should your brand sound to them?',
    usp: 'What would you tell a friend makes you the better choice?',
    service_area: 'Where do you actually serve customers?',
    hours: 'When are you open or available? (or type Skip)',
    social: 'Any social or website link to show? (or Skip)',
    cta: 'What should the big button on your homepage say? (or Skip)',
  };
  if (lang === 'af') {
    return {
      target_customers: 'Wie wil jy graag by die deur sien instap?',
      tone: 'Hoe moet jou handelsmerk vir hulle klink?',
      usp: 'Wat sal jy ’n vriend vertel wat julle beter laat lyk?',
      service_area: 'Waar dien jy werklik kliënte?',
      hours: 'Wanneer is julle oop of beskikbaar? (of tik Slaan oor)',
      social: 'Enige sosiale of web-skakel om te wys? (of Slaan oor)',
      cta: 'Wat moet die groot knoppie op die tuisblad sê? (of Slaan oor)',
    }[field];
  }
  if (lang === 'zu') {
    return {
      target_customers: 'Ubani ofuna ukumbona engena emnyango?',
      tone: 'Ibhrendi yakho kufanele ibuke kanjani kubo?',
      usp: 'Ungatshelani umngani okwenza nibe ngcono?',
      service_area: 'Nisebenzela kuphi empeleni?',
      hours: 'Nivula nini noma nilungile nini? (noma Yeqa)',
      social: 'Ilinki yokuxhumana noma yesayithi ongayibonisa? (noma Yeqa)',
      cta: 'Kufanele inkinobho enkulu ekhasini lakho lithini? (noma Yeqa)',
    }[field];
  }
  if (lang === 'xh') {
    return {
      target_customers: 'Ngubani ofuna ukumbona engena emnyango?',
      tone: 'Iphawu lakho malithe njani kubo?',
      usp: 'Ungayithatha njani ibali elenza umele kangcono?',
      service_area: 'Usebenzela phi empeleni?',
      hours: 'Ungavuli nini okanye ufumaneka nini? (okanye Yeqa)',
      social: 'Ilinki yonxulumano okanye yesayithi oyifuna ukuyibonisa? (okanye Yeqa)',
      cta: 'Inqaku elikhulu kwiphepha lakho malithini? (okanye Yeqa)',
    }[field];
  }
  return en[field];
}

export function nextContextField(state: OnboardingState): ContextCollectField | null {
  const order = CONTEXT_FIELD_ORDER;
  const start = state.contextCollectField;
  const startIdx = start ? order.indexOf(start as ContextCollectField) : -1;
  for (let i = startIdx + 1; i < order.length; i += 1) {
    const field = order[i];
    if (!contextFieldFilled(state, field)) return field;
  }
  return null;
}

export function contextFieldFilled(state: OnboardingState, field: ContextCollectField): boolean {
  switch (field) {
    case 'target_customers':
      return Boolean(state.targetCustomers) || Boolean(state.contextSkipped?.target_customers);
    case 'tone':
      return Boolean(state.toneOfVoice) || Boolean(state.contextSkipped?.tone);
    case 'usp':
      return Boolean(state.uniqueSellingPoints) || Boolean(state.contextSkipped?.usp);
    case 'service_area':
      return Boolean(state.serviceArea) || Boolean(state.contextSkipped?.service_area);
    case 'hours':
      return Boolean(state.openingHours) || Boolean(state.contextSkipped?.hours);
    case 'social':
      return hasSocialLinks(state) || Boolean(state.contextSkipped?.social);
    case 'cta':
      return Boolean(state.primaryCta) || Boolean(state.contextSkipped?.cta);
    default:
      return false;
  }
}

export function isBusinessContextComplete(state: OnboardingState): boolean {
  return CONTEXT_FIELD_ORDER.every((f) => contextFieldFilled(state, f));
}

export function applyContextInput(
  state: OnboardingState,
  field: ContextCollectField,
  raw: string
): OnboardingState {
  const next = { ...state, contextSkipped: { ...state.contextSkipped } };
  const text = raw.trim();
  if (isOnboardingSkipIntent(text, state.chatLanguage) || text === CONTEXT_SKIP) {
    next.contextSkipped = { ...next.contextSkipped, [field]: true };
    return next;
  }
  if (field === 'target_customers') next.targetCustomers = text;
  if (field === 'tone') next.toneOfVoice = text;
  if (field === 'usp') next.uniqueSellingPoints = text;
  if (field === 'service_area') next.serviceArea = text;
  if (field === 'hours') next.openingHours = text;
  if (field === 'cta') next.primaryCta = text;
  if (field === 'social' && text) {
    next.social = {
      ...(text.match(/facebook\.com/i) ? { facebook: text } : {}),
      ...(text.match(/instagram\.com/i) ? { instagram: text } : {}),
      ...(text.match(/linkedin\.com/i) ? { linkedin: text } : {}),
      ...(!/facebook|instagram|linkedin/i.test(text) && /^https?:\/\//i.test(text)
        ? { website: text }
        : {}),
    };
  }
  return next;
}

function hasSocialLinks(state: OnboardingState): boolean {
  const s = state.social;
  if (!s) return false;
  return Boolean(
    s.facebook || s.instagram || s.twitter || s.linkedin || s.tiktok || s.website
  );
}