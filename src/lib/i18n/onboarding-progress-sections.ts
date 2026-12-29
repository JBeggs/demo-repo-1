import type { ProgressSectionId } from '@/lib/onboarding/onboarding-progress';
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