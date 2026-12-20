import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';

/**
 * Answer-review text in the wizard language. Labels and reasons are always rendered from these
 * tables (never taken from the AI) so the review can't show English in a non-English wizard.
 */
type Row = Record<ScriptedChatLang, string>;

const LABELS: Record<string, Row> = {
  companyName: { en: 'Company name', af: 'Maatskappynaam', zu: 'Igama lenkampani', xh: 'Igama lenkampani' },
  email: {
    en: 'Owner account email',
    af: 'Eienaar-rekening e-pos',
    zu: 'I-imeyili ye-akhawunti yomnikazi',
    xh: 'I-imeyile ye-akhawunti yomnini',
  },
  contactEmail: {
    en: 'Contact email',
    af: 'Kontak-e-pos',
    zu: 'I-imeyili yokuxhumana',
    xh: 'I-imeyile yoqhagamshelwano',
  },
  contactPhone: { en: 'Contact phone', af: 'Kontakfoon', zu: 'Ifoni yokuxhumana', xh: 'Ifowuni yoqhagamshelwano' },
  whatYouSell: { en: 'What you sell', af: 'Wat jy verkoop', zu: 'Okuthengisayo', xh: 'Into oyithengisayo' },
  description: { en: 'Description', af: 'Beskrywing', zu: 'Incazelo', xh: 'Inkcazo' },
  targetCustomers: {
    en: 'Ideal customers',
    af: 'Ideale kliënte',
    zu: 'Amakhasimende afanelekile',
    xh: 'Abathengi abifanelekileyo',
  },
  toneOfVoice: { en: 'Tone of voice', af: 'Toon van stem', zu: 'Ithoni yezwi', xh: 'Ilizwi letoni' },
  uniqueSellingPoints: {
    en: 'What makes you unique',
    af: 'Wat jou uniek maak',
    zu: 'Okukwenza ube ngowehlukile',
    xh: 'Okukwenza wahluke',
  },
  serviceArea: { en: 'Service area', af: 'Diensarea', zu: 'Indawo yenkonzo', xh: 'Indawo yenkonzo' },
  openingHours: { en: 'Hours', af: 'Ure', zu: 'Amahora', xh: 'Iiyure' },
  primaryCta: {
    en: 'Main call to action',
    af: 'Hoof-oproep tot aksie',
    zu: 'Isenzo esiphambili',
    xh: 'Isenzo esiphambili',
  },
  addressLine: { en: 'Address', af: 'Adres', zu: 'Ikheli', xh: 'Idilesi' },
  'social.instagram': { en: 'Instagram URL', af: 'Instagram-URL', zu: 'I-URL ye-Instagram', xh: 'I-URL ye-Instagram' },
  'social.facebook': { en: 'Facebook URL', af: 'Facebook-URL', zu: 'I-URL ye-Facebook', xh: 'I-URL ye-Facebook' },
  'social.twitter': { en: 'Twitter URL', af: 'Twitter-URL', zu: 'I-URL ye-Twitter', xh: 'I-URL ye-Twitter' },
  'social.linkedin': { en: 'LinkedIn URL', af: 'LinkedIn-URL', zu: 'I-URL ye-LinkedIn', xh: 'I-URL ye-LinkedIn' },
  'social.tiktok': { en: 'TikTok URL', af: 'TikTok-URL', zu: 'I-URL ye-TikTok', xh: 'I-URL ye-TikTok' },
  'social.website': { en: 'Website URL', af: 'Webwerf-URL', zu: 'I-URL yewebhusayithi', xh: 'I-URL yewebhusayithi' },
  'pageContent.about': {
    en: 'About page',
    af: 'Oor-ons-bladsy',
    zu: 'Ikhasi elithi Mayelana nathi',
    xh: 'Iphepha elithi Malunga',
  },
  'pageContent.contact': {
    en: 'Contact page',
    af: 'Kontakbladsy',
    zu: 'Ikhasi loxhumana nathi',
    xh: 'Iphepha loQhagamshelwano',
  },
  'pageContent.shop': {
    en: 'Shop page',
    af: 'Winkelbladsy',
    zu: 'Ikhasi lesitolo',
    xh: 'Iphepha levenkile',
  },
  featureConsent: { en: 'Feature choices', af: 'Funksiekeuses', zu: 'Izinketho zezici', xh: 'Ukhetho lweempawu' },
};

const TEXT = {
  invalidEmail: {
    en: 'This does not look like a valid email address.',
    af: 'Dit lyk nie soos ’n geldige e-posadres nie.',
    zu: 'Lokhu akubonakali njengekheli le-imeyili elivumelekile.',
    xh: 'Oku akubonakali njengedilesi ye-imeyile echanekileyo.',
  },
  invalidContactEmail: {
    en: 'Contact email should be a valid address customers can use.',
    af: 'Kontak-e-pos moet ’n geldige adres wees wat kliënte kan gebruik.',
    zu: 'I-imeyili yokuxhumana kufanele ibe ikheli elivumelekile amakhasimende angalisebenzisa.',
    xh: 'I-imeyile yoqhagamshelwano kufuneka ibe yidilesi echanekileyo abathengi abanokuyisebenzisa.',
  },
  invalidPhone: {
    en: 'Use a South African number (0XXXXXXXXX or 27XXXXXXXXX).',
    af: 'Gebruik ’n Suid-Afrikaanse nommer (0XXXXXXXXX of 27XXXXXXXXX).',
    zu: 'Sebenzisa inombolo yaseNingizimu Afrika (0XXXXXXXXX noma 27XXXXXXXXX).',
    xh: 'Sebenzisa inombolo yaseMzantsi Afrika (0XXXXXXXXX okanye 27XXXXXXXXX).',
  },
  placeholderName: {
    en: 'This looks like a placeholder or a system message — not your business name.',
    af: 'Dit lyk soos ’n plekhouer of stelselboodskap — nie jou besigheidsnaam nie.',
    zu: 'Lokhu kubukeka njengombhalo wesikhashana noma umlayezo wesistimu — hhayi igama lebhizinisi lakho.',
    xh: 'Oku kubonakala njengombhalo wokubamba indawo okanye umyalezo wenkqubo — hayi igama leshishini lakho.',
  },
  socialUrl: {
    en: 'Social links should be full https URLs.',
    af: 'Sosiale skakels moet volledige https-URL’s wees.',
    zu: 'Izixhumanisi zokuxhumana kufanele zibe ama-URL aphelele e-https.',
    xh: 'Amakhonkco oluntu kufuneka abe ngee-URL ezigqibeleleyo ze-https.',
  },
  pageMissing: {
    en: 'Missing heading or intro for this page — add copy before launch.',
    af: 'Opskrif of inleiding vir hierdie bladsy ontbreek — voeg teks by voor bekendstelling.',
    zu: 'Isihloko noma isingeniso salekhasi siyashoda — engeza umbhalo ngaphambi kokuqalisa.',
    xh: 'Isihloko okanye intshayelelo yeli phepha ayikho — yongeza umbhalo ngaphambi kokuqalisa.',
  },
  accentName: {
    en: 'You chose English chat but the company name has accented characters — confirm it is correct.',
    af: 'Jy het Engelse klets gekies maar die maatskappynaam het aksentkarakters — bevestig dit is korrek.',
    zu: 'Ukhethe ingxoxo yesiNgisi kodwa igama lenkampani linezinhlamvu ezinezihlonzi — qinisekisa ukuthi lilungile.',
    xh: 'Ukhethe incoko yesiNgesi kodwa igama lenkampani linoonobumba abanamanqaku — qinisekisa ukuba lichanekile.',
  },
  featureNoEnquiries: {
    en: 'Without enquiries, Free-tier visitors may have no way to contact you about products.',
    af: 'Sonder navrae kan besoekers op die Gratis-vlak jou dalk nie oor produkte kontak nie.',
    zu: 'Ngaphandle kwemibuzo, izivakashi zohlelo Lwamahhala zingase zingabi nandlela yokukuthinta ngemikhiqizo.',
    xh: 'Ngaphandle kwemibuzo, undwendwe lweplani yasimahla lunokungabi nandlela yokuqhagamshelana nawe ngeemveliso.',
  },
  featureCurrent: {
    en: 'Checkout on, enquiries off',
    af: 'Afrekening aan, navrae af',
    zu: 'I-checkout ivuliwe, imibuzo ivaliwe',
    xh: 'I-checkout ivuliwe, imibuzo ivaliwe',
  },
  empty: { en: '(empty)', af: '(leeg)', zu: '(akunalutho)', xh: '(akukho nto)' },
  heading: { en: 'Heading', af: 'Opskrif', zu: 'Isihloko', xh: 'Isihloko' },
  intro: { en: 'Intro', af: 'Inleiding', zu: 'Isingeniso', xh: 'Intshayelelo' },
  pageTitleFallback: { en: 'page', af: 'bladsy', zu: 'ikhasi', xh: 'iphepha' },
  typo: {
    en: 'Spelling: {pairs}. We will correct it everywhere this text appears.',
    af: 'Spelling: {pairs}. Ons sal dit oral regstel waar hierdie teks voorkom.',
    zu: 'Ukupela: {pairs}. Sizokulungisa kuyo yonke indawo lapho lo mbhalo ubonakala khona.',
    xh: 'Ukupela: {pairs}. Siza kukulungisa kuyo yonke indawo apho lo mbhalo ubonakala khona.',
  },
  wrong_content: {
    en: 'This text does not belong in this field.',
    af: 'Hierdie teks hoort nie in hierdie veld nie.',
    zu: 'Lo mbhalo awuhlali kule nsimu.',
    xh: 'Lo mbhalo awukho kule ndawo.',
  },
  invalid_format: {
    en: 'This value is not in a valid format.',
    af: 'Hierdie waarde is nie in ’n geldige formaat nie.',
    zu: 'Leli xabiso alikho ngendlela evumelekile.',
    xh: 'Eli xabiso alikho kwifomathi echanekileyo.',
  },
  inconsistent: {
    en: 'This does not match your other answers.',
    af: 'Dit stem nie ooreen met jou ander antwoorde nie.',
    zu: 'Lokhu akuhambelani neminye impendulo yakho.',
    xh: 'Oku akuhambelani neempendulo zakho ezinye.',
  },
  missing: {
    en: 'Required copy is missing here.',
    af: 'Verpligte teks ontbreek hier.',
    zu: 'Umbhalo oyimfuneko uyashoda lapha.',
    xh: 'Umbhalo ofunekayo awukho apha.',
  },
  other: {
    en: 'Suggested improvement.',
    af: 'Voorgestelde verbetering.',
    zu: 'Ukuthuthukiswa okuphakanyisiwe.',
    xh: 'Uphuculo olucetyiswayo.',
  },
  infoOnly: {
    en: 'There is nothing to accept here — fix it in the review step.',
    af: 'Daar is niks om te aanvaar nie — maak dit reg in die hersieningstap.',
    zu: 'Akukho okungamukelwa lapha — kulungise esinyathelweni sokubuyekeza.',
    xh: 'Akukho nto yokwamkela apha — yilungise kwinyathelo loPhononongo.',
  },
} satisfies Record<string, Row>;

export type AnswerReviewTextKey = keyof typeof TEXT;
export const ANSWER_REVIEW_REASON_KINDS = [
  'typo',
  'wrong_content',
  'invalid_format',
  'inconsistent',
  'missing',
  'other',
] as const;
export type AnswerReviewReasonKind = (typeof ANSWER_REVIEW_REASON_KINDS)[number];

export function answerReviewText(
  lang: string | undefined,
  key: AnswerReviewTextKey,
  params?: Record<string, string>
): string {
  let t: string = TEXT[key][asScriptedChatLang(lang)];
  if (params) for (const [k, v] of Object.entries(params)) t = t.replace(`{${k}}`, v);
  return t;
}

/** Label for a review field path; undefined when the field is not one the review handles. */
export function answerReviewFieldLabel(lang: string | undefined, field: string): string | undefined {
  const key = field.startsWith('featureConsent') ? 'featureConsent' : field;
  return LABELS[key]?.[asScriptedChatLang(lang)];
}

export function isAnswerReviewReasonKind(v: unknown): v is AnswerReviewReasonKind {
  return typeof v === 'string' && (ANSWER_REVIEW_REASON_KINDS as readonly string[]).includes(v);
}

export const ANSWER_REVIEW_LANGUAGE_NAME: Record<ScriptedChatLang, string> = {
  en: 'English',
  af: 'Afrikaans',
  zu: 'isiZulu',
  xh: 'isiXhosa',
};
