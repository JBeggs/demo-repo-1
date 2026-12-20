import { AI_PLANS } from '@/config/ai-allowances';
import { formatZarAmount } from '@/config/zar-format';
import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';

function formatCountWithSpaces(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function newsPriceLabel(): string {
  return formatZarAmount(AI_PLANS.news.priceZar);
}

function newsEditsLabel(): string {
  return formatCountWithSpaces(AI_PLANS.news.monthlyEdits);
}

/** Customer-facing free vs paid intro after language pick. */
export function pricingWelcomeBlurb(language?: string): string {
  const lang = asScriptedChatLang(language);
  const free = AI_PLANS.free.monthlyEdits;
  const start = AI_PLANS.start.priceZar;
  const grow = AI_PLANS.grow.priceZar;
  const business = AI_PLANS.business.priceZar;
  const blurbs: Record<ScriptedChatLang, string> = {
    en:
      `You can build and launch on the Free plan (${free} AI-assisted edits/month). ` +
      `Paid plans (Start R${start}, Grow R${grow}, Business R${business}/month) unlock more AI capacity — no pressure, decide anytime.`,
    af:
      `Jy kan bou en lansering op die Gratis-plan (${free} KI-redigeringe/maand). ` +
      `Betaalde planne (Start R${start}, Grow R${grow}, Business R${business}/maand) gee meer KI-kapasiteit — geen druk nie, besluit enige tyd.`,
    zu:
      `Ungakha futhi uqalise kuFree (${free} ukulungisa nge-AI/inyanga). ` +
      `Amahlelo akhokhelwayo (Start R${start}, Grow R${grow}, Business R${business}/inyanga) avule amandla amaningi e-AI — awudingi ukukhetha manje.`,
    xh:
      `Ungakha kwaye upapashe kwiPhulo lasimahla (${free} ukulungiswa nge-AI/inyanga). ` +
      `Iiplani ezikhokhelwayo (Start R${start}, Grow R${grow}, Business R${business}/inyanga) zivula amandla amaninzi e-AI — akukho ngxiniseko, khetha nanini na.`,
  };
  return blurbs[lang];
}

/** Customer-facing News plan mention (en / af / zu / xh). */
export function newsPlanGentleMention(language?: string): string {
  const price = newsPriceLabel();
  const edits = newsEditsLabel();
  const code = asScriptedChatLang(language);
  if (code === 'af') {
    return `Nuuspublikasie-plan — ${price}/maand met ${edits} KI-redigeringe vir skryf, beelde en sosiale plasings. Gebou vir klein SA-nuuskamers; gradeer net op as jy die ekstra kapasiteit nodig het.`;
  }
  if (code === 'zu') {
    return `Uhlelo lwezindaba — ${price}/inyanga nge-${edits} ukulungisa nge-AI kokubhala, izithombe nezokuxhumana. Kwenzelwe ama-newsroom amancane e-SA; thuthukisa kuphela uma udinga amandla engeziwe.`;
  }
  if (code === 'xh') {
    return `Iplani yabapapashi bezindaba — ${price}/inyanga kunye nokulungiswa okungu-${edits} nge-AI kobhaliso, imifanekiso neeposti zokunxulumana. Yenzelwe ii-newsroom ezincinci eMzantsi Afrika; thuthukisa kuphela xa udinga amandla engeziweyo.`;
  }
  return `News publisher plan — ${price}/month with ${edits} AI edits for writing, images, and social posts. Built for small SA newsrooms; upgrade only if you need the extra capacity.`;
}