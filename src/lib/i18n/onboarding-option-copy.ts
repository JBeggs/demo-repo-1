import type { ScriptedChatLang } from './scripted-chat-lang';
import { isScriptedChatLang } from './scripted-chat-lang';
import { ONBOARDING_UI_EN, type UiKey, uiString } from './onboarding-ui';
import {
  BRAND_COLOR_OPTIONS,
  BUSINESS_TYPE_OPTIONS,
  LAYOUT_OPTIONS,
  PAYMENT_PROVIDER_OPTIONS,
  REVIEW_OPTIONS,
  SITE_FEATURE_OPTIONS,
  SOCIAL_FACEBOOK_INTENT,
  SOCIAL_INSTAGRAM_INTENT,
} from '@/lib/onboarding/onboarding-option-lists';
import {
  ONLINE_ONLY_ADDRESS_OPTION,
  ONLINE_ONLY_ADDRESS_LINE,
  ADDRESS_SKIP_OPTION,
} from '@/lib/onboarding/onboarding-address';
import {
  PRODUCTS_ADD_ANOTHER_OPTION,
  PRODUCTS_ADD_LATER_OPTION,
  PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
} from '@/lib/onboarding/onboarding-products';

export type OptionRow = Record<ScriptedChatLang, string>;

/** English canonical → localized label (af, zu, xh). */
export const ONBOARDING_OPTION_TRANSLATIONS: Record<string, OptionRow> = {
  'News / magazine site': {
    en: 'News / magazine site',
    af: 'Nuus / tydskrifwerf',
    zu: 'Isayithi sezindaba / imagazini',
    xh: 'Isayithi yezindaba / imagazini',
  },
  'Bakery & food': {
    en: 'Bakery & food',
    af: 'Bakery & kos',
    zu: 'Ibhayikhukhi nokudla',
    xh: 'Ibheyikhi nokutya',
  },
  'Fashion & retail': {
    en: 'Fashion & retail',
    af: 'Mode & kleinhandel',
    zu: 'Imfashini nokuthengisa',
    xh: 'Ifashini nokuthengisa',
  },
  'Beauty & wellness': {
    en: 'Beauty & wellness',
    af: 'Skoonheid & welstand',
    zu: 'Ubuhle nempilo',
    xh: 'Ubuhle nempilo',
  },
  'Services & consulting': {
    en: 'Services & consulting',
    af: 'Dienste & advies',
    zu: 'Amasevisi nokweluleka',
    xh: 'Iinkonzo nengcebiso',
  },
  'Home & garden': {
    en: 'Home & garden',
    af: 'Huis & tuin',
    zu: 'Ikhaya negadi',
    xh: 'Ikhaya negadi',
  },
  'Tech & digital': {
    en: 'Tech & digital',
    af: 'Tegnologie & digitaal',
    zu: 'Ubuchwepheshe bedijithali',
    xh: 'Itekhnoloji eyidijithali',
  },
  'Other (type yours)': {
    en: 'Other (type yours)',
    af: 'Ander (tik jou eie)',
    zu: 'Okunye (thayipha okwakho)',
    xh: 'Okunye (chwetheza eyakho)',
  },
  'Indigo #4F46E5': {
    en: 'Indigo #4F46E5',
    af: 'Indigo #4F46E5',
    zu: 'Indigo #4F46E5',
    xh: 'Indigo #4F46E5',
  },
  'Green #059669': {
    en: 'Green #059669',
    af: 'Groen #059669',
    zu: 'Okuluhlaza okwesihlabathi #059669',
    xh: 'Luhlaza #059669',
  },
  'Amber #D97706': {
    en: 'Amber #D97706',
    af: 'Amber #D97706',
    zu: 'Amber #D97706',
    xh: 'Amber #D97706',
  },
  'Purple #7C3AED': {
    en: 'Purple #7C3AED',
    af: 'Pers #7C3AED',
    zu: 'Okunsomi #7C3AED',
    xh: 'Phephuli #7C3AED',
  },
  'Rose #E11D48': {
    en: 'Rose #E11D48',
    af: 'Roos #E11D48',
    zu: 'Okuphinki #E11D48',
    xh: 'Okubomvu #E11D48',
  },
  'Custom (type hex)': {
    en: 'Custom (type hex)',
    af: 'Pasgemaak (tik hex)',
    zu: 'Ngokwezifiso (thayipha i-hex)',
    xh: 'Ngokwezifiso (chwetheza i-hex)',
  },
  'Modern layout': {
    en: 'Modern layout',
    af: 'Moderne uitleg',
    zu: 'Ukuhlelwa kwesimanje',
    xh: 'Umqondiso wanamhlanje',
  },
  'Bold hero layout': {
    en: 'Bold hero layout',
    af: 'Gewaagde helde-uitleg',
    zu: 'Ukuhlelwa kwe-hero okugqamile',
    xh: 'Umqondiso we-hero ogqibeleleyo',
  },
  'Minimal layout': {
    en: 'Minimal layout',
    af: 'Minimale uitleg',
    zu: 'Ukuhlelwa okuncane',
    xh: 'Umqondiso omncinci',
  },
  'Classic shop layout': {
    en: 'Classic shop layout',
    af: 'Klassieke winkel-uitleg',
    zu: 'Ukuhlelwa kwesitolo esijwayelekile',
    xh: 'Umqondiso wesitolo esiqhelekileyo',
  },
  'Grid showcase layout': {
    en: 'Grid showcase layout',
    af: 'Roosterval-uitleg',
    zu: 'Ukuhlelwa kwergrid yokubuka',
    xh: 'Umqondiso wegrid yokubonisa',
  },
  'Story layout': {
    en: 'Story layout',
    af: 'Storie-uitleg',
    zu: 'Ukuhlelwa indaba',
    xh: 'Umqondiso wendaba',
  },
  'Shop + contact page': {
    en: 'Shop + contact page',
    af: 'Winkel + kontakblad',
    zu: 'Isitolo + ikhasi lokuxhumana',
    xh: 'Ivenkile + iphepha lonxibelelwano',
  },
  'Shop + blog': {
    en: 'Shop + blog',
    af: 'Winkel + blog',
    zu: 'Isitolo + ibhulogi',
    xh: 'Ivenkile + ibhlog',
  },
  'Shop + about story': {
    en: 'Shop + about story',
    af: 'Winkel + oor-ons-storie',
    zu: 'Isitolo + indaba mayelana nathi',
    xh: 'Ivenkile + indaba ngathi',
  },
  'Cart, checkout & payments': {
    en: 'Cart, checkout & payments',
    af: 'Karretjie, checkout & betalings',
    zu: 'Inqola, ukukhokha nokukhokha',
    xh: 'Inqola, urhokho nentlawulo',
  },
  'Custom domain': {
    en: 'Custom domain',
    af: 'Pasgemaakte domein',
    zu: 'Isizinda sakho sokhethekile',
    xh: 'Isizinda sakho sikhethekileyo',
  },
  'Contact leads inbox': {
    en: 'Contact leads inbox',
    af: 'Kontak-leidrade inboks',
    zu: 'Ibhokisi lokuthintwa kwamakhasimende',
    xh: 'Ibhokisi yemibuzo yabathengi',
  },
  'SEO & analytics': {
    en: 'SEO & analytics',
    af: 'SEO & analise',
    zu: 'I-SEO nezibalo',
    xh: 'I-SEO nezibalo',
  },
  'Newsletter & Cal.com booking': {
    en: 'Newsletter & Cal.com booking',
    af: 'Nuusbrief & Cal.com-besprekings',
    zu: 'Incwadi yezindaba nokubhuka nge-Cal.com',
    xh: 'Incwadi yezindaba nokubhukisha nge-Cal.com',
  },
  'All of the above': {
    en: 'All of the above',
    af: 'Alles hierbo',
    zu: 'Konke okungenhla',
    xh: 'Yonke into engasentla',
  },
  'Back to review panel': {
    en: 'Back to review panel',
    af: 'Terug na hersieningspaneel',
    zu: 'Buyela kuphaneli yokubuyekeza',
    xh: 'Buyela kupaneli yophononongo',
  },
  'Jump to review panel': {
    en: 'Jump to review panel',
    af: 'Gaan na hersieningspaneel',
    zu: 'Yiya kuphaneli yokubuyekeza',
    xh: 'Yiya kwingxelo yophononongo',
  },
  [SOCIAL_FACEBOOK_INTENT]: {
    en: SOCIAL_FACEBOOK_INTENT,
    af: 'Voeg Facebook-skakel by',
    zu: 'Engeza isixhumanisi se-Facebook',
    xh: 'Yongeza ikhonkco le-Facebook',
  },
  [SOCIAL_INSTAGRAM_INTENT]: {
    en: SOCIAL_INSTAGRAM_INTENT,
    af: 'Voeg Instagram-skakel by',
    zu: 'Engeza isixhumanisi se-Instagram',
    xh: 'Yongeza ikhonkco le-Instagram',
  },
  'Use owner email': {
    en: 'Use owner email',
    af: 'Gebruik eienaars-e-pos',
    zu: 'Sebenzisa i-imeyili yomnikazi',
    xh: 'Sebenzisa i-imeyile yomnini',
  },
  'Continue to review': {
    en: 'Continue to review',
    af: 'Gaan voort na hersiening',
    zu: 'Qhubeka nokubuyekeza',
    xh: 'Qhubeka kuphononongo',
  },
  'Keep chatting': {
    en: 'Keep chatting',
    af: 'Gaan aan klets',
    zu: 'Qhubeka nokuxoxa',
    xh: 'Qhubeka nokuxoxa',
  },
  Yoco: { en: 'Yoco', af: 'Yoco', zu: 'Yoco', xh: 'Yoco' },
  'Decide later': {
    en: 'Decide later',
    af: 'Besluit later',
    zu: 'Nquma kamuva',
    xh: 'Gqiba kamva',
  },
  Yes: { en: 'Yes', af: 'Ja', zu: 'Yebo', xh: 'Ewe' },
  No: { en: 'No', af: 'Nee', zu: 'Cha', xh: 'Hayi' },
  Skip: { en: 'Skip', af: 'Slaan oor', zu: 'Yeqa', xh: 'Yeqa' },
  'Write it for me': {
    en: 'Write it for me',
    af: 'Skryf dit vir my',
    zu: 'Ngibhalele',
    xh: 'Andibhalele',
  },
  'Generate logo with AI': {
    en: 'Generate logo with AI',
    af: 'Genereer logo met KI',
    zu: 'Khiqiza ilogo nge-AI',
    xh: 'Yenza i-logo nge-AI',
  },
  'Generate banner with AI': {
    en: 'Generate banner with AI',
    af: 'Genereer banier met KI',
    zu: 'Khiqiza ibhaner nge-AI',
    xh: 'Yenza ibhanara nge-AI',
  },
  'Skip logo for now': {
    en: 'Skip logo for now',
    af: 'Slaan logo vir nou oor',
    zu: 'Yeqa ilogo okwamanje',
    xh: 'Yeqa ilogo okwangoku',
  },
  'Skip banner for now': {
    en: 'Skip banner for now',
    af: 'Slaan banier vir nou oor',
    zu: 'Yeqa ibhaner okwamanje',
    xh: 'Yeqa ibhanara okwangoku',
  },
  'Use this logo': {
    en: 'Use this logo',
    af: 'Gebruik hierdie logo',
    zu: 'Sebenzisa le logo',
    xh: 'Sebenzisa le logo',
  },
  'Use this banner': {
    en: 'Use this banner',
    af: 'Gebruik hierdie banier',
    zu: 'Sebenzisa le bhanera',
    xh: 'Sebenzisa le bhanera',
  },
  'Upload my logo': {
    en: 'Upload my logo',
    af: 'Laai my logo op',
    zu: 'Layisha ilogo yami',
    xh: 'Faka ilogo yam',
  },
  'Upload my banner': {
    en: 'Upload my banner',
    af: 'Laai my banier op',
    zu: 'Layisha ibhaner yami',
    xh: 'Faka ibhanara yam',
  },
  'Skip, surprise me': {
    en: 'Skip, surprise me',
    af: 'Slaan oor, verras my',
    zu: 'Yeqa, ngimangele',
    xh: 'Yeqa, ndimangele',
  },
  'Just use my business name': {
    en: 'Just use my business name',
    af: 'Gebruik net my besigheidsnaam',
    zu: 'Sebenzisa igama lebhizinisi lami kuphela',
    xh: 'Sebenzisa negama leshishini lam kuphela',
  },
  [PRODUCTS_ADD_LATER_OPTION]: {
    en: PRODUCTS_ADD_LATER_OPTION,
    af: 'Ek sal later produkte byvoeg',
    zu: 'Ngizongeza imikhiqizo kamuva',
    xh: 'Ndiza kongeza iimveliso kamva',
  },
  [PRODUCTS_ADD_ANOTHER_OPTION]: {
    en: PRODUCTS_ADD_ANOTHER_OPTION,
    af: "Voeg nog 'n produk by",
    zu: 'Engeza omunye umkhiqizo',
    xh: 'Yongeza enye imveliso',
  },
  [PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION]: {
    en: PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
    af: 'Gebruik hierdie beskrywing',
    zu: 'Sebenzisa le ncazelo',
    xh: 'Sebenzisa le nkcazo',
  },
  [ONLINE_ONLY_ADDRESS_OPTION]: {
    en: ONLINE_ONLY_ADDRESS_OPTION,
    af: 'Slegs aanlyn, geen straatadres nie',
    zu: 'Ku-inthanethi kuphela, ayikho ikheli lomgwaqo',
    xh: 'Ku-intanethi kuphela, akukho dilesi yomgama',
  },
  [ONLINE_ONLY_ADDRESS_LINE]: {
    en: ONLINE_ONLY_ADDRESS_LINE,
    af: 'Slegs aanlyn — geen straatadres nie',
    zu: 'Ku-inthanethi kuphela — ayikho ikheli lomgwaqo',
    xh: 'Ku-intanethi kuphela — akukho dilesi yomgama',
  },
  'Use a Gmail I check daily': {
    en: 'Use a Gmail I check daily',
    af: 'Gebruik \'n Gmail wat ek daagliks lees',
    zu: 'Sebenzisa i-Gmail ngiyibheka nsuku zonke',
    xh: 'Sebenzisa i-Gmail endijonge yonke imihla',
  },
  'Type my company name': {
    en: 'Type my company name',
    af: 'Tik my maatskappy se naam',
    zu: 'Thayipha igama lenkampani yami',
    xh: 'Chwetheza igama lenkampani yam',
  },
  'Skip for now': {
    en: 'Skip for now',
    af: 'Slaan vir nou oor',
    zu: 'Yeqa okwamanje',
    xh: 'Yeqa okwangoku',
  },
  'Shop now': {
    en: 'Shop now',
    af: 'Koop nou',
    zu: 'Thenga manje',
    xh: 'Thenga ngoku',
  },
  'Get in touch': {
    en: 'Get in touch',
    af: 'Kontak ons',
    zu: 'Sithinte',
    xh: 'Siqhagamshelane',
  },
  'Nationwide delivery across South Africa': {
    en: 'Nationwide delivery across South Africa',
    af: 'Aflewer landswyd regoor Suid-Afrika',
    zu: 'Ukulethwa kwazwelonke eNingizimu Afrika',
    xh: 'Ukuhanjiswa kwilizwe lonke eMzantsi Afrika',
  },
};

/** Registered canonical option strings that must have af/zu/xh translations. */
export function registeredOnboardingOptionCanonicals(): string[] {
  const fromCatalog = [
    ...BUSINESS_TYPE_OPTIONS,
    ...BRAND_COLOR_OPTIONS,
    ...LAYOUT_OPTIONS,
    ...SITE_FEATURE_OPTIONS,
    ...PAYMENT_PROVIDER_OPTIONS,
    ...REVIEW_OPTIONS,
    'Continue to review',
    'Yes',
    'No',
    'Skip',
    'Skip for now',
    'Write it for me',
    ADDRESS_SKIP_OPTION,
    ONLINE_ONLY_ADDRESS_OPTION,
    ONLINE_ONLY_ADDRESS_LINE,
    'Generate logo with AI',
    'Generate banner with AI',
    'Skip logo for now',
    'Skip banner for now',
    'Upload my logo',
    'Upload my banner',
    'Skip, surprise me',
    'Just use my business name',
    PRODUCTS_ADD_LATER_OPTION,
    PRODUCTS_ADD_ANOTHER_OPTION,
    PRODUCTS_USE_DRAFT_DESCRIPTION_OPTION,
  ];
  const uiBacked: UiKey[] = [
    'useGmailIntentLabel',
    'typeCompanyNameIntentLabel',
    'contactSkipOption',
    'socialSkipOption',
    'socialFacebookIntent',
    'socialInstagramIntent',
    'productsAddLater',
    'productsAddAnother',
    'productsUseDraftDescription',
  ];
  return [...new Set([...fromCatalog, ...uiBacked.map((k) => ONBOARDING_UI_EN[k])])];
}

export function localizeOnboardingOption(label: string, lang: string | undefined): string {
  if (!lang || lang === 'en') return label;
  if (!isScriptedChatLang(lang)) return label;
  const row = ONBOARDING_OPTION_TRANSLATIONS[label];
  if (row) return row[lang];
  return label;
}

export function localizeOnboardingOptions(options: string[], lang: string | undefined): string[] {
  return options.map((o) => localizeOnboardingOption(o, lang));
}

export function canonicalizeOnboardingOption(display: string, lang: string | undefined): string {
  const t = display.trim();
  if (!lang || lang === 'en') return t;
  if (!isScriptedChatLang(lang)) return t;

  if (ONBOARDING_OPTION_TRANSLATIONS[t]) return t;

  for (const [en, row] of Object.entries(ONBOARDING_OPTION_TRANSLATIONS)) {
    if (row[lang] === t) return en;
  }

  const uiKeys: UiKey[] = [
    'useGmailIntentLabel',
    'typeCompanyNameIntentLabel',
    'contactSkipOption',
    'socialSkipOption',
    'socialFacebookIntent',
    'socialInstagramIntent',
    'productsAddLater',
    'productsAddAnother',
    'productsUseDraftDescription',
  ];
  for (const key of uiKeys) {
    if (uiString(lang, key) === t) return ONBOARDING_UI_EN[key];
  }

  if (/^use owner email:/i.test(t)) return t;

  return t;
}