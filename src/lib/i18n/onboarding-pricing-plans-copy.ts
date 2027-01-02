import type { AiPlanId } from '@/config/ai-allowances';
import type { PlanFeatureSet } from '@/config/plan-features';
import { AI_PLANS } from '@/config/ai-allowances';
import type { ScriptedChatLang } from './scripted-chat-lang';
import { customDomainYearlyPricesPlanLine } from './custom-domain-pricing-copy';
import { formatPlanPriceLine, formatSetupFeeOnceOffLine } from '@/config/plan-display';
import { formatZaCount, formatZarAmount } from '@/config/zar-format';
import type { BillingInterval } from '@/config/billing-checkout';

function priceLabel(zar: number, lang: ScriptedChatLang): string {
  if (zar === 0) {
    const r0: Record<ScriptedChatLang, string> = {
      en: 'R0',
      af: 'R0',
      zu: 'R0',
      xh: 'R0',
    };
    return r0[lang];
  }
  const formatted = formatZarAmount(zar);
  const perMo: Record<ScriptedChatLang, string> = {
    en: `${formatted}/mo`,
    af: `${formatted}/maand`,
    zu: `${formatted}/inyanga`,
    xh: `${formatted}/inyanga`,
  };
  return perMo[lang];
}

export function pricingPlansChooseLead(lang: ScriptedChatLang): string {
  const leads: Record<ScriptedChatLang, string> = {
    en: 'Choose the plan you want to start on. You can change it later in setup.',
    af: 'Kies die plan waarmee jy wil begin. Jy kan dit later in opstelling verander.',
    zu: 'Khetha uhlelo ofuna ukuqala ngalo. Ungalushintsha kamuva ngesikhathi sokusetha.',
    xh: 'Khetha iplani onqala nayo. Ungayitshintsha kamva ngexesha lokuseta.',
  };
  return leads[lang];
}

export function pricingPlansLead(lang: ScriptedChatLang): string {
  const leads: Record<ScriptedChatLang, string> = {
    en: 'Free to build and launch — compare plans anytime. No pressure to upgrade.',
    af: 'Gratis om te bou en te lanseer — vergelyk planne enige tyd. Geen druk om op te gradeer nie.',
    zu: 'Mahhala ukwakha nokuphuma bukhoma — qhathanisa izinhlelo noma nini. Awudingi ukuthuthukisa manje.',
    xh: 'Simahla ukwakha nokupapasha — thelekisa iiplani nanini na. Akukho ngxiniseko yokuthuthukisa.',
  };
  return leads[lang];
}

export function pricingPlanTitle(
  lang: ScriptedChatLang,
  id: AiPlanId,
  priceZarMonthly: number,
  label: string,
  interval: BillingInterval = 'monthly'
): string {
  void priceZarMonthly;
  void label;
  return formatPlanPriceLine(id, interval, lang);
}

export function pricingPlanCardLines(
  lang: ScriptedChatLang,
  id: AiPlanId,
  f: PlanFeatureSet,
  monthlyEdits: number,
  interval: BillingInterval = 'monthly'
): string[] {
  const builders: Record<AiPlanId, Record<ScriptedChatLang, string[]>> = {
    free: {
      en: [
        `${f.maxSites} site`,
        `Up to ${f.maxProducts} products`,
        'Free web address (your-site.vercel.app)',
        'Cart checkout via WhatsApp or email (no card payment)',
        'Newsletter sign-up (opt-in at setup)',
        `${monthlyEdits} AI-assisted edits/month`,
      ],
      af: [
        `${f.maxSites} werf`,
        `Tot ${f.maxProducts} produkte`,
        'Gratis webadres (your-site.vercel.app)',
        'Mandjie-checkout via WhatsApp of e-pos (geen kaartbetaling nie)',
        'Nuusbrief-intekening (opt-in by opstelling)',
        `${monthlyEdits} KI-redigeringe/maand`,
      ],
      zu: [
        `Isayithi engu-${f.maxSites}`,
        `Kuze kube ${f.maxProducts} imikhiqizo`,
        'Ikheli lewebhu lamahhala (your-site.vercel.app)',
        'I-checkout yekalishi nge-WhatsApp noma i-imeyili (akukho ukukhokha ngekhadi)',
        'Ukubhalisela incwadi yezindaba (ukukhetha ekusethweni)',
        `${monthlyEdits} ukulungisa nge-AI/inyanga`,
      ],
      xh: [
        `Isayithi eyi-${f.maxSites}`,
        `Ukufikelela kwiimveliso ezi-${f.maxProducts}`,
        'Idilesi yasimahla ye-webhu (your-site.vercel.app)',
        'I-checkout yekhalishi nge-WhatsApp okanye i-imeyile (akukho rhokhi yekhadi)',
        'Ukubhalisela incwadi yezindaba (ukhetho ekusetyweni)',
        `${monthlyEdits} ukulungiswa nge-AI/inyanga`,
      ],
    },
    start: {
      en: [
        'Custom domain replaces the free .vercel.app address',
        customDomainYearlyPricesPlanLine('en'),
        'Yoco card checkout',
        `${f.maxProducts} products`,
        'Newsletter sign-up (opt-in at setup)',
        `${monthlyEdits} AI-assisted edits/month`,
      ],
      af: [
        'Pasgemaakte domein vervang die gratis .vercel.app-adres',
        customDomainYearlyPricesPlanLine('af'),
        'Yoco-kaart-checkout',
        `${f.maxProducts} produkte`,
        'Nuusbrief-intekening (opt-in by opstelling)',
        `${monthlyEdits} KI-redigeringe/maand`,
      ],
      zu: [
        'Isizinda sakho sithatha indawo yekheli lemahhala le-.vercel.app',
        customDomainYearlyPricesPlanLine('zu'),
        'Yoco ukukhokha ngekhadi',
        `${f.maxProducts} imikhiqizo`,
        'Ukubhalisela incwadi yezindaba (ukukhetha ekusethweni)',
        `${monthlyEdits} ukulungisa nge-AI/inyanga`,
      ],
      xh: [
        'Isizinda sakho sikhethekileyo sithatha indawo yedilesi yasimahla ye-.vercel.app',
        customDomainYearlyPricesPlanLine('xh'),
        'Yoco-urhokho lwekhadi',
        `${f.maxProducts} iimveliso`,
        'Ukubhalisela incwadi yezindaba (ukhetho ekusetyweni)',
        `${monthlyEdits} ukulungiswa nge-AI/inyanga`,
      ],
    },
    grow: {
      en: [
        `Up to ${f.maxProducts} products`,
        `${monthlyEdits} AI-assisted edits/month`,
        'Optional: Courier Guy shipping (you choose and connect it)',
        'Optional: Cal.com bookings (you choose and connect it)',
      ],
      af: [
        `Tot ${f.maxProducts} produkte`,
        `${monthlyEdits} KI-redigeringe/maand`,
        'Opsioneel: Courier Guy-versending (jy kies en koppel dit)',
        'Opsioneel: Cal.com-besprekings (jy kies en koppel dit)',
      ],
      zu: [
        `Kuze kube ${f.maxProducts} imikhiqizo`,
        `${monthlyEdits} ukulungisa nge-AI/inyanga`,
        'Okukhethwayo: Ukuthumela nge-Courier Guy (ukhetha futhi uxhume)',
        'Okukhethwayo: Ukubhuka nge-Cal.com (ukhetha futhi uxhume)',
      ],
      xh: [
        `Ukufikelela kwiimveliso ezi-${f.maxProducts}`,
        `${monthlyEdits} ukulungiswa nge-AI/inyanga`,
        'Ukhetho: Ukuthumela nge-Courier Guy (ukhetha kwaye udibanise)',
        'Ukhetho: Ukubhukisha nge-Cal.com (ukhetha kwaye udibanise)',
      ],
    },
    business: {
      en: [
        `${monthlyEdits} AI-assisted edits/month`,
        `Up to ${f.maxProducts} products`,
        'Same optional integrations as Grow (Courier Guy, Cal.com — opt in and connect)',
      ],
      af: [
        `${monthlyEdits} KI-redigeringe/maand`,
        `Tot ${f.maxProducts} produkte`,
        'Dieselfde opsionele integrasies as Grow (Courier Guy, Cal.com — kies in en koppel)',
      ],
      zu: [
        `${monthlyEdits} ukulungisa nge-AI/inyanga`,
        `Kuze kube ${f.maxProducts} imikhiqizo`,
        'Izinhlanganiso ezikhethwayo ezifana ne-Grow (Courier Guy, Cal.com — khetha bese uxhuma)',
      ],
      xh: [
        `${monthlyEdits} ukulungiswa nge-AI/inyanga`,
        `Ukufikelela kwiimveliso ezi-${f.maxProducts}`,
        'Imidibaniso ekhethwayo efana neGrow (Courier Guy, Cal.com — khetha uze udibanise)',
      ],
    },
    news: {
      en: [
        `Full news publisher site (Beta)`,
        `${AI_PLANS.news.monthlyEdits.toLocaleString('en-US')} AI edits for writing, images, and social`,
        'Sections, editors, and magazine layout',
        'Our most complete option for publishers',
      ],
      af: [
        'Volledige nuusuitgewer-werf (Beta)',
        `${formatZaCount(AI_PLANS.news.monthlyEdits)} KI-redigeringe vir skryf, beelde en sosiaal`,
        'Afdelings, redakteurs en koerant-uitleg',
        'Ons mees volledige opsie vir uitgewers',
      ],
      zu: [
        'Isayithi sokushicilela izindaba (Beta)',
        `${formatZaCount(AI_PLANS.news.monthlyEdits)} ukulungisa nge-AI kokubhala, izithombe nezokuxhumana`,
        'Izigaba, abahleli kunethayiphi yemagazini',
        'Inketho yethu ephelele kakhulu kubashicileli',
      ],
      xh: [
        'Isayithi sephephandaba eligcweleyo (Beta)',
        `${formatZaCount(AI_PLANS.news.monthlyEdits)} ukulungiswa nge-AI kobhaliso, imifanekiso nezentlalo`,
        'Iimmeko, abahleli kunembonakalo yemagazini',
        'Inketho yethu epheleleyo kakhulu kwabapapashayo',
      ],
    },
  };

  const lines = builders[id][lang];
  return [...lines, formatSetupFeeOnceOffLine(id, interval, lang)];
}