import type { OnboardingState, PageHeroContent, PageContentKey } from './types';
import { asScriptedChatLang, type ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import {
  canonicalizeOnboardingOption,
  localizeOnboardingOption,
} from '@/lib/i18n/onboarding-option-copy';
import {
  formatShopReadyCtaPhrase,
  serviceAreaAboutSentence,
  serviceAreaContactSentence,
} from './onboarding-public-copy';

export const PAGE_CONTENT_SKIP = 'Skip';
export const PAGE_CONTENT_WRITE = 'Write it for me';

export const PAGE_CONTENT_ORDER: PageContentKey[] = ['about', 'contact', 'shop'];

export function nextPageContentKey(state: OnboardingState): PageContentKey | null {
  const pages = state.pageContent || {};
  const skipped = state.pageContentSkipped || {};
  for (const key of PAGE_CONTENT_ORDER) {
    const hero = pages[key];
    if (hero?.heading && hero.intro) continue;
    if (skipped[key]) continue;
    return key;
  }
  return null;
}

export function isPageContentComplete(state: OnboardingState): boolean {
  return nextPageContentKey(state) === null;
}

export function pageContentPrompt(key: PageContentKey, lang: ScriptedChatLang): string {
  const labels: Record<PageContentKey, string> = {
    about: 'About page',
    contact: 'Contact page',
    shop: 'Products / shop page',
  };
  const write = localizeOnboardingOption(PAGE_CONTENT_WRITE, lang);
  const skip = localizeOnboardingOption(PAGE_CONTENT_SKIP, lang);
  const pageLabels: Record<ScriptedChatLang, Record<PageContentKey, string>> = {
    en: labels,
    af: { about: 'Oor-ons-bladsy', contact: 'Kontakbladsy', shop: 'Produkte / winkelbladsy' },
    zu: { about: 'Ikhasi mayelana', contact: 'Ikhasi lokuxhumana', shop: 'Imikhiqizo / isitolo' },
    xh: {
      about: 'Iphepha leNkcazo',
      contact: 'Iphepha loNxulumano',
      shop: 'Iphepha leMikhiqizo / evenkile',
    },
  };
  const body: Record<ScriptedChatLang, string> = {
    en: `Set the **{page}** title, hero heading, and intro. Type your own, tap **{write}** (free — we draft from what you told us, no AI edit), or **{skip}**.`,
    af: `Stel die **{page}** titel, helde-opskrif en inleiding. Tik jou eie, of kies **{write}** (gratis) of **{skip}**.`,
    zu: `Setha **{page}** isihloko, isihloko se-hero nolayini. Thayipha okwakho, noma khetha **{write}** (mahhala) noma **{skip}**.`,
    xh: `Misela **{page}** isihloko, isihloko se-hero nentshayelelo. Chwetheza eyakho, cofa **{write}** (simahla) okanye **{skip}**.`,
  };
  return body[lang]
    .replace('{page}', pageLabels[lang][key])
    .replace('{write}', write)
    .replace('{skip}', skip);
}

function businessName(state: OnboardingState): string {
  return state.companyName?.trim() || pageLabel(state, 'defaultBusiness');
}

function pageLabel(state: OnboardingState, key: 'defaultBusiness'): string {
  const lang = asScriptedChatLang(state.chatLanguage);
  const t: Record<ScriptedChatLang, string> = {
    en: 'Our business',
    af: 'Ons besigheid',
    zu: 'Ibhizinisi lethu',
    xh: 'Ishishini lethu',
  };
  return t[lang];
}

function isBrandColourLeak(text: string): boolean {
  const t = text.trim();
  if (!t) return true;
  return /brand.colou?r|#[0-9A-Fa-f]{3,8}|palette:|warm amber|indigo|rose\b/i.test(t);
}

/** Rule-based copy in the owner's chat language — does not call AI. */
export function draftPageHero(
  state: OnboardingState,
  key: PageContentKey,
  extraNotes?: string
): PageHeroContent {
  const lang = asScriptedChatLang(state.chatLanguage);
  const name = businessName(state);
  const tone = state.toneOfVoice?.trim();
  const usp = state.uniqueSellingPoints?.trim();
  const customers = state.targetCustomers?.trim();
  // Typed CTAs may already be in the chat language ("Thenga ngoku"); map back to the canonical option.
  const ctaCanonical = canonicalizeOnboardingOption(state.primaryCta?.trim() || 'Get in touch', lang);
  const area = state.serviceArea?.trim() || state.addressLine?.trim();
  const sellRaw = state.whatYouSell?.trim() || state.description?.trim();
  const sell = sellRaw ? localizeOnboardingOption(sellRaw, lang) || sellRaw : undefined;

  if (key === 'about') {
    const introParts = aboutIntroParts(lang, {
      name,
      sell,
      customers,
      usp,
      area,
      tone: tone && !isBrandColourLeak(tone) ? tone : undefined,
    });
    return {
      title: aboutTitle(lang),
      heading: aboutHeading(lang, name),
      intro: introParts.join(' ') || aboutFallback(lang, name),
    };
  }

  if (key === 'contact') {
    const intro = contactIntroParts(lang, {
      name,
      hours: state.openingHours,
      area,
      cta: ctaCanonical,
    });
    return {
      title: contactTitle(lang),
      heading: contactHeading(lang, name),
      intro,
    };
  }

  const intro = shopIntroParts(lang, { name, sell, usp, cta: ctaCanonical });
  return {
    title: state.siteMode === 'news' ? sectionsTitle(lang) : shopTitle(lang),
    heading:
      state.siteMode === 'news' ? exploreHeading(lang, name) : productsHeading(lang, name),
    intro: intro.filter(Boolean).join(' ') || shopFallback(lang, name),
  };
}

function aboutTitle(lang: ScriptedChatLang): string {
  return { en: 'About', af: 'Oor ons', zu: 'Mayelana', xh: 'Malunga' }[lang];
}
/** The About page heading in the wizard language; also the title line of the published about.md. */
export function aboutHeading(lang: ScriptedChatLang, name: string): string {
  const p: Record<ScriptedChatLang, string> = {
    en: `About ${name}`,
    af: `Oor ${name}`,
    zu: `Mayelana no-${name}`,
    xh: `Malunga ne-${name}`,
  };
  return p[lang];
}
function contactTitle(lang: ScriptedChatLang): string {
  return { en: 'Contact', af: 'Kontak', zu: 'Oxhumana nathi', xh: 'Qhagamshelana' }[lang];
}
function contactHeading(lang: ScriptedChatLang, name: string): string {
  const p: Record<ScriptedChatLang, string> = {
    en: `Contact ${name}`,
    af: `Kontak ${name}`,
    zu: `Xhumana no-${name}`,
    xh: `Qhagamshelana ne-${name}`,
  };
  return p[lang];
}
function shopTitle(lang: ScriptedChatLang): string {
  return { en: 'Shop', af: 'Winkel', zu: 'Isitolo', xh: 'Ivenkile' }[lang];
}

/** Default product category name when the backend needs one at launch. */
export function defaultShopCategoryName(lang: string | undefined): string {
  return shopTitle(asScriptedChatLang(lang));
}
function sectionsTitle(lang: ScriptedChatLang): string {
  return { en: 'Sections', af: 'Afdelings', zu: 'Izigaba', xh: 'Iindawo' }[lang];
}
function exploreHeading(lang: ScriptedChatLang, name: string): string {
  const p: Record<ScriptedChatLang, string> = {
    en: `Explore ${name}`,
    af: `Verken ${name}`,
    zu: `Hlola u-${name}`,
    xh: `Jonga u-${name}`,
  };
  return p[lang];
}
function productsHeading(lang: ScriptedChatLang, name: string): string {
  const p: Record<ScriptedChatLang, string> = {
    en: `Products from ${name}`,
    af: `Produkte van ${name}`,
    zu: `Imikhiqizo evela ku-${name}`,
    xh: `Iimveliso ezivela ku-${name}`,
  };
  return p[lang];
}
function localizedCtaInSentence(lang: ScriptedChatLang, cta: string): string {
  const localized = localizeOnboardingOption(cta.trim(), lang);
  return localized || cta.trim();
}

function aboutIntroParts(
  lang: ScriptedChatLang,
  p: {
    name: string;
    sell?: string;
    customers?: string;
    usp?: string;
    area?: string;
    tone?: string;
  }
): string[] {
  const s = (en: string, af: string, zu: string, xh: string) =>
    ({ en, af, zu, xh })[lang];
  return [
    p.sell &&
      s(
        `${p.name} focuses on ${p.sell.replace(/\.$/, '')}.`,
        `${p.name} fokus op ${lowerFirst(p.sell.replace(/\.$/, ''))}.`,
        `U-${p.name} ugxile ku-${lowerFirst(p.sell.replace(/\.$/, ''))}.`,
        `I-${p.name} igxile ${xhLocative(p.sell.replace(/\.$/, ''))}.`
      ),
    p.customers &&
      s(
        `We work with ${p.customers}.`,
        `Ons werk saam met ${p.customers}.`,
        `Sisebenzela ${p.customers}.`,
        `Sisebenza no-${lowerFirst(p.customers)}.`
      ),
    p.usp && (p.usp.endsWith('.') ? p.usp : `${p.usp}.`),
    p.area &&
      (() => {
        const line = serviceAreaAboutSentence(lang, p.area);
        return line && (line.endsWith('.') ? line : `${line}.`);
      })(),
  ].filter(Boolean) as string[];
}

function aboutFallback(lang: ScriptedChatLang, name: string): string {
  return {
    en: `${name} is building an online home for customers in South Africa.`,
    af: `${name} bou ’n aanlyn tuiste vir klante in Suid-Afrika.`,
    zu: `U-${name} wakha ikhaya le-intanethi lamakhasimende aseNingizimu Afrika.`,
    xh: `I-${name} yakha ikhaya le-intanethi lamathengi aseMzantsi Afrika.`,
  }[lang];
}

function contactIntroParts(
  lang: ScriptedChatLang,
  p: { name: string; hours?: string; area?: string; cta: string }
): string {
  const s = (en: string, af: string, zu: string, xh: string) =>
    ({ en, af, zu, xh })[lang];
  return [
    s(
      `Questions, quotes, or orders — reach ${p.name} directly.`,
      `Vrae, kwotasies of bestellings — kontak ${p.name} direk.`,
      `Imibuzo, izicelo noma ama-oda — xhumana no-${p.name} ngokuqondile.`,
      `Imibuzo, izicelo okanye ii-odolo — qhagamshelana ne-${p.name} ngokuthe ngqo.`
    ),
    p.hours &&
      s(
        `Hours: ${p.hours}.`,
        `Ure: ${p.hours}.`,
        `Amahora: ${p.hours}.`,
        `Iiyure: ${p.hours}.`
      ),
    p.area &&
      (() => {
        const line = serviceAreaContactSentence(lang, p.area);
        return line && (line.endsWith('.') ? line : `${line}.`);
      })(),
    (() => {
      const ctaLabel = localizedCtaInSentence(lang, p.cta);
      return s(
        `Your next step: ${ctaLabel}.`,
        `Jou volgende stap: ${ctaLabel}.`,
        `Isinyathelo sakho esilandelayo: ${ctaLabel}.`,
        `Inyathelo lakho elilandelayo: ${ctaLabel}.`
      );
    })(),
  ]
    .filter(Boolean)
    .join(' ');
}

/** isiXhosa locative: kwi + ikhaya -> kwikhaya; otherwise kwi- + phrase (e.g. kwi-Home & garden). */
function xhLocative(phrase: string): string {
  const t = phrase.trim();
  return /^[Ii][a-z]/.test(t)
    ? `kw${t.charAt(0).toLowerCase()}${t.slice(1)}`
    : `kwi-${lowerFirst(t)}`;
}

/** Nguni noun phrases mid-sentence start lowercase ("Ikhaya negadi" -> "ikhaya negadi"). */
function lowerFirst(t: string): string {
  // keep acronyms ("NGOs") as typed
  if (!t || (t.length > 1 && t.charAt(1) === t.charAt(1).toUpperCase() && t.charAt(1) !== t.charAt(1).toLowerCase())) return t;
  return t.charAt(0).toLowerCase() + t.slice(1);
}

function shopIntroParts(
  lang: ScriptedChatLang,
  p: { name: string; sell?: string; usp?: string; cta: string }
): string[] {
  const s = (en: string, af: string, zu: string, xh: string) =>
    ({ en, af, zu, xh })[lang];
  return [
    p.sell &&
      s(
        `Browse ${p.sell} from ${p.name}.`,
        `Blaai deur ${lowerFirst(p.sell)} van ${p.name}.`,
        `Buka ${lowerFirst(p.sell)} ku-${p.name}.`,
        `Jonga ${lowerFirst(p.sell)} kwa-${p.name}.`
      ),
    p.usp && (p.usp.endsWith('.') ? p.usp : `${p.usp}.`),
    p.cta && formatShopReadyCtaPhrase(lang, p.cta.trim()),
  ].filter(Boolean) as string[];
}

function shopFallback(lang: ScriptedChatLang, name: string): string {
  return {
    en: `Discover what ${name} offers — quality and service you can trust.`,
    af: `Ontdek wat ${name} bied — kwaliteit en diens wat jy kan vertrou.`,
    zu: `Thola ukuthi u-${name} unikeza ini — ikhwalithi nesevisi ongayethemba.`,
    xh: `Fumanisa okunikezwa yi-${name} — umgangatho kunye nenkonzo onokuyithemba.`,
  }[lang];
}

export function pageContentWriteBriefPrompt(
  key: PageContentKey,
  lang: ScriptedChatLang
): string {
  const labels: Record<PageContentKey, string> = {
    about: 'About page',
    contact: 'Contact page',
    shop: 'Products / shop page',
  };
  const body: Record<ScriptedChatLang, string> = {
    en: `Optional: anything specific for your **{page}** copy? (tone, services to highlight, areas you serve — or tap Skip to draft from your answers so far.)`,
    af: `Opsioneel: enigiets spesifiek vir jou **{page}**-teks? (of kies Slaan oor om van jou antwoorde te gebruik.)`,
    zu: `Okukhethwayo: okuthile okukhethekile kwe-**{page}**? (noma thepha Yeqa ukuze sidale ngokusuka ezimpendulweni zakho.)`,
    xh: `Ukhetho: into ethile ye-**{page}**? (okanye cofa Yeka ukuba sidale ngokusuka kwiimpendulo zakho.)`,
  };
  return body[lang].replace('{page}', labels[key]);
}

export function applyPageHeroDraft(
  state: OnboardingState,
  key: PageContentKey,
  extraNotes?: string
): OnboardingState {
  const draft = draftPageHero(state, key, extraNotes);
  const writeNotes = extraNotes?.trim()
    ? { ...state.pageContentWriteNotes, [key]: extraNotes.trim() }
    : state.pageContentWriteNotes;
  return {
    ...state,
    pageContentWriteNotes: writeNotes,
    pageContent: {
      ...state.pageContent,
      [key]: draft,
    },
  };
}

export function parsePageContentTriple(text: string): PageHeroContent | null {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return null;
  const title = lines[0].replace(/^title:\s*/i, '');
  const heading = lines[1].replace(/^heading:\s*/i, '');
  const intro = lines.slice(2).join('\n').replace(/^intro:\s*/i, '');
  if (!heading) return null;
  return { title: title || undefined, heading, intro: intro || heading };
}