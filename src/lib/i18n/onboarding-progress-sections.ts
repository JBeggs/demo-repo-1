import type { ProgressSectionId } from '@/lib/onboarding/onboarding-progress';
import type { OnboardingPhase } from '@/lib/onboarding/types';
import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';

const LABELS: Record<ProgressSectionId, Record<ScriptedChatLang, string>> = {
  account: {
    en: 'Account setup',
    af: 'Rekeningopstelling',
    zu: 'Ukusetha i-akhawunti',
    xh: 'Ukumisela iakhawunti',
  },
  business: {
    en: 'Your business',
    af: 'Jou besigheid',
    zu: 'Ibhizinisi lakho',
    xh: 'Ishishini lakho',
  },
  location: {
    en: 'Location & contact',
    af: 'Ligging & kontak',
    zu: 'Indawo nokuxhumana',
    xh: 'Indawo kunye noqhagamshelwano',
  },
  brand: {
    en: 'Brand',
    af: 'Handelsmerk',
    zu: 'Ibhrendi',
    xh: 'Uphawu',
  },
  layout: {
    en: 'Layout',
    af: 'Uitleg',
    zu: 'Ukuhlelwa',
    xh: 'Uyilo',
  },
  pages: {
    en: 'Pages',
    af: 'Bladsye',
    zu: 'Amakhasi',
    xh: 'Amaphepha',
  },
  catalog: {
    en: 'Products',
    af: 'Produkte',
    zu: 'Imikhiqizo',
    xh: 'Imveliso',
  },
  review: {
    en: 'Review',
    af: 'Hersiening',
    zu: 'Ukubuyekeza',
    xh: 'Uphononongo',
  },
};

const PHASE_LABELS: Partial<Record<OnboardingPhase, Record<ScriptedChatLang, string>>> = {
  optional_extras: {
    en: 'Optional add-ons',
    af: 'Opsionele byvoegings',
    zu: 'Izengezo ezikhethwayo',
    xh: 'Izongezo ezikhethwayo',
  },
  feature_consent: {
    en: 'Optional add-ons',
    af: 'Opsionele byvoegings',
    zu: 'Izengezo ezikhethwayo',
    xh: 'Izongezo ezikhethwayo',
  },
  custom_domain_name: {
    en: 'Custom domain',
    af: 'Pasgemaakte domein',
    zu: 'Isizinda sangokwezifiso',
    xh: 'Isizinda sangokwezifiso',
  },
  payments_providers: {
    en: 'Payment setup',
    af: 'Betalingopstelling',
    zu: 'Ukusetha inkokhelo',
    xh: 'Ukuseta inkokhelo',
  },
  calcom_booking_link: {
    en: 'Booking link',
    af: 'Besprekingskakel',
    zu: 'Isixhumanisi sokubhuka',
    xh: 'Ikhonkci yokubhukisha',
  },
  social: {
    en: 'Social links',
    af: 'Sosiale skakels',
    zu: 'Izixhumanisi zenkundla yokuxhumana',
    xh: 'Iikhonkci zenkqubo yoluntu',
  },
  answer_review: {
    en: 'Answer check',
    af: 'Antwoord-hersiening',
    zu: 'Ukuhlola izimpendulo',
    xh: 'Ukujonga iimpendulo',
  },
  open_chat: {
    en: 'Final questions',
    af: 'Laaste vrae',
    zu: 'Imibuzo yokugcina',
    xh: 'Imibuzo yokugqibela',
  },
  review: {
    en: 'Final review',
    af: 'Laaste hersiening',
    zu: 'Ukubuyekeza kokugcina',
    xh: 'Uphononongo lokugqibela',
  },
  complete: {
    en: 'Complete',
    af: 'Voltooi',
    zu: 'Qedile',
    xh: 'Igqityiwe',
  },
};

export function onboardingProgressPhaseLabel(phase: OnboardingPhase, lang?: string): string {
  const scripted = asScriptedChatLang(lang);
  return PHASE_LABELS[phase]?.[scripted] ?? onboardingProgressSectionLabel('review', lang);
}

export function onboardingProgressSectionLabel(
  sectionId: ProgressSectionId,
  lang?: string
): string {
  const scripted = asScriptedChatLang(lang);
  return LABELS[sectionId][scripted];
}

export function onboardingProgressSetupTitle(lang?: string): string {
  const scripted = asScriptedChatLang(lang);
  const t: Record<ScriptedChatLang, string> = {
    en: 'Set up your site',
    af: 'Stel jou werf op',
    zu: 'Setha isayithi lakho',
    xh: 'Misela isayithi yakho',
  };
  return t[scripted];
}