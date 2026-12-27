import type { StoreLayoutId } from '@/lib/site-config';
import { HOMEPAGE_LAYOUTS } from '@/config/store-layout-catalog';
import type { ProductLimitSnapshot } from '@/lib/commerce/product-limits';
import type { ScriptedChatLang } from './scripted-chat-lang';
import { isScriptedChatLang } from './scripted-chat-lang';
import type { AiPlanId } from '@/config/ai-allowances';
import { AI_PLANS } from '@/config/ai-allowances';

export type AssistantMessageKey =
  | 'passwordSavedCompanyName'
  | 'companyNamePrompt'
  | 'loveItBusinessType'
  | 'whatTypeSite'
  | 'businessContextIntro'
  | 'newsroomReady'
  | 'newsroomReadyWithExtras'
  | 'newsCoverageAreas'
  | 'newsCoverageAreasWithPlan'
  | 'newsTownsPrompt'
  | 'newsSectionsPrompt'
  | 'newsSectionsListPrompt'
  | 'newsEditorsPrompt'
  | 'newsEditorsMinPrompt'
  | 'pickBrandColoursPicker'
  | 'pickBrandColourStorefront'
  | 'pickBrandColour'
  | 'brandColorsConfirmedAck'
  | 'brandColorsChangeHint'
  | 'layoutConfirmedAck'
  | 'socialLinksIntro'
  | 'logoTimeIntro'
  | 'layoutChooseIntro'
  | 'bannerIntro'
  | 'bannerIntroShort'
  | 'logoIntroShort'
  | 'logoAlreadySavedIntro'
  | 'bannerAlreadySavedIntro'
  | 'creatingImageOptions'
  | 'uploadImageHint'
  | 'aiImageUnavailable'
  | 'productsAllSet'
  | 'productsAllSetWithExtras'
  | 'answerReviewGate'
  | 'customDomainAsk'
  | 'calcomBookingAsk'
  | 'calcomBookingInvalid'
  | 'featureChoicesSaved'
  | 'domainAfterPartialSave'
  | 'domainAfterSave'
  | 'savedLastFeature'
  | 'skippedLastFeature'
  | 'featureConsentSavedPrefix'
  | 'customDomainTypePrompt'
  | 'customDomainUnsupportedTld'
  | 'customDomainInvalidHost'
  | 'dnsAfterLaunch'
  | 'dnsAfterLaunchWithExtras'
  | 'paymentsNotedWithExtras'
  | 'paymentsNoted'
  | 'reviewDomainAsk'
  | 'reviewGatewayAsk'
  | 'reviewPanelLaunch'
  | 'defaultChangePrompt'
  | 'languageOtherPrompt'
  | 'languageTapFirst'
  | 'aiThanksPickOption'
  | 'answerReviewNextStep'
  | 'paymentsProviderPrompt'
  | 'productLimitBase'
  | 'productLimitNoUpgrade'
  | 'productLimitUpgrade'
  | 'paidExtrasHeader'
  | 'paidExtrasLinePriced'
  | 'paidExtrasLineNoted'
  | 'paidExtrasFooterMonthly'
  | 'paidExtrasFooterFree';

type Row = Record<AssistantMessageKey, string>;

const en: Row = {
  passwordSavedCompanyName: 'Password saved. What is your company or shop name?',
  companyNamePrompt: 'What should we call your business on the site?',
  loveItBusinessType: 'Got it — {name}. What kind of business is it?',
  whatTypeSite: 'What kind of site are we building?',
  businessContextIntro: 'Quick ones — they help us write copy that sounds like you.',
  newsroomReady: 'Newsroom setup is ready — open the review panel and launch when you are happy.',
  newsroomReadyWithExtras: '{extras}\n\nNewsroom setup is ready — open the review panel and launch when you are happy.',
  newsCoverageAreas: 'What areas or communities does {name} cover?',
  newsCoverageAreasWithPlan: '{planMention}\n\nWhat areas or communities does {name} cover?',
  newsTownsPrompt: 'Which towns, suburbs, or regions should readers associate with your paper?',
  newsSectionsPrompt: 'Which sections or categories do you want on the homepage? List them comma-separated.',
  newsSectionsListPrompt: 'List your news sections or categories (comma-separated).',
  newsEditorsPrompt: 'Who are your editors or regular authors? List names comma-separated.',
  newsEditorsMinPrompt: 'Type editor or author names (comma-separated), or tap Skip.',
  pickBrandColoursPicker: 'Pick brand colours using the palette picker below.',
  pickBrandColourStorefront: 'Pick a brand colour for your storefront.',
  pickBrandColour: 'Pick a brand colour.',
  brandColorsConfirmedAck:
    'Colours saved. Tap Continue when you are ready, or Change / Undo below.',
  brandColorsChangeHint: 'Adjust your colours with the picker below.',
  layoutConfirmedAck:
    'Layout saved. Tap Continue when you are ready, or Change / Undo below.',
  socialLinksIntro: 'Any social links to show on your site?',
  logoTimeIntro:
    'Logo time — upload your own, generate AI options, or skip. Your first logo and first homepage banner are included free; extra regenerations use a monthly AI edit. After that we can add a homepage banner the same way.',
  layoutChooseIntro: 'Choose a homepage layout using the picker below — or type a layout name.',
  bannerIntro:
    'Homepage banner (optional): upload, generate with AI, or skip. Your first homepage banner is included free; regenerations use a monthly AI edit.',
  bannerIntroShort: 'Homepage banner (optional): upload, generate with AI, or skip.',
  logoIntroShort:
    'Logo — upload, generate with AI, or skip. Your first logo is included free; regenerations use a monthly AI edit.',
  logoAlreadySavedIntro:
    'You already have a logo saved. Tap Use this logo to continue, upload a different file, or generate new options with AI.',
  bannerAlreadySavedIntro:
    'You already have a banner saved. Tap Use this banner to continue, upload a different file, or generate new options with AI.',
  creatingImageOptions:
    'Generating your {kind} — the AI agent may take a few minutes, please wait…',
  uploadImageHint: 'Use the upload button below the chat to choose an image file from your device.',
  aiImageUnavailable:
    'AI image generation is not available right now — upload an image or skip this step.',
  productsAllSet: "You're all set! Open the review panel, tweak anything, then launch.",
  productsAllSetWithExtras: "{extras}\n\nYou're all set! Open the review panel, tweak anything, then launch.",
  answerReviewGate:
    'Open **Check my answers** on screen to review suggested fixes, then continue to the final review panel.',
  customDomainAsk: 'You chose a custom domain — what domain name should we use?',
  calcomBookingAsk:
    'You chose Cal.com bookings — paste your public Cal.com booking link (https://cal.com/yourname/...) so we can embed it on your contact page.',
  calcomBookingInvalid:
    'That does not look like a valid booking link. Paste a full https:// URL from Cal.com.',
  featureChoicesSaved: 'Thanks — your feature choices are saved.',
  domainAfterPartialSave: 'Got it — saved your choices so far. What domain name should we use?',
  domainAfterSave: 'Saved. What domain name should we use for your custom domain?',
  savedLastFeature: 'Saved — that was the last feature question.',
  skippedLastFeature: 'No problem — skipped the last feature question.',
  featureConsentSavedPrefix: 'Saved.',
  customDomainTypePrompt:
    'Type the domain you want (example www.yourbrand.co.za — no https://). Yearly registration on top of your plan: {priceList}.',
  customDomainUnsupportedTld:
    'That domain ending is not supported yet. We can register: {priceList}. Try again with one of these endings.',
  customDomainInvalidHost:
    'Enter a full domain name like www.yourshop.co.za (letters, numbers, dots only — no paths). Supported endings: {priceList}.',
  dnsAfterLaunch:
    '**{domain}** (.{tld}) — **{priceYear}/year** registration. We will request DNS setup after launch.',
  dnsAfterLaunchWithExtras:
    '{extras}\n\n**{domain}** (.{tld}) — **{priceYear}/year** registration. We will request DNS setup after launch.',
  paymentsNotedWithExtras:
    "{extras}\n\nNoted — we'll open a setup task for our team after launch (no merchant keys needed here).",
  paymentsNoted:
    "Noted — we'll help connect payments after launch. Reminder: create and verify your own Yoco merchant account and add gateway keys when asked — until then checkout stays on WhatsApp/email.",
  reviewDomainAsk: 'What domain name do you want? (full hostname, including www if you use it)',
  reviewGatewayAsk: 'Which gateway would you like our team to set up first?',
  reviewPanelLaunch: 'Use the review panel to edit details, then click **Launch my site**.',
  defaultChangePrompt: 'Tell me what you would like to change.',
  languageOtherPrompt: 'Which language would you like? Type its name (e.g. Portuguese, French).',
  languageTapFirst:
    'Please tap a language button first — we need your chat language before other questions.',
  aiThanksPickOption: 'Thanks — pick one of the options below or type your own answer.',
  answerReviewNextStep:
    "Next we'll **check your answers** for typos and mistakes before the final review.",
  paymentsProviderPrompt:
    '**Yoco** powers in-person and online **Yoco card checkout** with a simple SA dashboard. ' +
    'Pick **Yoco** now (or **Decide later**) so our team knows what to prioritise after launch. ' +
    '**Before online payments work:** create and verify your **own** Yoco merchant account and add its keys later (never in this chat). Until keys are set, customers checkout via WhatsApp or email.',
  productLimitBase:
    'Your {planLabel} plan includes up to {limit} products ({current} in your catalog).',
  productLimitNoUpgrade: '{base} Remove a product or contact support if you need more capacity.',
  productLimitUpgrade:
    '{base} To add more, upgrade to {upgradeLabel} (up to {upgradeLimit} products) when you are ready — no rush.',
  paidExtrasHeader: '**Optional paid extras you showed interest in:**',
  paidExtrasLinePriced:
    '• {label}: {planLabel} — R{price}/month (optional — continuing on Free is fine)',
  paidExtrasLineNoted: '• {label}: noted for after launch (no price in site-builder config)',
  paidExtrasFooterMonthly:
    '\nIf you chose every paid plan above, that would be about R{monthly}/month — you can upgrade one feature at a time or stay on Free.',
  paidExtrasFooterFree: '\nYou can enable these later; nothing is charged during onboarding.',
};

const af: Row = {
  passwordSavedCompanyName: 'Wagwoord gestoor. Wat is jou maatskappy- of winkelnaam?',
  companyNamePrompt: 'Wat is jou maatskappy- of winkelnaam?',
  loveItBusinessType: 'Pragtig — {name}. Watter tipe besigheid is dit?',
  whatTypeSite: 'Watter tipe werf is dit?',
  businessContextIntro: 'Goed — ’n paar vinnige vrae sodat ons beter teks kan skryf.',
  newsroomReady: 'Nuuskamer-opstelling is gereed — open die hersieningspaneel en lansering wanneer jy tevrede is.',
  newsroomReadyWithExtras:
    '{extras}\n\nNuuskamer-opstelling is gereed — open die hersieningspaneel en lansering wanneer jy tevrede is.',
  newsCoverageAreas: 'Watter gebiede of gemeenskappe dek {name}?',
  newsCoverageAreasWithPlan: '{planMention}\n\nWatter gebiede of gemeenskappe dek {name}?',
  newsTownsPrompt: 'Watter dorpe, voorstede of streke moet lesers met jou koerant assosieer?',
  newsSectionsPrompt:
    'Watter afdelings of kategorieë wil jy op die tuisblad hê? Lys hulle kommageskei.',
  newsSectionsListPrompt: 'Lys jou nuusafdelings of kategorieë (kommageskei).',
  newsEditorsPrompt: 'Wie is jou redakteurs of gereelde skrywers? Lys name kommageskei.',
  newsEditorsMinPrompt: 'Tik redakteur- of skrywernames (kommageskei), of tik Slaan oor.',
  pickBrandColoursPicker: 'Kies handelsmerk-kleure met die palet-kieser hieronder.',
  pickBrandColourStorefront: 'Kies ’n handelsmerk-kleur vir jou winkel.',
  pickBrandColour: 'Kies ’n handelsmerk-kleur.',
  brandColorsConfirmedAck:
    'Kleure gestoor. Tik Gaan voort wanneer jy gereed is, of Verander / Ontdoen hierbo.',
  brandColorsChangeHint: 'Pas jou kleure aan met die kieser hieronder.',
  layoutConfirmedAck:
    'Uitleg gestoor. Tik Gaan voort wanneer jy gereed is, of Verander / Ontdoen hierbo.',
  socialLinksIntro: 'Enige sosiale skakels om op jou werf te wys?',
  logoTimeIntro:
    'Logo-tyd — laai jou eie op, genereer KI-opsies, of slaan oor. Jou eerste logo en eerste tuisblad-banier is gratis ingesluit; ekstra hergenereerings gebruik ’n maandelikse KI-redigering. Daarna kan ons ’n tuisblad-banier byvoeg.',
  layoutChooseIntro: 'Kies ’n tuisblad-uitleg met die kieser hieronder — of tik ’n uitlegnaam.',
  bannerIntro:
    'Tuisblad-banier (opsioneel): laai op, genereer met KI, of slaan oor. Jou eerste tuisblad-banier is gratis ingesluit; hergenereerings gebruik ’n maandelikse KI-redigering.',
  bannerIntroShort: 'Tuisblad-banier (opsioneel): laai op, genereer met KI, of slaan oor.',
  logoIntroShort:
    'Logo — laai op, genereer met KI, of slaan oor. Jou eerste logo is gratis ingesluit; hergenereerings gebruik ’n maandelikse KI-redigering.',
  logoAlreadySavedIntro:
    'Jy het reeds \'n logo gestoor. Tik Gebruik hierdie logo om voort te gaan, laai \'n ander lêer op, of genereer nuwe opsies met KI.',
  bannerAlreadySavedIntro:
    'Jy het reeds \'n banier gestoor. Tik Gebruik hierdie banier om voort te gaan, laai \'n ander lêer op, of genereer nuwe opsies met KI.',
  creatingImageOptions:
    'Genereer jou {kind} — die KI-agent kan ’n paar minute neem, wag asseblief…',
  uploadImageHint: 'Gebruik die oplaai-knoppie onder die klets om ’n beeldlêer te kies.',
  aiImageUnavailable:
    'KI-beeldgenerering is nie nou beskikbaar nie — laai ’n beeld op of slaan hierdie stap oor.',
  productsAllSet: 'Jy is gereed! Open die hersieningspaneel, pas enigiets aan, en lansering.',
  productsAllSetWithExtras: '{extras}\n\nJy is gereed! Open die hersieningspaneel, pas enigiets aan, en lansering.',
  answerReviewGate:
    'Open **Gaan jou antwoorde na** op die skerm om voorgestelde regstellings te sien, dan gaan voort na die finale hersiening.',
  customDomainAsk: 'Jy het ’n pasgemaakte domein gekies — watter domeinnaam moet ons gebruik?',
  calcomBookingAsk:
    'Jy het Cal.com-besprekings gekies — plak jou openbare Cal.com-beskoppeling (https://cal.com/jou-naam/...).',
  calcomBookingInvalid: 'Dit lyk nie soos ’n geldige beskoppeling nie. Plak ’n volledige https://-URL van Cal.com.',
  featureChoicesSaved: 'Dankie — jou kenmerk-keuses is gestoor.',
  domainAfterPartialSave: 'Goed — keuses tot dusver gestoor. Watter domeinnaam moet ons gebruik?',
  domainAfterSave: 'Gestoor. Watter domeinnaam vir jou pasgemaakte domein?',
  savedLastFeature: 'Gestoor — dit was die laaste kenmerkvraag.',
  skippedLastFeature: 'Geen probleem — laaste kenmerkvraag oorgeslaan.',
  featureConsentSavedPrefix: 'Gestoor.',
  customDomainTypePrompt:
    'Tik die domein wat jy wil hê (bv. www.jouhandel.co.za — geen https:// nie). Jaarlikse registrasie bo-op jou plan: {priceList}.',
  customDomainUnsupportedTld:
    'Daardie domein-einde word nog nie ondersteun nie. Ons kan registreer: {priceList}. Probeer weer met een van hierdie.',
  customDomainInvalidHost:
    'Tik ’n volledige domein soos www.jouhandel.co.za (geen paaie nie). Ondersteunde eindings: {priceList}.',
  dnsAfterLaunch:
    '**{domain}** (.{tld}) — **{priceYear}/jaar** registrasie. Ons vra DNS-opstelling na lansering aan.',
  dnsAfterLaunchWithExtras:
    '{extras}\n\n**{domain}** (.{tld}) — **{priceYear}/jaar** registrasie. Ons vra DNS-opstelling na lansering aan.',
  paymentsNotedWithExtras:
    '{extras}\n\nGenoteer — ons open ’n opstellings taak vir ons span na lansering (geen handelaarsleutels hier nie).',
  paymentsNoted:
    'Genoteer — ons help betalings na lansering koppel. Onthou: skep en verifieer jou eie Yoco-handelaarsrekening en voeg sleutels by wanneer gevra — tot dan bly checkout op WhatsApp/e-pos.',
  reviewDomainAsk: 'Watter domeinnaam wil jy hê? (volle adres, insluitend www indien jy dit gebruik)',
  reviewGatewayAsk: 'Watter gateway moet ons span eerste opstel?',
  reviewPanelLaunch: 'Gebruik die hersieningspaneel om besonderhede te wysig, dan klik **Lansering my werf**.',
  defaultChangePrompt: 'Sê vir my wat jy wil verander.',
  languageOtherPrompt: 'Watter taal wil jy hê? Tik die naam (bv. Portugees, Frans).',
  languageTapFirst:
    'Tik asseblief eers op ’n taalknoppie — ons het jou kletstaal nodig voor ander vrae.',
  aiThanksPickOption: 'Dankie — kies een van die opsies hieronder of tik jou eie antwoord.',
  answerReviewNextStep:
    'Volgende **gaan ons jou antwoorde na** vir tikfoute en foute voor die finale hersiening.',
  paymentsProviderPrompt:
    '**Yoco** dryf persoonlike en aanlyn **Yoco-kaartcheckout** met ’n eenvoudige SA-dashboard. ' +
    'Kies **Yoco** nou (of **Besluit later**) sodat ons span weet wat om na lansering te prioritiseer. ' +
    '**Voor aanlyn betalings werk:** skep en verifieer jou **eie** Yoco-handelaarsrekening en voeg sleutels later by (nooit in hierdie klets). Tot sleutels daar is, checkout WhatsApp/e-pos.',
  productLimitBase: 'Jou {planLabel}-plan sluit tot {limit} produkte in ({current} in jou katalogus).',
  productLimitNoUpgrade: '{base} Verwyder ’n produk of kontak ondersteuning as jy meer nodig het.',
  productLimitUpgrade:
    '{base} Om meer by te voeg, gradeer op na {upgradeLabel} (tot {upgradeLimit} produkte) wanneer jy gereed is — geen haas nie.',
  paidExtrasHeader: '**Opsionele betaalde ekstras waarin jy belanggestel het:**',
  paidExtrasLinePriced:
    '• {label}: {planLabel} — R{price}/maand (opsioneel — voortgaan op Gratis is oukei)',
  paidExtrasLineNoted: '• {label}: genoteer vir na lansering',
  paidExtrasFooterMonthly:
    '\nAs jy elke betaalde plan hierbo gekies het, sou dit ongeveer R{monthly}/maand wees — jy kan een kenmerk op ’n slag opgradeer of op Gratis bly.',
  paidExtrasFooterFree: '\nJy kan dit later aanskakel; niks word tydens onboarding gehef nie.',
};

const zu: Row = {
  passwordSavedCompanyName: 'Iphasiwedi ilondoloziwe. Liyini igama lenkampani noma lesitolo sakho?',
  companyNamePrompt: 'Liyini igama lenkampani noma lesitolo sakho?',
  loveItBusinessType: 'Kuhle — {name}. Luhlobo luni lobhizinisi leli?',
  whatTypeSite: 'Luhlobo luni lwesayithi leli?',
  businessContextIntro: 'Kuhle — imibuzo embalwa esheshayo ukuze sibhale umbhalo ongcono.',
  newsroomReady: 'Ukusethwa kwendawo yezindaba kukulungele — vula iphaneli yokubuyekeza bese uyaphuma lapho ulungile.',
  newsroomReadyWithExtras:
    '{extras}\n\nUkusethwa kwendawo yezindaba kukulungele — vula iphaneli yokubuyekeza bese uyaphuma.',
  newsCoverageAreas: 'Yiziphi izindawo noma imiphakathi {name} ekukhona?',
  newsCoverageAreasWithPlan: '{planMention}\n\nYiziphi izindawo noma imiphakathi {name} ekukhona?',
  newsTownsPrompt: 'Yiziphi amadolobha, amasubhadi noma izifunda abafundi abazihlobanise nephephandaba lakho?',
  newsSectionsPrompt:
    'Yiziphi izigaba noma izigaba ongazifuna ekhasini eliyinhloko? Bhala zona kuhlukaniswe ngokoma.',
  newsSectionsListPrompt: 'Bhala izigaba zakho zezindaba noma izigaba (kuhlukaniswe ngokoma).',
  newsEditorsPrompt: 'Ubani abahleli bakho noma ababhali abajwayelekile? Bhala amagama kuhlukaniswe ngokoma.',
  newsEditorsMinPrompt: 'Bhala amagama (kuhlukaniswe ngokoma), noma chofoza Skipa.',
  pickBrandColoursPicker: 'Khetha imibala yebhrendi usebenzisa isikhethi sepaleti ngezansi.',
  pickBrandColourStorefront: 'Khetha umbala webhrendi wesitolo sakho.',
  pickBrandColour: 'Khetha umbala webhrendi.',
  brandColorsConfirmedAck:
    'Imibala ilondoloziwe. Thepha Qhubeka uma usulungele, noma Shintsha / Buyisela ngaphezulu.',
  brandColorsChangeHint: 'Lungisa imibala yakho usebenzisa isikhethi esingezansi.',
  layoutConfirmedAck:
    'Ukuhlelwa kulondoloziwe. Thepha Qhubeka uma usulungele, noma Shintsha / Buyisela ngaphezulu.',
  socialLinksIntro: 'Zikhona izixhumanisi zokuxhumana ongazibonisa kusayithi lakho?',
  logoTimeIntro:
    'Isikhathi selogo — layisha eyakho, khiqiza nge-AI, noma weqa. Ilogo yakho yokuqala kanye nebhanera yekhasi eliyinhloko yokuqala zifakwe mahhala; ukukhiqiza kabusha okwengeziwe kusebenzisa ukuhlela kwanyanga zonke. Ngemva kwalokho singengeza ibhanera yekhasi eliyinhloko.',
  layoutChooseIntro: 'Khetha ukuhlelwa kwekhasi eliyinhloko usebenzisa isikhethi ngezansi — noma thayipha igama lokuqondisa.',
  bannerIntro:
    'Ibhanera yekhasi eliyinhloko (ngokuzithola): layisha, khiqiza nge-AI, noma weqa. Ibhanera yakho yokuqala ifakiwe mahhala; ukukhiqiza kabusha kusebenzisa ukuhlela kwanyanga zonke.',
  bannerIntroShort: 'Ibhanera yekhasi eliyinhloko (ngokuzithola): layisha, khiqiza nge-AI, noma weqa.',
  logoIntroShort:
    'Ilogo — layisha, khiqiza nge-AI, noma weqa. Ilogo yakho yokuqala ifakiwe mahhala; ukukhiqiza kabusha kusebenzisa ukuhlela kwanyanga zonke.',
  logoAlreadySavedIntro:
    'Usuvele ulondoloze ilogo. Thepha Sebenzisa le logo ukuze uqhubeke, layisha esinye ifayela, noma khiqiza izinketho ezintsha nge-AI.',
  bannerAlreadySavedIntro:
    'Usuvele ulondoloze ibhanera. Thepha Sebenzisa le bhanera ukuze uqhubeke, layisha esinye ifayela, noma khiqiza izinketho ezintsha nge-AI.',
  creatingImageOptions:
    'Sikukhulula i-{kind} yakho — i-AI ingathatha imizuzu embalwa, sicela ulinde…',
  uploadImageHint: 'Sebenzisa inkinobho yokulayisha ngezansi kwengxoxo ukukhetha ifayela lesithombe.',
  aiImageUnavailable:
    'Ukwakhiwa kwezithombe nge-AI akutholakali manje — layisha isithombe noma weqa lesi sinyathelo.',
  productsAllSet: 'Usulungile! Vula iphaneli yokubuyekeza, lungisa noma yini, bese uyaphuma.',
  productsAllSetWithExtras: '{extras}\n\nUsulungile! Vula iphaneli yokubuyekeza, lungisa noma yini, bese uyaphuma.',
  answerReviewGate:
    'Vula **Hlola izimpendulo zami** esikrinini ukubona ukulungiswa okuphakanyisiwe, bese uqhubeka nokubuyekeza kokugcina.',
  customDomainAsk: 'Ukhethe isizinda sakho — sisiphi isizinda esifanele ukusisebenzisa?',
  calcomBookingAsk:
    'Ukhethe ukubhuka nge-Cal.com — unamathisele isixhumanisi sakho esidombeni (https://cal.com/igama-lakho/...).',
  calcomBookingInvalid:
    'Akubonakali njengesixhumanisi esivumelekile. Namathisa i-URL ephelele ethi https:// evela ku-Cal.com.',
  featureChoicesSaved: 'Siyabonga — izinketho zakho zezici zigcinwe.',
  domainAfterPartialSave: 'Kuyaqondakala — izinketho ezaze zigcinwe. Sisiphi isizinda?',
  domainAfterSave: 'Kugcinwe. Sisiphi isizinda sakho esikhethekile?',
  savedLastFeature: 'Kugcinwe — leyo yayiyimibuzo yokugcina mayelana nezici.',
  skippedLastFeature: 'Akuningi — weqe umbuzo wokugcina wezici.',
  featureConsentSavedPrefix: 'Kugcinwe.',
  customDomainTypePrompt:
    'Thayipha isizinda osifunayo (isb. www.ibhizinisi.co.za — hhayi https://). Ukubhaliswa kwanyaka ngaphezu kohlelo: {priceList}.',
  customDomainUnsupportedTld:
    'Lokho kuphelelwa kwesizinda asikasekelwe. Sisekela: {priceList}. Zama futhi ngokuphelelwa okweminwe.',
  customDomainInvalidHost:
    'Faka isizinda esiphelele njengoba www.ishishini.co.za (kungezinye izindlela). Okwesekelwayo: {priceList}.',
  dnsAfterLaunch:
    '**{domain}** (.{tld}) — **{priceYear}/unyaka** ukubhaliswa. Sizocela i-DNS ngemuva kokuphuma.',
  dnsAfterLaunchWithExtras:
    '{extras}\n\n**{domain}** (.{tld}) — **{priceYear}/unyaka** ukubhaliswa. Sizocela i-DNS ngemuva kokuphuma.',
  paymentsNotedWithExtras:
    '{extras}\n\nKuqoshwe — sizovula umsebenzi wokusetha wethimba lethu ngemuva kokuphuma (awudingi izikhiye zomthengisi lapha).',
  paymentsNoted:
    'Kuqoshwe — sizokusiza ukuxhuma izinkokhelo ngemuva kokuphuma. Khumbula: qamba i-akhawunti ye-Yoco yakho bese wengeza izikhiye — kuze kube yilapho i-checkout ihlala ku-WhatsApp/i-imeyili.',
  reviewDomainAsk: 'Yisiphi isizinda osifunayo? (igama eliphelele lehost, kufaka phakathi i-www uma uyisebenzisa)',
  reviewGatewayAsk: 'Yiliphi ivenkile ethi yethimba lethu elingasethwa kuqala?',
  reviewPanelLaunch: 'Sebenzisa iphaneli yokubuyekeza ukuhlela imininingwane, bese uchofoza **Phuma isayithi lami**.',
  defaultChangePrompt: 'Ngitshele ukuthi yini ofuna ukuyishintsha.',
  languageOtherPrompt: 'Ulimi luni olufunayo? Thayipha igama (isb. IsiPutukezi, IsiFulentshi).',
  languageTapFirst:
    'Sicela uchofoze inkinobho yolimi kuqala — sidinga ulimi lwengxoxo ngaphambi kweminye imibuzo.',
  aiThanksPickOption: 'Siyabonga — khetha enye yezinketho ngezansi noma thayipha impendulo yakho.',
  answerReviewNextStep:
    'Okulandelayo **sizohlola izimpendulo zakho** ngamaphutha nokuphazamiseka ngaphambi kokubuyekeza kokugcina.',
  paymentsProviderPrompt:
    'I-**Yoco** inikeza **Yoco card checkout** sendaweni naku-inthanethi ngedeshibhodi elula e-Ningizimu Afrika. ' +
    'Khetha **i-Yoco** manje (noma **Nquma kamuva**) ukuze ithimba lethu lazi okuzokhethwa ngemuva kokuphuma. ' +
    '**Ngaphambi kokuba izinkokhelo zisebenze:** qamba futhi uqinisekise i-akhawunti yakho ye-Yoco bese ungeza izikhiye kamuva (hhayi kule chat). Kuze kube yilapho, i-checkout ihlala ku-WhatsApp/i-imeyili.',
  productLimitBase: 'Uhlelo lwakho lwe-{planLabel} luhlanganisa imikhiqizo engafika ku-{limit} ({current} ekatalogi yakho).',
  productLimitNoUpgrade: '{base} Susa umkhiqizo noma uxhumane nosizo uma udinga okwengeziwe.',
  productLimitUpgrade:
    '{base} Ukuze ungeze, thuthukela ku-{upgradeLabel} (kufika ku-{upgradeLimit} imikhiqizo) uma ulungile — awudingi ushesho.',
  paidExtrasHeader: '**Izengezo ezikhokhelwayo ongazithandile:**',
  paidExtrasLinePriced:
    '• {label}: {planLabel} — R{price}/inyanga (ngokuzithola — ukuqhubeka nge-Free kuyaphila)',
  paidExtrasLineNoted: '• {label}: kuqoshwe ngemuva kokuphuma',
  paidExtrasFooterMonthly:
    '\nUma ukhetha zonke izinhlelo ezikhokhelwayo ngenhla, kungaba cishe R{monthly}/inyanga — ungathuthukisa isici ngasinye noma uhlale ku-Free.',
  paidExtrasFooterFree: '\nUngakuvula kamuva; akukho okukhokhiswayo ngesikhathi sokusetha.',
};

const xh: Row = {
  passwordSavedCompanyName: 'Iphasiwedi igciniwe. Lithini igama lenkampani okanye evenkile yakho?',
  companyNamePrompt: 'Lithini igama lenkampani okanye evenkile yakho?',
  loveItBusinessType: 'Kuhle — {name}. Luhlobo luni loshishino olu?',
  whatTypeSite: 'Luhlobo luni lwesayithi olu?',
  businessContextIntro: 'Kakuhle — imibuzo embalwa esheshayo ukuze sibhale umbhalo ongcono.',
  newsroomReady:
    'Ukusetywa kwendawo yezindaba kukulungele — vula ipaneli yophononongo uze upapashe xa ulungile.',
  newsroomReadyWithExtras:
    '{extras}\n\nUkusetywa kwendawo yezindaba kukulungele — vula ipaneli yophononongo uze upapashe.',
  newsCoverageAreas: 'Zeziphi iindawo okanye imimandla {name} iziphatha?',
  newsCoverageAreasWithPlan: '{planMention}\n\nZeziphi iindawo okanye imimandla {name} iziphatha?',
  newsTownsPrompt: 'Zeziphi iidolophu, iisubhadi okanye iirejini abafundi abazihlanganise nephephandaba lakho?',
  newsSectionsPrompt:
    'Zeziphi iindawo okanye iindidi ongazifuna kwiphepha eliphambili? Zibhale uhlulwe ngekoma.',
  newsSectionsListPrompt: 'Dwelisa iindawo zakho zezindaba okanye iindidi (kuhlulwe ngekoma).',
  newsEditorsPrompt: 'Ngubani abahleli bakho okanye ababhali abajikeleleyo? Bhala amagama uhlulwe ngekoma.',
  newsEditorsMinPrompt: 'Bhala amagama (kuhlulwe ngekoma), okanye cofa Skip.',
  pickBrandColoursPicker: 'Khetha imibala yophawu usebenzisa ikhethi yepaleti engezantsi.',
  pickBrandColourStorefront: 'Khetha umbala wophawu lwesitolo sakho.',
  pickBrandColour: 'Khetha umbala wophawu.',
  brandColorsConfirmedAck:
    'Imibala igcinwe. Cofa Qhubeka xa ukulungele, okanye Tshintsha / Buyisela ngasentla.',
  brandColorsChangeHint: 'Lungisa imibala yakho usebenzisa ikhethi engezantsi.',
  layoutConfirmedAck:
    'Uyilo lugcinwe. Cofa Qhubeka xa ukulungele, okanye Tshintsha / Buyisela ngasentla.',
  socialLinksIntro: 'Zikhona iikhonkco zentlalo ozifuna ukuzibonisa kwisayithi yakho?',
  logoTimeIntro:
    'Ixesha lelogo — layisha eyakho, yenza nge-AI, okanye yeqa. Ilogo yakho yokuqala nebhanara yephepha eliphambili yokuqala zifakwe simahla; ukuphinda ukwenze kusebenzisa uhlengahlengiso lwenyanga. Emva koko singongeza ibhanara yephepha eliphambili.',
  layoutChooseIntro: 'Khetha ukuqwalasela kwephepha eliphambili usebenzisa ikhethi engezantsi — okanye chwetheza igama lokuqwalasela.',
  bannerIntro:
    'Ibhanara yephepha eliphambili (ukhetho): layisha, yenza nge-AI, okanye yeqa. Ibhanara yakho yokuqala ifakwe simahla; ukuphinda ukwenze kusebenzisa uhlengahlengiso lwenyanga.',
  bannerIntroShort: 'Ibhanara yephepha eliphambili (ukhetho): layisha, yenza nge-AI, okanye yeqa.',
  logoIntroShort:
    'Ilogo — layisha, yenza nge-AI, okanye yeqa. Ilogo yakho yokuqala ifakwe simahla; ukuphinda ukwenze kusebenzisa uhlengahlengiso lwenyanga.',
  logoAlreadySavedIntro:
    'Sele ugcine ilogo. Cofa Sebenzisa le logo ukuze uqhubeke, layisha enye ifayile, okanye wenze izinketho ezintsha nge-AI.',
  bannerAlreadySavedIntro:
    'Sele ugcine ibhanara. Cofa Sebenzisa le bhanara ukuze uqhubeke, layisha enye ifayile, okanye wenze izinketho ezintsha nge-AI.',
  creatingImageOptions:
    'Siyenza i-{kind} yakho — i-AI inokuthatha imizuzu embalwa, nceda ulinde…',
  uploadImageHint: 'Sebenzisa inkinobho yokulayisha engezantsi kwencoko ukukhetha ifayile yomfanekiso.',
  aiImageUnavailable:
    'Ukwenziwa kwemifanekiso nge-AI akufumaneki ngoku — layisha umfanekiso okanye yeqa eli nyathelo.',
  productsAllSet: 'Ulungile! Vula ipaneli yophononongo, wenze nantoni na, uze upapashe.',
  productsAllSetWithExtras: '{extras}\n\nUlungile! Vula ipaneli yophononongo, wenze nantoni na, uze upapashe.',
  answerReviewGate:
    'Vula **Jonga iimpendulo zam** kwiskrini ukuze ubone ukulungiswa okucetyiswayo, uze uqhubele kwiphononongo lokugqibela.',
  customDomainAsk: 'Ukhethe isizinda esikhethekileyo — sisiphi isizinda esimele sisisebenzise?',
  calcomBookingAsk:
    'Ukhethe ukubhukisha nge-Cal.com — ncamathisela ilinki yakho yokubhukisha (https://cal.com/igama-lakho/...).',
  calcomBookingInvalid:
    'Ayibonakali njengelinki efanelekileyo. Ncamathisela i-URL epheleleyo ethi https:// evela ku-Cal.com.',
  featureChoicesSaved: 'Enkosi — ukhetho lwakho lwempawu lugciniwe.',
  domainAfterPartialSave: 'Kuqondile — ukhetho olugciniwe kuza koko. Sisiphi isizinda?',
  domainAfterSave: 'Lugciniwe. Sisiphi isizinda sakho esikhethekileyo?',
  savedLastFeature: 'Lugciniwe — le yayingeyona mbuzo yempawu.',
  skippedLastFeature: 'Akunaxhala — yeqiwe imibuzo yokugqibela yempawu.',
  featureConsentSavedPrefix: 'Lugciniwe.',
  customDomainTypePrompt:
    'Chwetheza isizinda osifunayo (umz. www.ishishini.co.za — hayi https://). Ubhaliso lonyaka ngaphezu yeplani: {priceList}.',
  customDomainUnsupportedTld:
    'Loo mphelo lwesizinda asikasekelwa okwangoku. Sisekela: {priceList}. Zama kwakhona ngemphelo enye yezi.',
  customDomainInvalidHost:
    'Ngenisa isizinda esipheleleyo esifana no-www.ishishini.co.za (akukho ndlela yendlela). Okusekelwayo: {priceList}.',
  dnsAfterLaunch:
    '**{domain}** (.{tld}) — **{priceYear}/unyaka** ubhaliso. Siza kucela ukusetywa kwe-DNS emva kokupapasha.',
  dnsAfterLaunchWithExtras:
    '{extras}\n\n**{domain}** (.{tld}) — **{priceYear}/unyaka** ubhaliso. Siza kucela ukusetywa kwe-DNS emva kokupapasha.',
  paymentsNotedWithExtras:
    '{extras}\n\nKuqoshiwe — siza kuvula umsebenzi wokuseta weqela lethu emva kokupapasha (awudingi izitshixo zomthengisi apha).',
  paymentsNoted:
    'Kuqoshiwe — siza kukunceda ukudibanisa iintlawulo emva kokupapasha. Khumbula: yenza i-akhawunti ye-Yoco yakho uze wongeze izitshixo — de kube kuhle i-checkout ihlala ku-WhatsApp/i-imeyili.',
  reviewDomainAsk: 'Yiyiphi idilesi yesizinda oyifunayo? (igama elipheleleyo, kuquka i-www ukuba uyisebenzisa)',
  reviewGatewayAsk: 'Luphi unyango olufuna iqela lethu alungiselele kuqala?',
  reviewPanelLaunch: 'Sebenzisa ipaneli yophononongo ukuhlela iinkcukacha, uze ucofe **Papasha isayithi yam**.',
  defaultChangePrompt: 'Ndixelele into ofuna ukuyitshintsha.',
  languageOtherPrompt: 'Luphi ulwimi olufunayo? Chwetheza igama (umz. IsiPhuthukezi, IsiFrentshi).',
  languageTapFirst:
    'Nceda ucofe iqhosha lolwimi kuqala — sifuna ulwimi lwencoko ngaphambi kweminye imibuzo.',
  aiThanksPickOption: 'Enkosi — khetha enye yeenketho ngezantsi okanye chwetheza impendulo yakho.',
  answerReviewNextStep:
    'Okulandelayo **siza kujonga iimpendulo zakho** iimpazamo ngaphambi kokuphononongo lokugqibela.',
  paymentsProviderPrompt:
    'I-**Yoco** ibonelela nge **Yoco card checkout** endaweni naku-intanethi ngedeshibhodi elula eMzantsi Afrika. ' +
    'Khetha **i-Yoco** ngoku (okanye **Gqiba kamva**) ukuze ithimba lethu lazi okuzokhethwa emva kokupapasha. ' +
    '**Ngaphambi kokuba iintlawulo zisebenze:** yenza kwaye uqinisekise i-akhawunti yakho ye-Yoco uze ungeze izitshixo kamva (hayi kule ncoko). De kube kuhle, i-checkout ihlala ku-WhatsApp/i-imeyili.',
  productLimitBase: 'Iplani yakho ye-{planLabel} ibandakanya imveliso ezimele {limit} ({current} kwikhathalogu yakho).',
  productLimitNoUpgrade: '{base} Susa imveliso okanye uqhagamshelane nenkxaso xa ufuna okungaphezulu.',
  productLimitUpgrade:
    '{base} Ukuze wongeze, nyukela kwi-{upgradeLabel} (ukufikelela ku-{upgradeLimit} imveliso) xa ulungile — akukho ngxamiseko.',
  paidExtrasHeader: '**Izongezelelo ezihlawulelwayo ozithandileyo:**',
  paidExtrasLinePriced:
    '• {label}: {planLabel} — R{price}/inyanga (ukhetho — ukuqhubeka nge-Free kulungile)',
  paidExtrasLineNoted: '• {label}: kuqoshiwe emva kokupapasha',
  paidExtrasFooterMonthly:
    '\nUkuba ukhethe zonke iiplani ezihlawulelwayo ngenhla, kungaba malunga ne-R{monthly}/inyanga — unganyuka ngeempawu nganye okanye uhlale nge-Free.',
  paidExtrasFooterFree: '\nUngazivula kamva; akukho mali ehlawulwayo ngexesha lokuseta.',
};

const TABLES: Record<ScriptedChatLang, Row> = { en, af, zu, xh };

export const ONBOARDING_ASSISTANT_MESSAGE_KEYS: AssistantMessageKey[] = Object.keys(
  en
) as AssistantMessageKey[];

const LAYOUT_LABEL: Record<ScriptedChatLang, Record<StoreLayoutId, string>> = {
  en: {
    modern: 'Modern',
    bold: 'Bold hero',
    minimal: 'Minimal',
    classic: 'Classic shop',
    grid: 'Grid showcase',
    story: 'Story',
  },
  af: {
    modern: 'Moderne',
    bold: 'Gewaagde helde',
    minimal: 'Minimaal',
    classic: 'Klassieke winkel',
    grid: 'Roosterval',
    story: 'Storie',
  },
  zu: {
    modern: 'Yesimanje',
    bold: 'I-hero egqamile',
    minimal: 'Okuncane',
    classic: 'Isitolo esijwayelekile',
    grid: 'Igrid yokubuka',
    story: 'Indaba',
  },
  xh: {
    modern: 'Ezanamhlanje',
    bold: 'I-hero egqibeleleyo',
    minimal: 'Encinci',
    classic: 'Isitolo esiqhelekileyo',
    grid: 'Igrid yokubonisa',
    story: 'Indaba',
  },
};

const LAYOUT_BLURB: Record<ScriptedChatLang, Record<StoreLayoutId, string>> = {
  en: {
    modern: 'Roomy cards, rounded corners, friendly and bright.',
    bold: 'Large type, strong shadows, high impact.',
    minimal: 'Whitespace-first, editorial and calm.',
    classic: 'Dense product grid, traditional retail feel.',
    grid: 'Masonry-style tiles that highlight visuals.',
    story: 'Scrollable story sections with narrative flow.',
  },
  af: {
    modern: 'Ruim kaarte, ronde hoeke, vriendelik en helder.',
    bold: 'Groot teks, sterk skaduwees, hoë impak.',
    minimal: 'Witspasie-eers, redaksioneel en kalm.',
    classic: 'Digte produkrooster, tradisionele kleinhandel.',
    grid: 'Masonry-teëls wat visuele beklemtoon.',
    story: 'Blaai-bare storie-afdelings met vloei.',
  },
  zu: {
    modern: 'Amakhadi amakhulu, amakhona angqondene, okufudumele okucacile.',
    bold: 'Uhlobo olukhulu, izithunzi ezinamandla, umthelela omkhulu.',
    minimal: 'Isikhala kuqala, okuhlelekayo nokuthula.',
    classic: 'Igridi eminyene yemikhiqizo, isitolo esijwayelekile.',
    grid: 'Amathayile afana ne-masonry abeka umfanekiso phambili.',
    story: 'Izigaba zendaba eziskrolayo.',
  },
  xh: {
    modern: 'Amakhadi amanzi, iinkona eziroundiweyo, afudumezayo.',
    bold: 'Uhlobo olukhulu, imithunzi enamandla, umphumo omkhulu.',
    minimal: 'Isikhala kuqala, okuhlelekayo nokuthuleyo.',
    classic: 'Igridi eminyene yemveliso, isitolo esiqhelekileyo.',
    grid: 'Amatayile afana ne-masonry abonisa imifanekiso.',
    story: 'Icandelo lendaba eliskrolayo.',
  },
};

export function assistantMessage(
  lang: string | undefined,
  key: AssistantMessageKey,
  vars?: Record<string, string>
): string {
  const code: ScriptedChatLang = isScriptedChatLang(lang) ? lang : 'en';
  let text = TABLES[code][key] ?? TABLES.en[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll(`{${k}}`, v);
    }
  }
  return text;
}

export function storeLayoutLabel(lang: string | undefined, layoutId: StoreLayoutId): string {
  const code: ScriptedChatLang = isScriptedChatLang(lang) ? lang : 'en';
  return LAYOUT_LABEL[code][layoutId] ?? LAYOUT_LABEL.en[layoutId];
}

export function storeLayoutBlurb(lang: string | undefined, layoutId: StoreLayoutId): string {
  const code: ScriptedChatLang = isScriptedChatLang(lang) ? lang : 'en';
  return LAYOUT_BLURB[code][layoutId] ?? LAYOUT_BLURB.en[layoutId];
}

export function layoutPickerBody(lang: string | undefined): string {
  const code: ScriptedChatLang = isScriptedChatLang(lang) ? lang : 'en';
  const intro = assistantMessage(code, 'layoutChooseIntro');
  const lines = HOMEPAGE_LAYOUTS.map((l) => {
    const label = LAYOUT_LABEL[code][l.id];
    const blurb = LAYOUT_BLURB[code][l.id];
    return `${label} — ${blurb}`;
  });
  return `${intro}\n${lines.join('\n')}`;
}

export function imageKindLabel(lang: string | undefined, kind: 'logo' | 'banner'): string {
  const code: ScriptedChatLang = isScriptedChatLang(lang) ? lang : 'en';
  if (code === 'af') return kind === 'banner' ? 'banier' : 'logo';
  if (code === 'zu') return kind === 'banner' ? 'ibhaner' : 'ilogo';
  if (code === 'xh') return kind === 'banner' ? 'ibhanara' : 'ilogo';
  return kind;
}

export function businessContextIntroMessage(
  lang: string | undefined,
  contextQuestion: string
): string {
  return `${assistantMessage(lang, 'businessContextIntro')}\n\n${contextQuestion}`;
}

export function advanceToAnswerReviewBody(lang: string | undefined, lead: string): string {
  return `${lead}\n\n${assistantMessage(lang, 'answerReviewNextStep')}`;
}

export function paymentsProviderPromptLocalized(lang: string | undefined): string {
  return assistantMessage(lang, 'paymentsProviderPrompt');
}

export function productLimitUserMessageLocalized(
  lang: string | undefined,
  snapshot: ProductLimitSnapshot,
  upgrade?: { id: AiPlanId; limit: number }
): string {
  const code: ScriptedChatLang = isScriptedChatLang(lang) ? lang : 'en';
  const base = assistantMessage(code, 'productLimitBase', {
    planLabel: snapshot.planLabel,
    limit: String(snapshot.limit),
    current: String(snapshot.currentCount),
  });
  if (!upgrade) {
    return assistantMessage(code, 'productLimitNoUpgrade', { base });
  }
  const upgradeLabel = AI_PLANS[upgrade.id].label;
  return assistantMessage(code, 'productLimitUpgrade', {
    base,
    upgradeLabel,
    upgradeLimit: String(upgrade.limit),
  });
}