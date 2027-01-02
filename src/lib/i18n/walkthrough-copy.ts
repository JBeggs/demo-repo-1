import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';

/**
 * Copy for the first-visit walkthrough (before the chat wizard) and /how-pricing-works.
 * af, zu and xh: NEEDS NATIVE SPEAKER REVIEW (machine-assisted drafts, 12 Dec 2026).
 * Prices are never typed here: they are {placeholders} filled from src/config/walkthrough-pricing.ts.
 */
export type WalkthroughKey =
  | 'regionLabel'
  | 'languageLabel'
  | 'stepOf'
  | 'skip'
  | 'skipAria'
  | 'back'
  | 'next'
  | 'begin'
  | 'backToBuilder'
  | 'reopen'
  | 'reopenAria'
  | 'pageTitle'
  | 's1Kicker'
  | 's1Title'
  | 's1Body'
  | 's1P1'
  | 's1P2'
  | 's1P3'
  | 's1P4'
  | 's2Kicker'
  | 's2Title'
  | 's2Body'
  | 's2I1'
  | 's2I2'
  | 's2I3'
  | 's2I4'
  | 's2I5'
  | 's3Kicker'
  | 's3Title'
  | 's3Lead'
  | 's3Sub'
  | 's3PlanLegend'
  | 'planPerMonth'
  | 'nameLabel'
  | 'namePlaceholder'
  | 'previewLabel'
  | 'previewSlugDefault'
  | 'previewProducts'
  | 'previewAiEdits'
  | 'previewWhatsApp'
  | 'previewCard'
  | 'previewBook'
  | 'previewCourier'
  | 'previewNews'
  | 'previewStory'
  | 'previewShop'
  | 'previewSummaryWhatsApp'
  | 'previewSummaryCard'
  | 'previewSummaryExtras'
  | 'previewSummaryNews'
  | 'billTitle'
  | 'billPlan'
  | 'billHosting'
  | 'billSetupFee'
  | 'billSetupFeeAnnualNote'
  | 'billIncluded'
  | 'billTotal'
  | 'billTotalAnnual'
  | 'billYear'
  | 'billDomain'
  | 'billFine'
  | 's4Kicker'
  | 's4Title'
  | 's4P1'
  | 's4P2'
  | 's4P3'
  | 's4P4'
  | 's4Ready'
  | 's4ReadyPage';

type WalkthroughTable = Record<WalkthroughKey, string>;

const EN: WalkthroughTable = {
  regionLabel: "How the site builder works",
  languageLabel: "Language",
  stepOf: "Step {n} of {total}",
  skip: "Skip",
  skipAria: "Skip this introduction and go to the chat",
  back: "Back",
  next: "Next",
  begin: "Start building",
  backToBuilder: "Back to the builder",
  reopen: "How it works",
  reopenAria: "How it works: open the introduction again",
  pageTitle: "How pricing works",
  s1Kicker: "Welcome",
  s1Title: "Your own website, built by chatting",
  s1Body: "A setup assistant asks you simple questions, one at a time, and builds your site from your answers.",
  s1P1: "It writes your home page, About page and product descriptions with you.",
  s1P2: "It can design a logo and a homepage banner, or use photos you upload.",
  s1P3: "You check everything on one review screen before anything goes live.",
  s1P4: "Your answers are saved in this browser, so you can stop and come back later.",
  s2Kicker: "Before you start",
  s2Title: "What you'll need",
  s2Body: "Set aside about 15 minutes. Most things can be changed after launch.",
  s2I1: "Your business name and what you sell or do",
  s2I2: "An email address and a password for your owner account",
  s2I3: "How customers reach you: phone, WhatsApp or email",
  s2I4: "A few products or services with prices (optional)",
  s2I5: "Photos or a logo, if you have them (optional)",
  s3Kicker: "Pricing",
  s3Title: "How pricing works",
  s3Lead: "R0 to build and launch, {hosting} a month to keep it online ({hostingYear} a year).",
  s3Sub:
    "Paid plans include hosting and a {setupMonthly} once-off setup fee ({setupAnnual} on annual billing, {discount}% off). Free has no setup fee. Pick a plan and billing period to preview.",
  s3PlanLegend: "Choose a plan to preview",
  planPerMonth: "{price} a month",
  nameLabel: "Your business name (only for this preview, not saved)",
  namePlaceholder: "Your business",
  previewLabel: "Preview of your site",
  previewSlugDefault: "yourbusiness",
  previewProducts: "Up to {count} products",
  previewAiEdits: "{count} AI edits a month",
  previewWhatsApp: "Order on WhatsApp",
  previewCard: "Pay by card",
  previewBook: "Book a time",
  previewCourier: "Courier delivery",
  previewNews: "Latest news",
  previewStory: "Top story",
  previewShop: "Shop",
  previewSummaryWhatsApp: "Address: {address}. Customers order on WhatsApp or by email.",
  previewSummaryCard: "Address: {address}. Customers pay by card.",
  previewSummaryExtras: "Courier delivery and bookings can be switched on.",
  previewSummaryNews: "Magazine layout with news sections.",
  billTitle: "Your bill (estimate)",
  billPlan: "{plan} plan",
  billHosting: "Hosting",
  billSetupFee: "Once-off setup fee",
  billSetupFeeAnnualNote: "({discount}% off on annual billing)",
  billIncluded: "Included",
  billTotal: "Subscription total a month",
  billTotalAnnual: "Subscription total a year",
  billYear: "Monthly billing alternative: {price} a year if paid yearly (two months free).",
  billDomain: "Your own .co.za address is extra, from {price} a year. Available from {startPlan}.",
  billFine: "This is an estimate. Before you pay anything, you will see the exact amount, when it starts and whether VAT is added.",
  s4Kicker: "Launch",
  s4Title: "What happens at launch",
  s4P1: "You confirm everything on the review screen. We then create your owner account and your site.",
  s4P2: "Your site goes live on its web address, usually within a few minutes.",
  s4P3: "You sign in to your owner dashboard to add products and update your site.",
  s4P4: "You pay only if you choose a paid plan and confirm the price.",
  s4Ready: "Ready? The assistant starts by asking which language you want to use.",
  s4ReadyPage: "Go back to the builder whenever you are ready.",
};

/** NEEDS NATIVE SPEAKER REVIEW */
const AF: WalkthroughTable = {
  regionLabel: "Hoe die webwerfbouer werk",
  languageLabel: "Taal",
  stepOf: "Stap {n} van {total}",
  skip: "Slaan oor",
  skipAria: "Slaan hierdie inleiding oor en gaan na die klets",
  back: "Terug",
  next: "Volgende",
  begin: "Begin bou",
  backToBuilder: "Terug na die bouer",
  reopen: "Hoe dit werk",
  reopenAria: "Hoe dit werk: maak die inleiding weer oop",
  pageTitle: "Hoe pryse werk",
  s1Kicker: "Welkom",
  s1Title: "Jou eie webwerf, gebou deur te klets",
  s1Body: "'n Opstelassistent vra jou eenvoudige vrae, een op 'n slag, en bou jou werf uit jou antwoorde.",
  s1P1: "Dit skryf jou tuisblad, Oor ons-blad en produkbeskrywings saam met jou.",
  s1P2: "Dit kan 'n logo en 'n tuisbladbanier ontwerp, of foto's gebruik wat jy oplaai.",
  s1P3: "Jy kontroleer alles op een hersieningskerm voordat enigiets lewendig gaan.",
  s1P4: "Jou antwoorde word in hierdie blaaier gestoor, sodat jy kan stop en later terugkom.",
  s2Kicker: "Voor jy begin",
  s2Title: "Wat jy nodig het",
  s2Body: "Sit sowat 15 minute opsy. Die meeste dinge kan ná die bekendstelling verander word.",
  s2I1: "Jou besigheid se naam en wat jy verkoop of doen",
  s2I2: "'n E-posadres en 'n wagwoord vir jou eienaarsrekening",
  s2I3: "Hoe kliënte jou bereik: telefoon, WhatsApp of e-pos",
  s2I4: "'n Paar produkte of dienste met pryse (opsioneel)",
  s2I5: "Foto's of 'n logo, as jy dit het (opsioneel)",
  s3Kicker: "Pryse",
  s3Title: "Hoe pryse werk",
  s3Lead: "R0 om te bou en bekend te stel, {hosting} per maand om dit aanlyn te hou ({hostingYear} per jaar).",
  s3Sub:
    "Betaalde planne sluit webhosting in en 'n {setupMonthly} eenmalige opstelfooi in ({setupAnnual} by jaarfakturering, {discount}% af). Gratis het geen opstelfooi nie. Kies 'n plan en faktuurperiode om te voorskou.",
  s3PlanLegend: "Kies 'n plan om te voorskou",
  planPerMonth: "{price} per maand",
  nameLabel: "Jou besigheid se naam (net vir hierdie voorskou, word nie gestoor nie)",
  namePlaceholder: "Jou besigheid",
  previewLabel: "Voorskou van jou werf",
  previewSlugDefault: "joubesigheid",
  previewProducts: "Tot {count} produkte",
  previewAiEdits: "{count} KI-wysigings per maand",
  previewWhatsApp: "Bestel op WhatsApp",
  previewCard: "Betaal met kaart",
  previewBook: "Bespreek 'n tyd",
  previewCourier: "Koerieraflewering",
  previewNews: "Jongste nuus",
  previewStory: "Hoofberig",
  previewShop: "Winkel",
  previewSummaryWhatsApp: "Adres: {address}. Kliënte bestel op WhatsApp of per e-pos.",
  previewSummaryCard: "Adres: {address}. Kliënte betaal met kaart.",
  previewSummaryExtras: "Koerieraflewering en besprekings kan aangeskakel word.",
  previewSummaryNews: "Tydskrifuitleg met nuusafdelings.",
  billTitle: "Jou rekening (skatting)",
  billPlan: "{plan}-plan",
  billHosting: "Webhosting",
  billSetupFee: "Eenmalige opstelfooi",
  billSetupFeeAnnualNote: "({discount}% af op jaarfakturering)",
  billIncluded: "Ingesluit",
  billTotal: "Intekening-totaal per maand",
  billTotalAnnual: "Intekening-totaal per jaar",
  billYear: "Maandelikse alternatief: {price} per jaar as jy jaarliks betaal (twee maande gratis).",
  billDomain: "Jou eie .co.za-adres kos ekstra, vanaf {price} per jaar. Beskikbaar vanaf {startPlan}.",
  billFine: "Dit is 'n skatting. Voordat jy enigiets betaal, sien jy die presiese bedrag, wanneer dit begin en of BTW bygevoeg word.",
  s4Kicker: "Bekendstelling",
  s4Title: "Wat gebeur by bekendstelling",
  s4P1: "Jy bevestig alles op die hersieningskerm. Dan skep ons jou eienaarsrekening en jou werf.",
  s4P2: "Jou werf gaan lewendig op sy webadres, gewoonlik binne 'n paar minute.",
  s4P3: "Jy meld aan by jou eienaarspaneelbord om produkte by te voeg en jou werf by te werk.",
  s4P4: "Jy betaal net as jy 'n betaalde plan kies en die prys bevestig.",
  s4Ready: "Gereed? Die assistent begin deur te vra watter taal jy wil gebruik.",
  s4ReadyPage: "Gaan terug na die bouer wanneer jy gereed is.",
};

/** NEEDS NATIVE SPEAKER REVIEW */
const ZU: WalkthroughTable = {
  regionLabel: "Indlela isakhi samawebhusayithi esisebenza ngayo",
  languageLabel: "Ulimi",
  stepOf: "Isinyathelo {n} kwezingu-{total}",
  skip: "Yeqa",
  skipAria: "Yeqa lesi sethulo uye engxoxweni",
  back: "Emuva",
  next: "Okulandelayo",
  begin: "Qala ukwakha",
  backToBuilder: "Buyela esakhini",
  reopen: "Kusebenza kanjani",
  reopenAria: "Kusebenza kanjani: vula isethulo futhi",
  pageTitle: "Amanani asebenza kanjani",
  s1Kicker: "Siyakwamukela",
  s1Title: "Iwebhusayithi yakho, eyakhiwa ngokuxoxa",
  s1Body: "Umsizi wokusetha ukubuza imibuzo elula, owodwa ngesikhathi, bese akha isayithi yakho ngezimpendulo zakho.",
  s1P1: "Ubhala nawe ikhasi lakho lasekhaya, ikhasi elithi Mayelana Nathi kanye nezincazelo zemikhiqizo.",
  s1P2: "Angaklama ilogo nesibhengezo sekhasi lasekhaya, noma asebenzise izithombe ozilayishayo.",
  s1P3: "Uhlola konke esikrinini esisodwa sokubuyekeza ngaphambi kokuba kushicilelwe.",
  s1P4: "Izimpendulo zakho zigcinwa kulesi siphequluli, ngakho ungama bese ubuya kamuva.",
  s2Kicker: "Ngaphambi kokuqala",
  s2Title: "Ozokudinga",
  s2Body: "Beka eceleni cishe imizuzu eyi-15. Iningi lezinto lingashintshwa ngemuva kokwethula.",
  s2I1: "Igama lebhizinisi lakho nokuthi uthengisani noma wenzani",
  s2I2: "Ikheli le-imeyili nephasiwedi ye-akhawunti yakho yomnikazi",
  s2I3: "Indlela amakhasimende akuthola ngayo: ucingo, i-WhatsApp noma i-imeyili",
  s2I4: "Imikhiqizo noma izinsizakalo ezimbalwa namanani azo (akuphoqelekile)",
  s2I5: "Izithombe noma ilogo, uma unazo (akuphoqelekile)",
  s3Kicker: "Amanani",
  s3Title: "Amanani asebenza kanjani",
  s3Lead: "R0 ukwakha nokwethula, {hosting} ngenyanga ukuze isayithi ihlale ku-inthanethi ({hostingYear} ngonyaka).",
  s3Sub:
    "Izinhlelo ezikhokhelwayo zifaka phakathi ukusingathwa kwesayithi kanye nemali yokusetha eyodwa engu-{setupMonthly} ({setupAnnual} ngebhalwe ngonyaka, {discount}% isaphulelo). Mahhala ayinayo imali yokusetha. Khetha uhlelo nesikhathi sebhili ukuze ubone umzekelo.",
  s3PlanLegend: "Khetha uhlelo ukuze ubone isibonelo",
  planPerMonth: "{price} ngenyanga",
  nameLabel: "Igama lebhizinisi lakho (lalesi sibonelo kuphela, aligcinwa)",
  namePlaceholder: "Ibhizinisi lakho",
  previewLabel: "Isibonelo sesayithi yakho",
  previewSlugDefault: "ibhizinisilakho",
  previewProducts: "Kuze kube yimikhiqizo engu-{count}",
  previewAiEdits: "Ukuhlela kwe-AI okungu-{count} ngenyanga",
  previewWhatsApp: "Oda nge-WhatsApp",
  previewCard: "Khokha ngekhadi",
  previewBook: "Bhukha isikhathi",
  previewCourier: "Ukulethwa yi-courier",
  previewNews: "Izindaba zakamuva",
  previewStory: "Indaba enkulu",
  previewShop: "Isitolo",
  previewSummaryWhatsApp: "Ikheli: {address}. Amakhasimende a-oda nge-WhatsApp noma nge-imeyili.",
  previewSummaryCard: "Ikheli: {address}. Amakhasimende akhokha ngekhadi.",
  previewSummaryExtras: "Ukulethwa yi-courier nokubhukha kungavulwa.",
  previewSummaryNews: "Isakhiwo somagazini esinezigaba zezindaba.",
  billTitle: "Isikweletu sakho (isilinganiso)",
  billPlan: "Uhlelo: {plan}",
  billHosting: "Ukusingathwa kwesayithi",
  billSetupFee: "Imali yokusetha eyodwa",
  billSetupFeeAnnualNote: "({discount}% isaphulelo ekubhalisweni konyaka)",
  billIncluded: "Kufakiwe",
  billTotal: "Isamba sebhigimande ngenyanga",
  billTotalAnnual: "Isamba sebhigimande ngonyaka",
  billYear: "Okokubhatala ngenyanga: {price} ngonyaka uma ukhokha ngonyaka (izinyanga ezimbili zamahhala).",
  billDomain: "Ikheli lakho le-.co.za likhokhelwa ngokwehlukile, kusukela ku-{price} ngonyaka. Litholakala kusukela kuhlelo lwe-{startPlan}.",
  billFine: "Lesi yisilinganiso. Ngaphambi kokuthi ukhokhe noma yini, uzobona inani eliqondile, ukuthi liqala nini nokuthi i-VAT iyengezwa yini.",
  s4Kicker: "Ukwethula",
  s4Title: "Kwenzekani uma wethula",
  s4P1: "Uqinisekisa konke esikrinini sokubuyekeza. Bese sakha i-akhawunti yakho yomnikazi nesayithi yakho.",
  s4P2: "Isayithi yakho iba bukhoma ekhelini layo lewebhu, ngokuvamile phakathi kwemizuzu embalwa.",
  s4P3: "Ungena kudeshibhodi yakho yomnikazi ukuze wengeze imikhiqizo futhi ubuyekeze isayithi yakho.",
  s4P4: "Ukhokha kuphela uma ukhetha uhlelo olukhokhelwayo futhi uqinisekisa inani.",
  s4Ready: "Usulungile? Umsizi uqala ngokubuza ukuthi ufuna ukusebenzisa luphi ulimi.",
  s4ReadyPage: "Buyela esakhini noma nini uma usulungile.",
};

/** NEEDS NATIVE SPEAKER REVIEW */
const XH: WalkthroughTable = {
  regionLabel: "Indlela umakhi wewebhusayithi osebenza ngayo",
  languageLabel: "Ulwimi",
  stepOf: "Inyathelo {n} kwe-{total}",
  skip: "Tsiba",
  skipAria: "Tsiba le ntshayelelo uye kwincoko",
  back: "Emva",
  next: "Okulandelayo",
  begin: "Qalisa ukwakha",
  backToBuilder: "Buyela kumakhi",
  reopen: "Isebenza njani",
  reopenAria: "Isebenza njani: vula intshayelelo kwakhona",
  pageTitle: "Amaxabiso asebenza njani",
  s1Kicker: "Wamkelekile",
  s1Title: "Iwebhusayithi yakho, eyakhiwa ngokuncokola",
  s1Body: "Umncedisi wokuseta ukubuza imibuzo elula, ngamnye ngexesha, aze akhe isayithi yakho ngeempendulo zakho.",
  s1P1: "Ubhala nawe ikhasi lakho lasekhaya, ikhasi elithi Malunga Nathi kunye neenkcazelo zeemveliso.",
  s1P2: "Unokuyila ilogo nebhena yekhasi lasekhaya, okanye asebenzise iifoto ozilayishayo.",
  s1P3: "Ujonga yonke into kwiskrini esinye sokuphonononga phambi kokuba nantoni na ipapashwe.",
  s1P4: "Iimpendulo zakho zigcinwa kule bhrawuza, ngoko unokuyeka uze ubuye kamva.",
  s2Kicker: "Phambi kokuba uqalise",
  s2Title: "Oza kukufuna",
  s2Body: "Beka ecaleni malunga nemizuzu eli-15. Uninzi lwezinto lunokutshintshwa emva kokupapasha.",
  s2I1: "Igama leshishini lakho nento oyithengisayo okanye oyenzayo",
  s2I2: "Idilesi ye-imeyile kunye nephasiwedi ye-akhawunti yakho yomnini",
  s2I3: "Indlela abathengi abafikelela ngayo kuwe: umnxeba, i-WhatsApp okanye i-imeyile",
  s2I4: "Iimveliso okanye iinkonzo ezimbalwa namaxabiso azo (akunyanzelekanga)",
  s2I5: "Iifoto okanye ilogo, ukuba unazo (akunyanzelekanga)",
  s3Kicker: "Amaxabiso",
  s3Title: "Amaxabiso asebenza njani",
  s3Lead: "R0 ukwakha nokupapasha, {hosting} ngenyanga ukuze isayithi ihlale kwi-intanethi ({hostingYear} ngonyaka).",
  s3Sub:
    "Iiplani ezihlawulelwayo ziquka ukubanjwa kwesayithi kunye nemali yokuseta eyodwa engu-{setupMonthly} ({setupAnnual} ngebhilile ngonyaka, {discount}% isaphulelo). Simahla ayinayo imali yokuseta. Khetha iplani nexesha lebhili ukuze ubone umzekelo.",
  s3PlanLegend: "Khetha iplani ukuze ubone umzekelo",
  planPerMonth: "{price} ngenyanga",
  nameLabel: "Igama leshishini lakho (lalo mzekelo kuphela, aligcinwa)",
  namePlaceholder: "Ishishini lakho",
  previewLabel: "Umzekelo wesayithi yakho",
  previewSlugDefault: "ishishinilakho",
  previewProducts: "Ukuya kutsho kwiimveliso ezi-{count}",
  previewAiEdits: "Ulungiso lwe-AI olu-{count} ngenyanga",
  previewWhatsApp: "Odola nge-WhatsApp",
  previewCard: "Hlawula ngekhadi",
  previewBook: "Bhukisha ixesha",
  previewCourier: "Ukuhanjiswa yi-courier",
  previewNews: "Iindaba zamva nje",
  previewStory: "Ibali eliphambili",
  previewShop: "Ivenkile",
  previewSummaryWhatsApp: "Idilesi: {address}. Abathengi baodola nge-WhatsApp okanye nge-imeyile.",
  previewSummaryCard: "Idilesi: {address}. Abathengi bahlawula ngekhadi.",
  previewSummaryExtras: "Ukuhanjiswa yi-courier nokubhukisha kunokuvulwa.",
  previewSummaryNews: "Uyilo lwemagazini olunamacandelo eendaba.",
  billTitle: "Ibhili yakho (uqikelelo)",
  billPlan: "Iplani: {plan}",
  billHosting: "Ukubanjwa kwesayithi",
  billSetupFee: "Imirhumo yokuseta kanye",
  billSetupFeeAnnualNote: "({discount}% isaphulelo ekubhalisweni konyaka)",
  billIncluded: "Kuqukiwe",
  billTotal: "Isixa senkontileka ngenyanga",
  billTotalAnnual: "Isixa senkontileka ngonyaka",
  billYear: "Ukubhatala ngenyanga: {price} ngonyaka ukuba uhlawula ngonyaka (iinyanga ezimbili simahla).",
  billDomain: "Idilesi yakho ye-.co.za ihlawulelwa ngokwahlukeneyo, ukusuka kwi-{price} ngonyaka. Ifumaneka ukusuka kwiplani ye-{startPlan}.",
  billFine: "Olu luqikelelo. Phambi kokuba uhlawule nantoni na, uya kubona isixa esichanekileyo, ukuba siqala nini nokuba i-VAT iyongezwa na.",
  s4Kicker: "Ukupapasha",
  s4Title: "Kwenzeka ntoni xa upapasha",
  s4P1: "Uqinisekisa yonke into kwiskrini sokuphonononga. Emva koko senza i-akhawunti yakho yomnini nesayithi yakho.",
  s4P2: "Isayithi yakho iba bukhoma kwidilesi yayo yewebhu, ngesiqhelo kwimizuzu embalwa.",
  s4P3: "Ungena kwideshibhodi yakho yomnini ukuze wongeze iimveliso kwaye uhlaziye isayithi yakho.",
  s4P4: "Uhlawula kuphela ukuba ukhetha iplani ehlawulelwayo kwaye uqinisekisa ixabiso.",
  s4Ready: "Ulungile? Umncedisi uqala ngokubuza ukuba ufuna ukusebenzisa luphi ulwimi.",
  s4ReadyPage: "Buyela kumakhi nanini na xa ulungile.",
};

const TABLES: Record<ScriptedChatLang, WalkthroughTable> = { en: EN, af: AF, zu: ZU, xh: XH };

export const WALKTHROUGH_COPY_EN = EN;

/** Languages whose walkthrough copy still needs a native speaker's review. */
export const WALKTHROUGH_NEEDS_NATIVE_REVIEW: readonly ScriptedChatLang[] = ['af', 'zu', 'xh'];

export function wtString(
  lang: string | undefined,
  key: WalkthroughKey,
  params?: Record<string, string | number>
): string {
  let text = TABLES[asScriptedChatLang(lang)][key];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}
