import { FEATURE_CONSENT_CATALOG, type FeatureConsentId } from '@/lib/commerce/feature-consent-catalog';
import { planPublicLabelLocalized } from '@/config/plan-display';
import type { ScriptedChatLang } from './scripted-chat-lang';

type Copy = { title: string; body: string; planNote: string };

function englishCopyFromCatalog(): Record<FeatureConsentId, Copy> {
  const en = {} as Record<FeatureConsentId, Copy>;
  for (const item of FEATURE_CONSENT_CATALOG) {
    en[item.id] = {
      title: item.label,
      body: item.description,
      planNote: item.onboardingPlanNote,
    };
  }
  return en;
}

const EN = englishCopyFromCatalog();

const AF: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'WhatsApp- & e-posnavrae',
    body: 'Kopers voeg items by ’n mandjie en stuur die bestelling per WhatsApp of e-pos by checkout, in plaas van aanlyn te betaal. Goed vir Gratis werwe en kwotasies.',
    planNote: 'Ingesluit op Gratis.',
  },
  ai_assisted_edits: {
    title: 'KI-ondersteunde wysigings',
    body: 'Gebruik KI in jou eienaardashboard om teks, kleure en inhoud binne jou maandelikse toelaag op te dateer.',
    planNote: 'Beskikbaar op elke plan (perke verskil).',
  },
  online_card_checkout: {
    title: 'Aanlyn kaartcheckout',
    body: 'Kliënte betaal met kaart by checkout. Skep en verifieer eers jou eie Yoco-handelaarsrekening; ons span koppel dit dan vir jou — jy plak nooit geheime sleutels hier nie.',
    planNote: 'Vereis Begin-plan of hoër.',
  },
  custom_domain: {
    title: 'Pasgemaakte domein',
    body: 'Gebruik jou eie domeinnaam in plaas van die gratis your-site.vercel.app-adres. Ons span help met DNS na lansering.',
    planNote: 'Vereis Begin-plan of hoër.',
  },
  newsletter_signup: {
    title: 'Nuusbrief-intekening',
    body: '’n Eenvoudige e-posintekenvorm in jou winkel se voetnoot sodat besoekers kan aansluit.',
    planNote: 'Ingesluit op elke plan (opt-in by opstelling).',
  },
  calcom_bookings: {
    title: 'Cal.com-besprekings',
    body: 'Wys ’n besprekingskalender op jou kontakblad (jy voeg jou Cal.com-skakel later in instellings by).',
    planNote: 'Vereis Groei-plan of hoër.',
  },
  courier_guy_shipping: {
    title: 'Courier Guy-versending',
    body: 'Wys lewendige Courier Guy-versendingskwotasies by checkout wanneer ons tariewe op jou rekening aktiveer.',
    planNote: 'Vereis Groei-plan of hoër.',
  },
  news_publisher_site: {
    title: 'Nuus-uitgewerwerf',
    body: 'Publiseer artikels, kategorieë en soektog — ’n volle plaaslike nuuservaring vir lesers.',
    planNote: 'Nuus / koerant-plan.',
  },
  storefront_contact_form: {
    title: 'Kontakvorm',
    body: '’n Kontakvorm op jou winkel sodat besoekers jou kan boodskap sonder hul e-posprogram oop te maak.',
    planNote: 'Ingesluit op Gratis.',
  },
  storefront_about_page: {
    title: 'Oor ons / Ons storie-bladsy',
    body: 'Voeg ’n Oor-bladsy en ’n “Ons storie”-knoppie op jou tuisblad by.',
    planNote: 'Opsioneel.',
  },
  storefront_shipping_page: {
    title: 'Versendingsbladsy',
    body: '’n /shipping-bladsy met neutrale teks wat jy kan wysig — net as jy bestellings versend.',
    planNote: 'Opsioneel — ons vind nie koeriers of SLA’s uit nie.',
  },
  storefront_returns_page: {
    title: 'Terugsendingsbladsy',
    body: '’n /returns-bladsy vir jou beleid. Slaan oor as dit nog nie van toepassing is nie.',
    planNote: 'Opsioneel.',
  },
  storefront_faq_page: {
    title: 'GvV-bladsy',
    body: '’n Kort GvV-bladsy wat jy later kan uitbrei.',
    planNote: 'Opsioneel.',
  },
  storefront_privacy_page: {
    title: 'Privaatheidbeleid',
    body: '’n Begin-privaatheidbladsy met jou winkelnaam en kontakbesonderhede.',
    planNote: 'Opsioneel maar algemeen.',
  },
  storefront_terms_page: {
    title: 'Diensbepalings',
    body: '’n Begin-terme-bladsy wat jy met jou adviseur kan wysig.',
    planNote: 'Opsioneel.',
  },
  storefront_articles_promo: {
    title: 'Artikels op jou winkel',
    body: 'Wys Artikels in die kieslys en ’n rak op die tuisblad as jy plasings publiseer.',
    planNote: 'Opsioneel.',
  },
  storefront_community_band: {
    title: 'Gemeenskap-intekenband',
    body: '’n Band onderaan die tuisblad wat besoekers nooi om ’n rekening te skep.',
    planNote: 'Opsioneel.',
  },
  storefront_cookie_notice: {
    title: 'Koekie-kennisgewing',
    body: '’n Klein koekie-banier. Word ook gewys as analitiese koekies aan is.',
    planNote: 'Opsioneel tensy analitiese dit vereis.',
  },
};

const ZU: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'Imibuzo ye-WhatsApp ne-imeyili',
    body: 'Abathengi engeza izinto ekalishini bese bathumela i-oda nge-WhatsApp noma i-imeyili e-checkout, esikhundleni sokukhokha ku-inthanethi. Kuhle kumasayithi Amahhala nezicazo.',
    planNote: 'Kufakiwe ku-Mahhala.',
  },
  ai_assisted_edits: {
    title: 'Ukulungiswa kusizwa yi-AI',
    body: 'Sebenzisa i-AI kwideshibhodi yakho ukuze ubuyekeze umbhalo, imibala nokuqukethwe ngaphakathi komkhawulo wanyanga zonke.',
    planNote: 'Kuyatholakala kuwo wonke amaplani (imikhawulo iyahluka).',
  },
  online_card_checkout: {
    title: 'Ukukhokha ngekhadi ku-inthanethi',
    body: 'Amakhasimende akhokha ngekhadi e-checkout. Qala ngokuqamba nokuqinisekisa i-akhawunti yakho ye-Yoco; ithimu lethu liyixhuma — awukaze unamathisele izikhiye eziyimfihlo lapha.',
    planNote: 'Idinga iplani ye-Start noma ephakeme.',
  },
  custom_domain: {
    title: 'Isizinda esikhethekile',
    body: 'Sebenzisa igama lesizinda sakho esikhundleni sekheli lemahhala le-your-site.vercel.app. Ithimu lethu lisiza ne-DNS ngemuva kokuphuma.',
    planNote: 'Idinga iplani ye-Start noma ephakeme.',
  },
  newsletter_signup: {
    title: 'Ukubhalisela incwadi yezindaba',
    body: 'Ifomu elilula lokubhalisela i-imeyili ezansi kwesitolo sakho ukuze izivakashi zijoyine uhlu lwakho.',
    planNote: 'Kufakiwe kuwo wonke amaplani (ukukhetha ekusethweni).',
  },
  calcom_bookings: {
    title: 'Ukubhuka nge-Cal.com',
    body: 'Bonisa ikhalenda lokubhuka ekhasini lakho lokuxhumana (ungeza isixhumanisi se-Cal.com kamuva kuzilungiselelo).',
    planNote: 'Idinga iplani ye-Grow noma ephakeme.',
  },
  courier_guy_shipping: {
    title: 'Ukuthumela nge-Courier Guy',
    body: 'Bonisa izicelo zokuthumela ezibukhoma ze-Courier Guy e-checkout uma sivumela izilinganiso ku-akhawunti yakho.',
    planNote: 'Idinga iplani ye-Grow noma ephakeme.',
  },
  news_publisher_site: {
    title: 'Isayithi somshicileli wezindaba',
    body: 'Shicilela izindaba, izigaba nokusesha — isipiliyoni esiphelele sezindaba zendawo kubafundi.',
    planNote: 'Iplani yezindaba / iphephandaba.',
  },
  storefront_contact_form: {
    title: 'Ifomu lokuxhumana',
    body: 'Ifomu lokuxhumana esitolo sakho ukuze izivakashi zikuthumele umlayezo ngaphandle kwe-app ye-imeyili.',
    planNote: 'Kufakiwe ku-Mahhala.',
  },
  storefront_about_page: {
    title: 'Ikhasi le-About / Indaba yethu',
    body: 'Yengeza ikhasi le-About nenkinobho ethi “Indaba yethu” ekhaya.',
    planNote: 'Ukukhetha.',
  },
  storefront_shipping_page: {
    title: 'Ikhasi lokuthumela',
    body: 'Ikhasi le-/shipping elinemibhalo eneutral ongayihlela — uma uthumela ama-oda.',
    planNote: 'Ukukhetha.',
  },
  storefront_returns_page: {
    title: 'Ikhasi lokubuyisa',
    body: 'Ikhasi le-/returns lepolisi yakho yokubuyisa.',
    planNote: 'Ukukhetha.',
  },
  storefront_faq_page: {
    title: 'Ikhasi le-FAQ',
    body: 'Ikhasi elifushane le-FAQ ongalinweba kamuva.',
    planNote: 'Ukukhetha.',
  },
  storefront_privacy_page: {
    title: 'Inqubomgomo yobumfihlo',
    body: 'Ikhasi lokuqala lobumfihlo elisebenzisa igama lesitolo nesithintana.',
    planNote: 'Ukukhetha.',
  },
  storefront_terms_page: {
    title: 'Imigomo yesevisi',
    body: 'Ikhasi lokuqala lemigomo ongayihlela nomeluleki wakho.',
    planNote: 'Ukukhetha.',
  },
  storefront_articles_promo: {
    title: 'Izindaba esitolo',
    body: 'Bonisa izindaba kumenyu nasethelo ekhaya lapho ushicilela.',
    planNote: 'Ukukhetha.',
  },
  storefront_community_band: {
    title: 'Ibhendi yomphakathi',
    body: 'Ibhendi ekugcineni ekhaya ikukhuthaza ukudala i-akhawunti.',
    planNote: 'Ukukhetha.',
  },
  storefront_cookie_notice: {
    title: 'Isaziso samakhukhi',
    body: 'Ibhena elincane samakhukhi; ivezwa futhi uma i-analytics idinga amakhukhi.',
    planNote: 'Ukukhetha.',
  },
};

const XH: Record<FeatureConsentId, Copy> = {
  whatsapp_email_enquiries: {
    title: 'Imibuzo ye-WhatsApp ne-imeyile',
    body: 'Abathengi bongeza izinto ekalishini kwaye bathumele i-odolo nge-WhatsApp okanye i-imeyile kwi-checkout, endaweni yokuhlawula ku-intanethi. Ilungile kwiisayithi zasimahla nezicelo.',
    planNote: 'Ifakwe kwiplani yasimahla.',
  },
  ai_assisted_edits: {
    title: 'Uhlengahlengiso oluxhaswa yi-AI',
    body: 'Sebenzisa i-AI kwideshibhodi yomnini ukuhlaziya umbhalo, imibala nokuqukethwe ngaphakathi komda wanyanga.',
    planNote: 'Iyafumaneka kuzo zonke iiplani (imida iyahluka).',
  },
  online_card_checkout: {
    title: 'Uhlawulo lwekhadi ku-intanethi',
    body: 'Abathengi bahlawula ngekhadi e-checkout. Qala ngokwenza nokuqinisekisa i-akhawunti yakho ye-Yoco; iqela lethu liyidibanisa — awuyi kuncamathisela izitshixo zingafihliwe apha.',
    planNote: 'Ifuna iplani ye-Start okanye ephezulu.',
  },
  custom_domain: {
    title: 'Isizinda esikhethekileyo',
    body: 'Sebenzisa igama lesizinda lakho endaweni yedilesi yasimahla ye-your-site.vercel.app. Iqela lethu liza kunceda nge-DNS emva kokupapasha.',
    planNote: 'Ifuna iplani ye-Start okanye ephezulu.',
  },
  newsletter_signup: {
    title: 'Ukubhalisela incwadi yezindaba',
    body: 'Ifomu elula lokubhalisela i-imeyile efooter yesitolo ukuze undwendwe lungene kuluhlu lwakho.',
    planNote: 'Ifakwe kuzo zonke iiplani (ukhetho ekusetyweni).',
  },
  calcom_bookings: {
    title: 'Ukubhukisha nge-Cal.com',
    body: 'Bonisa ikhalenda yokubhukisha kwiphepha lakho lokunxibelelana (wongeza ikhonkco le-Cal.com kamva kuseto).',
    planNote: 'Ifuna iplani ye-Grow okanye ephezulu.',
  },
  courier_guy_shipping: {
    title: 'Ukuthumela nge-Courier Guy',
    body: 'Bonisa izibalo zokuthumela ezibukhoma ze-Courier Guy e-checkout xa sivumela iireyithi kwi-akhawunti yakho.',
    planNote: 'Ifuna iplani ye-Grow okanye ephezulu.',
  },
  news_publisher_site: {
    title: 'Isayithi yompapashi weendaba',
    body: 'Papasha iindaba, iindidi nokukhangela — amava epheleleyo eendaba zendawo kubafundi.',
    planNote: 'Iplani yeendaba / iphephandaba.',
  },
  storefront_contact_form: {
    title: 'Ifomu yokunxibelelana',
    body: 'Ifomu yokunxibelelana kwisitolo ukuze undwendwe luthumele umyalezo ngaphandle kwe-app ye-imeyile.',
    planNote: 'Ifakwe kwiplani yasimahla.',
  },
  storefront_about_page: {
    title: 'Iphepha le-About / Ibali lethu',
    body: 'Yongeza iphepha le-About nenqobo ethi “Ibali lethu” ekhaya.',
    planNote: 'Ukhetho.',
  },
  storefront_shipping_page: {
    title: 'Iphepha lokuthumela',
    body: 'Iphepha le-/shipping elinemibhalo eneutral ongayihlela — ukuba uthumela ii-odolo.',
    planNote: 'Ukhetho.',
  },
  storefront_returns_page: {
    title: 'Iphepha lokubuyisela',
    body: 'Iphepha le-/returns lepolisi yakho yokubuyisela.',
    planNote: 'Ukhetho.',
  },
  storefront_faq_page: {
    title: 'Iphepha le-FAQ',
    body: 'Iphepha elifutshane le-FAQ ongalandise kamva.',
    planNote: 'Ukhetho.',
  },
  storefront_privacy_page: {
    title: 'Umthetho wobumfihlo',
    body: 'Iphepha lokuqala lobumfihlo elisebenzisa igama lesitolo kunye nexhumana.',
    planNote: 'Ukhetho.',
  },
  storefront_terms_page: {
    title: 'Imiqathango yesevisi',
    body: 'Iphepha lokuqala lemigomo ongayihlela nomcebisi wakho.',
    planNote: 'Ukhetho.',
  },
  storefront_articles_promo: {
    title: 'Iindaba kwisitolo',
    body: 'Bonisa iindaba kumenyu kunye nesethelo ekhaya xa upapasha.',
    planNote: 'Ukhetho.',
  },
  storefront_community_band: {
    title: 'Ibhanti yoluntu',
    body: 'Ibhanti ekugqibeleni ekhaya ikukhuthaza ukuba udalé i-akhawunti.',
    planNote: 'Ukhetho.',
  },
  storefront_cookie_notice: {
    title: 'Isaziso seecookies',
    body: 'Ibhena encinci yee-cookie; ibonakala nemiba i-analytics idinga i-cookies.',
    planNote: 'Ukhetho.',
  },
};

const TABLES: Record<ScriptedChatLang, Record<FeatureConsentId, Copy>> = {
  en: EN,
  af: AF,
  zu: ZU,
  xh: XH,
};

const INTRO: Record<ScriptedChatLang, string> = {
  en: 'Before we wrap up, I will ask about each optional feature in plain language. Nothing turns on unless you tap Yes. Skip or No means leave it off.',
  af: 'Voordat ons klaarmaak, vra ek oor elke opsionele kenmerk in eenvoudige taal. Niks skakel aan tensy jy Ja tik nie. Slaan oor of Nee beteken los dit af.',
  zu: 'Ngaphambi kokuba siqede, ngizokubuza ngomsebenzi ongakhethwayo ngamunye ngolimi olulula. Akukho okuvulwayo ngaphandle kokuba uchofoze Yebo. Yeqa noma Cha kusho ukushiya kucishiwe.',
  xh: 'Phambi kokuba sigqibe, ndiza kukubuza ngempawu nganye ekhethwayo ngolwimi olulula. Akukho nto ivulwayo ngaphandle kokuba ucofa Ewe. Yeqa okanye Hayi kuthetha uyishiye icinyiwe.',
};

const TURN_ON: Record<ScriptedChatLang, string> = {
  en: 'Turn this on? (Yes / No / Skip)',
  af: 'Skakel dit aan? (Ja / Nee / Slaan oor)',
  zu: 'Vula lokhu? (Yebo / Cha / Yeqa)',
  xh: 'Vula oku? (Ewe / Hayi / Yeqa)',
};

export function featureConsentIntro(lang: ScriptedChatLang): string {
  return INTRO[lang] ?? INTRO.en;
}

export function featureConsentExplanation(lang: ScriptedChatLang, id: FeatureConsentId): Copy {
  const table = TABLES[lang] ?? TABLES.en;
  return table[id] ?? EN[id];
}

export const FEATURE_CONSENT_YES = 'Yes';
export const FEATURE_CONSENT_NO = 'No';
export const FEATURE_CONSENT_SKIP = 'Skip';

export function featureConsentPromptForState(
  lang: ScriptedChatLang,
  id: FeatureConsentId
): string {
  const copy = featureConsentExplanation(lang, id);
  const turnOn = TURN_ON[lang] ?? TURN_ON.en;
  return `${copy.title}\n\n${copy.body}\n\n${copy.planNote}\n\n${turnOn}`;
}

const NEWS_SECTION_COMMERCE: Record<ScriptedChatLang, string> = {
  en: 'The News plan turns your site into a full local news publisher with articles, categories, and search — not an add-on to a shop.',
  af: 'Die Nuus-plan maak jou werf ’n volle plaaslike nuuspubliseerder met artikels, kategorieë en soektog — nie ’n byvoeging tot ’n winkel nie.',
  // needs native speaker review
  zu: 'Uhlelo lwasezindaba luguqula isayithi lakho lube umshicileli wezindaba zendawo ogcwele — hhayi isengezo esitolo.',
  xh: 'Isicwangciso seendaba senza isayithi yakho ibe ngumshicileli weendaba zendawo opheleleyo — hayi isongezelelo kwivenkile.',
};

const NEWS_PUBLISHER_REQUIRED: Record<ScriptedChatLang, string> = {
  en: 'Needs a full news publisher site.',
  af: 'Benodig ’n volle nuuspubliseerder-werf.',
  // needs native speaker review
  zu: 'Kudinga isayithi yomshicileli wezindaba ephelele.',
  xh: 'Ifuna isayithi yomshicileli weendaba epheleleyo.',
};

const COMMERCE_ONLY_FEATURE: Record<ScriptedChatLang, string> = {
  en: 'For online shop sites only.',
  af: 'Slegs vir aanlyn-winkelwerwe.',
  // needs native speaker review
  zu: 'Kumawebhusayithi esitolo ku-inthanethi kuphela.',
  xh: 'Kwizayithi zevenkile ku-intanethi kuphela.',
};

/** English default for owner dashboard panels that do not pass a language. */
export const FEATURE_CONSENT_NEWS_SECTION_COMMERCE_COPY = NEWS_SECTION_COMMERCE.en;

export function featureConsentNewsSectionCommerceCopy(lang: ScriptedChatLang): string {
  return NEWS_SECTION_COMMERCE[lang] ?? NEWS_SECTION_COMMERCE.en;
}

export function featureConsentNewsPublisherSiteRequiredHint(lang: ScriptedChatLang): string {
  return NEWS_PUBLISHER_REQUIRED[lang] ?? NEWS_PUBLISHER_REQUIRED.en;
}

export function featureConsentCommerceOnlyFeatureHint(lang: ScriptedChatLang): string {
  return COMMERCE_ONLY_FEATURE[lang] ?? COMMERCE_ONLY_FEATURE.en;
}

export function featureConsentNewsUpgradeLinkLabel(): string {
  return featureConsentNewsUpgradeLinkLabelLocalized('en');
}

export function featureConsentNewsUpgradeLinkLabelLocalized(lang: ScriptedChatLang): string {
  const label = planPublicLabelLocalized('news', lang);
  const templates: Record<ScriptedChatLang, string> = {
    en: `Upgrade to ${label}`,
    af: `Gradeer op na ${label}`,
    // needs native speaker review
    zu: `Thuthukela ku-${label.charAt(0).toLowerCase()}${label.slice(1)}`,
    xh: `Nyukela ku-${label.charAt(0).toLowerCase()}${label.slice(1)}`,
  };
  return templates[lang] ?? templates.en;
}