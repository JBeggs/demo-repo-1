import { canonicalizeOnboardingOption, localizeOnboardingOption } from '@/lib/i18n/onboarding-option-copy';
import { asScriptedChatLang, type ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

export const NATIONWIDE_DELIVERY_OPTION = 'Nationwide delivery across South Africa';

/** True when stored “area” is delivery scope copy, not a street or city name. */
export function isDeliveryScopeAreaLabel(area: string): boolean {
  const t = area.trim();
  if (!t) return false;
  const canonical = canonicalizeOnboardingOption(t, 'en');
  if (canonical === NATIONWIDE_DELIVERY_OPTION) return true;
  if (/^online only/i.test(t)) return true;
  if (/nationwide|delivery across|ship(ping)? (nationwide|across)|landwyd|kwazwelonke/i.test(t)) return true;
  if (/south africa|suid-afrika|ningizimu afrika|mzantsi afrika/i.test(t) && t.length > 20) return true;
  return false;
}

function scopeLang(lang: string | undefined): ScriptedChatLang {
  return asScriptedChatLang(lang);
}

/** Localized nationwide / scope sentence for about-page intros. */
export function serviceAreaAboutSentence(lang: string | undefined, area: string): string | null {
  const code = scopeLang(lang);
  const canonical = canonicalizeOnboardingOption(area.trim(), 'en');
  if (canonical === NATIONWIDE_DELIVERY_OPTION || isDeliveryScopeAreaLabel(area)) {
    const templates: Record<ScriptedChatLang, string> = {
      en: 'We deliver nationwide across South Africa.',
      af: 'Ons lewer landswyd regoor Suid-Afrika.',
      zu: 'Siletha kuzwelonke eNingizimu Afrika.',
      xh: 'Siyakuthumela kwilizwe lonke eMzantsi Afrika.',
    };
    return templates[code];
  }
  const localized = localizeOnboardingOption(area.trim(), code) || area.trim();
  const free: Record<ScriptedChatLang, (place: string) => string> = {
    en: (place) => `Based in ${place} — easy to reach when you need us.`,
    af: (place) => `Ons bedien ${place} — maklik om ons te bereik.`,
    // needs native speaker review
    zu: (place) => `Sisebenza e-${place} — kulula ukusifinyelela.`,
    // needs native speaker review
    xh: (place) => `Sisebenza e-${place} — kulula ukufikelela kuthi.`,
  };
  return free[code](localized);
}

/** Localized service-area line for contact page intros. */
export function serviceAreaContactSentence(lang: string | undefined, area: string): string | null {
  const code = scopeLang(lang);
  const canonical = canonicalizeOnboardingOption(area.trim(), 'en');
  if (canonical === NATIONWIDE_DELIVERY_OPTION || isDeliveryScopeAreaLabel(area)) {
    const templates: Record<ScriptedChatLang, string> = {
      en: 'We serve customers across South Africa.',
      af: 'Ons bedien klante regoor Suid-Afrika.',
      zu: 'Sikhonza amakhasimende kuzwelonke eNingizimu Afrika.',
      xh: 'Sinikezela kwabathengi kwilizwe lonke eMzantsi Afrika.',
    };
    return templates[code];
  }
  const localized = localizeOnboardingOption(area.trim(), code) || area.trim();
  const free: Record<ScriptedChatLang, (place: string) => string> = {
    en: (place) => `We serve ${place}.`,
    af: (place) => `Ons bedien ${place}.`,
    // needs native speaker review
    zu: (place) => `Sihlinzeka e-${place}.`,
    // needs native speaker review
    xh: (place) => `Sinikezela kwi-${place}.`,
  };
  return free[code](localized);
}

export function formatShopReadyCtaPhrase(lang: 'en' | 'af' | 'zu' | 'xh', cta: string): string {
  const t = cta.trim().replace(/\?$/,'');
  const lower = t.toLowerCase();
  const fixed: Record<string, Record<'en' | 'af' | 'zu' | 'xh', string>> = {
    'shop now': {
      en: 'Ready to shop?',
      af: 'Gereed om te koop?',
      zu: 'Ukulungele ukuthenga?',
      xh: 'Ukulungele ukuthenga?',
    },
    'get in touch': {
      en: 'Ready to get in touch?',
      af: 'Gereed om kontak te maak?',
      zu: 'Ukulungele ukusithinta?',
      xh: 'Ukulungele ukusithinta?',
    },
  };
  if (fixed[lower]) return fixed[lower][lang];
  const phrase = t.charAt(0).toLowerCase() + t.slice(1);
  // Free-typed CTAs can't be conjugated safely outside English; quote them as the next step.
  return (
    {
      en: `Ready to ${phrase}?`,
      af: `Jou volgende stap: ${t}.`,
      zu: `Isinyathelo sakho esilandelayo: ${t}.`,
      xh: `Inyathelo lakho elilandelayo: ${t}.`,
    }[lang]
  );
}