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
    target_customers:
      'Who are your ideal customers? (describe them in your own words)',
    tone: 'How should your brand sound? (friendly, premium, playful, professional — or describe)',
    usp: 'What makes you different from competitors? (your unique selling points)',
    service_area: 'Where do you serve customers? (suburbs, cities, online nationwide, etc.)',
    hours: 'Opening hours or availability? (describe in your own words, or Skip if not relevant)',
    social:
      'Social links (optional): paste a Facebook, Instagram, or website URL — or Skip',
    cta: 'Main call to action on your site? (your own phrase, or Skip)',
  };
  if (lang === 'af') {
    return {
      target_customers: 'Wie is jou ideale kliënte?',
      tone: 'Hoe moet jou handelsmerk klink?',
      usp: 'Wat maak jou anders as mededingers?',
      service_area: 'Waar bedien jy kliënte?',
      hours: 'Openingstye of beskikbaarheid? (of Slaan oor)',
      social: 'Sosiale skakels (opsioneel) — plak \'n URL of Slaan oor',
      cta: 'Hoof handeling op jou werf? (jou eie frase, of Slaan oor)',
    }[field];
  }
  if (lang === 'zu') {
    return {
      target_customers: 'Ngubani amakhasimende akho afanele?',
      tone: 'Ibhrendi yakho kufanele izwakale kanjani? (lobungane, lomqeqo, lwemfundo — noma chaza)',
      usp: 'Yini eyenza ibhizinisi lakho lihluke kwabanye abathengisi? (izinto ezikhethekile zakho)',
      service_area: 'Usebenzela kuphi amakhasimende?',
      hours: 'Amahora okuvula noma ukutholakala? (noma Yeqa)',
      social: 'Izixhumanisi zokuxhumana (ngokuzithola) — namathisela i-URL noma Yeqa',
      cta: 'Isenzo esiyinhloko esayithini? (amagama akho, noma Yeqa)',
    }[field];
  }
  if (lang === 'xh') {
    return {
      target_customers:
        'Ngubani amakhasimende akho afanelekileyo? (chaza ngamagama akho)',
      tone: 'Ilizwi lebrandi yakho malithe njani? (lumnandi, eliphezulu, elidlikisayo, lobuchwepheshe — okanye chaza)',
      usp: 'Yintoni eyenze ukuba uhlukile kubakhuphisani bakho?',
      service_area: 'Usebenza phi kwakhasimende? (iilali, ama sixeko, ku-intanethi kwilizwe lonke, njl.)',
      hours: 'Amaxesha okuvula okanye ukufumaneka? (chaza, okanye Yeqa)',
      social:
        'Iikhonkco zokunxulumana (ukungafuneki): namathisela i-Facebook, i-Instagram okanye i-URL yesayithi — okanye Yeqa',
      cta: 'Isenzo esiphambili kwisayithi? (amagama akho, okanye Yeqa)',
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