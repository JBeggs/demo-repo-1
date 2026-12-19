import {
  domainTldPriceRows,
  formatDomainPriceZar,
} from '@/config/domain-pricing';
import type { ScriptedChatLang } from './scripted-chat-lang';

/** Compact list for error messages and plan footnotes, e.g. ".co.za R118.80/yr". */
export function supportedDomainPricesList(lang: ScriptedChatLang): string {
  const perYear: Record<ScriptedChatLang, string> = {
    en: '/yr',
    af: '/jr',
    zu: '/unyaka',
    xh: '/unyaka',
  };
  const suffix = perYear[lang] ?? perYear.en;
  return domainTldPriceRows()
    .map((row) => `.${row.tld} ${formatDomainPriceZar(row.customerPriceZar)}${suffix}`)
    .join(', ');
}

export function customDomainYearlyPricesPlanLine(lang: ScriptedChatLang): string {
  const prices = supportedDomainPricesList(lang);
  const lines: Record<ScriptedChatLang, string> = {
    en: `Domain registration is yearly on top of your plan: ${prices}`,
    af: `Domeinregistrasie is jaarliks bo-op jou plan: ${prices}`,
    zu: `Ukubhaliswa kwesizinda kwanyaka ngaphezu kohlelo lwakho: ${prices}`,
    xh: `Ubhaliso lwesizinda ngonyaka ngaphezu yeplani yakho: ${prices}`,
  };
  return lines[lang] ?? lines.en;
}

export function customDomainPlanIncludesNote(lang: ScriptedChatLang): string {
  const lines: Record<ScriptedChatLang, string> = {
    en: `Custom domain hosting is included on Start and above; domain registration is billed yearly (${supportedDomainPricesList(lang)}).`,
    af: `Pasgemaakte domein-hosting is op Begin en hoër; registrasie word jaarliks gehef (${supportedDomainPricesList(lang)}).`,
    zu: `Ukwakhiwa kwesizinda sakho kufaka ku-Start nangaphezulu; ukubhaliswa kubhadelwa ngonyaka (${supportedDomainPricesList(lang)}).`,
    xh: `Ukwakhiwa kwesizinda esikhethekileyo kubandakanyiweyo ku-Start nangaphezulu; ubhaliso lubhadelwa ngonyaka (${supportedDomainPricesList(lang)}).`,
  };
  return lines[lang] ?? lines.en;
}