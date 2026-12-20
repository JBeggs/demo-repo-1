import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';

type AiUsageUiKey =
  | 'usageCountLabel'
  | 'tooltipTitle'
  | 'tooltipReset'
  | 'tooltipCounts'
  | 'tooltipCredits'
  | 'ariaUsage';

const EN: Record<AiUsageUiKey, string> = {
  usageCountLabel: '{used} / {limit} AI edits',
  tooltipTitle: 'AI edit allowance',
  tooltipReset: 'Monthly allowance resets on {date}.',
  tooltipCounts:
    'Uses one edit: AI logo, AI banner, and post-launch AI site changes. Setup chat is free.',
  tooltipCredits: 'You also have {credits} purchased pack credits.',
  ariaUsage: '{used} of {limit} AI edits used',
};

const AF: Record<AiUsageUiKey, string> = {
  usageCountLabel: '{used} / {limit} KI-redigeringe',
  tooltipTitle: 'KI-redigeringstoelaat',
  tooltipReset: 'Maandelikse toelaat herstel op {date}.',
  tooltipCounts:
    'Gebruik een redigering: KI-logo, KI-banier, en KI-werfveranderinge na lansering. Opstel-klets is gratis.',
  tooltipCredits: 'Jy het ook {credits} gekoopte pakketkrediete.',
  ariaUsage: '{used} van {limit} KI-redigeringe gebruik',
};

const XH: Record<AiUsageUiKey, string> = {
  usageCountLabel: '{used} / {limit} ukulungiswa nge-AI',
  tooltipTitle: 'Isabelo sokulungiswa nge-AI',
  tooltipReset: 'Isabelo sanyanga sivuselelwa ngo-{date}.',
  tooltipCounts:
    'Kusebenzisa ukulungiswa okukodwa: ilogo ye-AI, ibhena, kunye notshintsho lwesayithi emva kokupapasha. Incoko yokuseta ayihlawulwanga.',
  tooltipCredits: 'Unamakhredithi angu-{credits} ongathengiweyo.',
  ariaUsage: 'Usebenzise {used} kwangu-{limit} ukulungiswa nge-AI',
};

const ZU: Record<AiUsageUiKey, string> = {
  usageCountLabel: '{used} / {limit} ukulungisa nge-AI',
  tooltipTitle: 'Isabelo sokulungisa nge-AI',
  tooltipReset: 'Isabelo sanyangeza ngo-{date}.',
  tooltipCounts:
    'Kusebenzisa okulungise okukodwa: ilogo ye-AI, ibhena, nokushintsha kwesayithi ngemva kokuphuma. Ingxoxo yokusetha imahhala.',
  tooltipCredits: 'Unamakhredithi angu-{credits} esitolo esithengiwe.',
  ariaUsage: 'Usebenzise {used} kwangu-{limit} ukulungisa nge-AI',
};

const MAP: Record<ScriptedChatLang, Record<AiUsageUiKey, string>> = {
  en: EN,
  af: AF,
  zu: ZU,
  xh: XH,
};

export function aiUsageUiString(
  language: string | undefined,
  key: AiUsageUiKey,
  vars?: Record<string, string | number>
): string {
  const code = asScriptedChatLang(language);
  let text = MAP[code][key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

export function formatResetDate(date: Date, language: string | undefined): string {
  const code = asScriptedChatLang(language);
  const locale =
    code === 'af' ? 'af-ZA' : code === 'zu' ? 'zu-ZA' : code === 'xh' ? 'xh-ZA' : 'en-ZA';
  try {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}