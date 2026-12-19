import type { SiteConfig } from '@/lib/site-config';
import { asScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';

export type SfKey =
  | 'defaultAnnouncementText'
  | 'homeHeroDefaultHeading'
  | 'homeHeroDefaultHeadingNoName'
  | 'homeHeroDefaultSubline'
  | 'shopHeroDefaultSubline'
  | 'contactHeroDefaultSubline'
  | 'learnMoreAbout'
  | 'heroCtaShopCollection'
  | 'heroCtaOurStory'
  | 'qtyLabel'
  | 'inStock'
  | 'outOfStock'
  | 'addToCart'
  | 'addedToCart'
  | 'orderOnWhatsApp'
  | 'emailEnquiry'
  | 'contactUsToOrder'
  | 'youMayAlsoLike'
  | 'productDetails'
  | 'noAdditionalDetails'
  | 'shippingDelivery'
  | 'flatRateShippingLine'
  | 'shippingRatesAtCheckout'
  | 'collectionAtCheckout'
  | 'fullShippingPolicy'
  | 'productEnquiryMessage'
  | 'cartNotEnabledYet'
  | 'cartDrawerTitle'
  | 'cartEmpty'
  | 'closeCartAria'
  | 'closeAria'
  | 'decreaseAria'
  | 'increaseAria'
  | 'removeAria'
  | 'subtotal'
  | 'checkoutButton'
  | 'openCartAria'
  | 'themeToDark'
  | 'themeToLight'
  | 'openCartWithCountAria'
  | 'addedProductToCart'
  | 'loadingCart'
  | 'checkoutTitle'
  | 'cartCheckoutDisabled'
  | 'goToContactPage'
  | 'continueShopping'
  | 'sectionContact'
  | 'alreadyHaveAccountLogin'
  | 'placeholderFirstName'
  | 'placeholderLastName'
  | 'placeholderEmail'
  | 'placeholderPhone'
  | 'orderNotesOptional'
  | 'createAccountForCheckout'
  | 'labelChoosePassword'
  | 'sectionDelivery'
  | 'flatRateShippingOption'
  | 'collectionFreeOption'
  | 'placeholderStreetAddress'
  | 'placeholderCity'
  | 'placeholderPostalCode'
  | 'courierGuyRatesHint'
  | 'sectionPayment'
  | 'paymentYoco'
  | 'paymentPayfast'
  | 'orderSummary'
  | 'labelShipping'
  | 'labelTotal'
  | 'placingOrder'
  | 'placeOrder'
  | 'checkoutFailed'
  | 'enquiryNoOnlinePayment'
  | 'sendOrderViaWhatsApp'
  | 'whatsAppUnavailableHint'
  | 'sendOrderViaEmail'
  | 'contactTheShop'
  | 'breadcrumbAria'
  | 'navHome'
  | 'navProducts'
  | 'navArticles'
  | 'backToStore'
  | 'loadingEllipsis'
  | 'signInOwnerTitle'
  | 'signInShopTitle'
  | 'signInOwnerSubtitle'
  | 'signInShopSubtitle'
  | 'newHere'
  | 'createAccountLink'
  | 'labelEmail'
  | 'labelPassword'
  | 'hidePassword'
  | 'showPassword'
  | 'forgotPassword'
  | 'checkingAccount'
  | 'redirecting'
  | 'signingIn'
  | 'signInButton'
  | 'loginFailed'
  | 'sessionVerifyFailed'
  | 'aboutSectionOurStory'
  | 'aboutSectionWhatWeStandFor'
  | 'aboutSectionVisitContact'
  | 'aboutHoursLabel'
  | 'socialInstagram'
  | 'socialFacebook'
  | 'socialWebsite'
  | 'socialLinkedIn'
  | 'communityTitle'
  | 'communitySubtitle'
  | 'communityCreateAccount'
  | 'policyContactEmail'
  | 'policyContactPhone'
  | 'policyContactFallback'
  | 'policyShippingMarkdown'
  | 'policyReturnsMarkdown'
  | 'policyFaqMarkdown'
  | 'policyPrivacyMarkdown'
  | 'policyTermsMarkdown'
  | 'navAbout'
  | 'navContact'
  | 'footerShop'
  | 'footerCustomerService'
  | 'footerContact'
  | 'footerSections'
  | 'footerNews'
  | 'footerAllProducts'
  | 'footerTheme'
  | 'footerPrivacy'
  | 'footerTerms'
  | 'footerShipping'
  | 'footerReturns'
  | 'footerFaq'
  | 'footerAbout'
  | 'footerAllStories'
  | 'footerSearch'
  | 'paymentFooterSingle'
  | 'paymentFooterDual'
  | 'cookieNoticeAria'
  | 'cookieEssentialBody'
  | 'cookieAnalyticsSuffix'
  | 'cookiePrivacyLinkText'
  | 'cookieDismiss'
  | 'contactPlaceholderName'
  | 'contactPlaceholderHelp'
  | 'contactSending'
  | 'contactSendMessage'
  | 'contactThanks'
  | 'contactError'
  | 'contactWhatsApp'
  | 'contactSendEmail'
  | 'contactBookTime'
  | 'contactCalTitle'
  | 'productBadgeSale'
  | 'productBadgeNew'
  | 'productQuickAddAria'
  | 'productViewAria'
  | 'shopSearchResultsFor'
  | 'announcementDismiss'
  | 'signupTitle'
  | 'signupIntro'
  | 'signupHaveAccount'
  | 'signupSubmitting'
  | 'signupFailed'
  | 'shopClearSearch'
  | 'shopFilterAll'
  | 'contactWhatsAppGreeting'
  | 'accountSignIn'
  | 'accountSignUp'
  | 'accountSignOut'
  | 'accountMyAccount'
  | 'accountMyOrders'
  | 'accountMenuLabel'
  | 'accountOwnerHubHint'
  | 'searchProductsPlaceholder'
  | 'searchProductsAria'
  | 'searchSubmit'
  | 'shopNoProductsMatch'
  | 'shopProductResultsSr'
  | 'shopAllProductsSr'
  | 'shelvesEmptyTitle'
  | 'shelvesEmptyHint'
  | 'shelvesBrowseProducts'
  | 'shelvesOurProducts'
  | 'shelvesViewAll'
  | 'metaTitleShop'
  | 'metaTitleAbout'
  | 'metaTitleContact'
  | 'metaTitleFaq'
  | 'metaTitleShipping'
  | 'metaTitleReturns'
  | 'metaTitlePrivacy'
  | 'metaTitleTerms'
  | 'metaTitleBlog';

type LangTable = Record<SfKey, string>;

const EN: LangTable = {
  defaultAnnouncementText:
    'Order for delivery or on WhatsApp — browse the shop and reach out anytime.',
  homeHeroDefaultHeading: 'Discover what makes {name} worth your time',
  homeHeroDefaultHeadingNoName: 'Welcome to our shop',
  homeHeroDefaultSubline:
    'Curated products, straightforward ordering, and friendly support when you need it.',
  shopHeroDefaultSubline:
    'Browse the full {name} catalog — add to cart or send an enquiry in a few taps.',
  contactHeroDefaultSubline: 'Questions about an order or a product? {name} is happy to help.',
  learnMoreAbout: 'Learn more about {name}.',
  heroCtaShopCollection: 'Shop the collection',
  heroCtaOurStory: 'Our story',
  qtyLabel: 'Qty',
  inStock: 'In stock',
  outOfStock: 'Out of stock',
  addToCart: 'Add to cart',
  addedToCart: 'Added to cart',
  orderOnWhatsApp: 'Order on WhatsApp',
  emailEnquiry: 'Email enquiry',
  contactUsToOrder: 'Contact us to order',
  youMayAlsoLike: 'You may also like',
  productDetails: 'Product details',
  noAdditionalDetails: 'No additional details yet.',
  shippingDelivery: 'Shipping & delivery',
  flatRateShippingLine: 'Flat-rate shipping: {amount}',
  shippingRatesAtCheckout: 'Shipping rates shown at checkout.',
  collectionAtCheckout: 'Collection available at checkout.',
  fullShippingPolicy: 'Full shipping policy',
  productEnquiryMessage: "Hi, I'd like to enquire about {name} ({price}).",
  cartNotEnabledYet: 'Online cart and checkout are not enabled on this site yet.',
  cartDrawerTitle: 'Cart',
  cartEmpty: 'Your cart is empty.',
  closeCartAria: 'Close cart',
  closeAria: 'Close',
  decreaseAria: 'Decrease',
  increaseAria: 'Increase',
  removeAria: 'Remove',
  subtotal: 'Subtotal',
  checkoutButton: 'Checkout',
  openCartAria: 'Open cart',
  themeToDark: 'Switch to dark mode',
  themeToLight: 'Switch to light mode',
  openCartWithCountAria: 'Open cart, {count} items',
  addedProductToCart: 'Added {name} to cart',
  loadingCart: 'Loading cart…',
  checkoutTitle: 'Checkout',
  cartCheckoutDisabled:
    'Cart and checkout are not available on this site. Please contact the shop to place an order.',
  goToContactPage: 'Go to contact page',
  continueShopping: '← Continue shopping',
  sectionContact: 'Contact',
  alreadyHaveAccountLogin: 'Already have an account? Log in',
  placeholderFirstName: 'First name',
  placeholderLastName: 'Last name',
  placeholderEmail: 'Email',
  placeholderPhone: 'Phone',
  orderNotesOptional: 'Order notes (optional)',
  createAccountForCheckout: 'Create an account for faster checkout next time',
  labelChoosePassword: 'Choose a password',
  sectionDelivery: 'Delivery',
  flatRateShippingOption: 'Flat-rate shipping',
  collectionFreeOption: 'Collection (free)',
  placeholderStreetAddress: 'Street address',
  placeholderCity: 'City',
  placeholderPostalCode: 'Postal code',
  courierGuyRatesHint:
    'Courier Guy live rates appear when you have connected shipping in owner settings.',
  sectionPayment: 'Payment',
  paymentYoco: 'Yoco card checkout',
  paymentPayfast: 'PayFast (redirect)',
  orderSummary: 'Order summary',
  labelShipping: 'Shipping',
  labelTotal: 'Total',
  placingOrder: 'Placing order…',
  placeOrder: 'Place order',
  checkoutFailed: 'Checkout failed',
  enquiryNoOnlinePayment: 'Send your order to the shop — no online payment on this site.',
  sendOrderViaWhatsApp: 'Send order via WhatsApp',
  whatsAppUnavailableHint:
    'WhatsApp unavailable — add a phone number in site contact settings.',
  sendOrderViaEmail: 'Send order via email',
  contactTheShop: 'Contact the shop',
  breadcrumbAria: 'Breadcrumb',
  navHome: 'Home',
  navProducts: 'Products',
  navArticles: 'Articles',
  backToStore: '← Back to store',
  loadingEllipsis: 'Loading…',
  signInOwnerTitle: 'Sign in to your site owner account',
  signInShopTitle: 'Sign in to shop',
  signInOwnerSubtitle: 'Use the email and password you chose when you launched this site.',
  signInShopSubtitle: 'Use your shopper account to track orders and check out faster.',
  newHere: 'New here?',
  createAccountLink: 'Create an account',
  labelEmail: 'Email',
  labelPassword: 'Password',
  hidePassword: 'Hide password',
  showPassword: 'Show password',
  forgotPassword: 'Forgot password?',
  checkingAccount: 'Checking your account…',
  redirecting: 'Redirecting…',
  signingIn: 'Signing in…',
  signInButton: 'Sign in',
  loginFailed: 'Login failed',
  sessionVerifyFailed: 'Could not verify your session',
  aboutSectionOurStory: 'Our story',
  aboutSectionWhatWeStandFor: 'What we stand for',
  aboutSectionVisitContact: 'Visit & contact',
  aboutHoursLabel: 'Hours:',
  socialInstagram: 'Instagram',
  socialFacebook: 'Facebook',
  socialWebsite: 'Website',
  socialLinkedIn: 'LinkedIn',
  communityTitle: 'Join the {name} community',
  communitySubtitle:
    'Create an account to keep track of orders and hear about new products when we share them.',
  communityCreateAccount: 'Create an account',
  policyContactEmail: 'Email: {email}',
  policyContactPhone: 'Phone: {phone}',
  policyContactFallback: 'Use the contact details on this site to reach us.',
  policyShippingMarkdown:
    '# Shipping\n\nWe ship orders from {shop}. Delivery areas, timing, and any shipping fees are confirmed when you place your order.\n\n{contact}',
  policyReturnsMarkdown:
    "# Returns & exchanges\n\nIf something isn't right with your order from {shop}, contact us and we'll work through returns or exchanges fairly.\n\n{contact}",
  policyFaqMarkdown:
    '# Frequently asked questions\n\n**How do I place an order?**\nBrowse products, add items to your cart, and complete checkout or send your enquiry.\n\n**How can I reach {shop}?**\n{contact}',
  policyPrivacyMarkdown:
    '# Privacy policy\n\n{shop} respects your privacy. We use contact and order details only to fulfil orders and respond to enquiries.\n\n{contact}',
  policyTermsMarkdown:
    "# Terms of service\n\nBy using {shop}'s website you agree to these terms. Product descriptions and prices may change; we aim to keep information accurate.\n\n{contact}",
  navAbout: 'About',
  navContact: 'Contact',
  footerShop: 'Shop',
  footerCustomerService: 'Customer Service',
  footerContact: 'Contact',
  footerSections: 'Sections',
  footerNews: 'News',
  footerAllProducts: 'All products',
  footerTheme: 'Theme',
  footerPrivacy: 'Privacy',
  footerTerms: 'Terms',
  footerShipping: 'Shipping',
  footerReturns: 'Returns',
  footerFaq: 'FAQ',
  footerAbout: 'About',
  footerAllStories: 'All stories',
  footerSearch: 'Search',
  paymentFooterSingle: 'Card payments processed with {provider}.',
  paymentFooterDual: 'Card payments processed with {a} and {b}.',
  cookieNoticeAria: 'Cookie notice',
  cookieEssentialBody: 'We use essential cookies to run this shop',
  cookieAnalyticsSuffix: 'and optional analytics if enabled. See our',
  cookiePrivacyLinkText: 'privacy policy',
  cookieDismiss: 'Got it',
  contactPlaceholderName: 'Your name',
  contactPlaceholderHelp: 'How can we help?',
  contactSending: 'Sending…',
  contactSendMessage: 'Send message',
  contactThanks: 'Thanks — we received your message.',
  contactError: 'Something went wrong. Please try again.',
  contactWhatsApp: 'Chat on WhatsApp',
  contactSendEmail: 'Send email',
  contactBookTime: 'Book a time',
  contactCalTitle: 'Book with Cal.com',
  productBadgeSale: 'Sale',
  productBadgeNew: 'New',
  productQuickAddAria: 'Quick add {name}',
  productViewAria: 'View product',
  shopSearchResultsFor: 'Showing results for “{q}”',
  announcementDismiss: 'Dismiss announcement',
  signupTitle: 'Create your account',
  signupIntro: 'Shop faster and view order history.',
  signupHaveAccount: 'Already have an account?',
  signupSubmitting: 'Creating account…',
  signupFailed: 'Sign up failed',
  shopClearSearch: 'Clear search',
  shopFilterAll: 'All',
  contactWhatsAppGreeting: 'Hi {name}, I have a question.',
  accountSignIn: 'Sign in',
  accountSignUp: 'Sign up',
  accountSignOut: 'Sign out',
  accountMyAccount: 'My account',
  accountMyOrders: 'My orders',
  accountMenuLabel: 'Account',
  accountOwnerHubHint: 'Store links are in the header — use those to manage your site.',
  searchProductsPlaceholder: 'Search products',
  searchProductsAria: 'Search products',
  searchSubmit: 'Search',
  shopNoProductsMatch: 'No products match your filters yet.',
  shopProductResultsSr: 'Product results',
  shopAllProductsSr: 'All products',
  shelvesEmptyTitle: 'Your product shelves will appear here',
  shelvesEmptyHint:
    'Add categories and products in your dashboard — each category with at least one product shows as an A–Z shelf.',
  shelvesBrowseProducts: 'Browse products',
  shelvesOurProducts: 'Our products',
  shelvesViewAll: 'View all ({count})',
  metaTitleShop: 'Shop | {business}',
  metaTitleAbout: 'About | {business}',
  metaTitleContact: 'Contact | {business}',
  metaTitleFaq: 'FAQ | {business}',
  metaTitleShipping: 'Shipping | {business}',
  metaTitleReturns: 'Returns | {business}',
  metaTitlePrivacy: 'Privacy | {business}',
  metaTitleTerms: 'Terms | {business}',
  metaTitleBlog: 'Articles | {business}',
};

/* needs native speaker review */
const AF: LangTable = {
  ...EN,
  defaultAnnouncementText:
    'Bestel vir aflewering of op WhatsApp — blaai deur die winkel en kontak ons enige tyd.',
  homeHeroDefaultHeading: 'Ontdek wat {name} die moeite werd maak',
  homeHeroDefaultHeadingNoName: 'Welkom by ons winkel',
  homeHeroDefaultSubline:
    'Gekeurde produkte, eenvoudige bestelling en vriendelike ondersteuning wanneer jy dit nodig het.',
  shopHeroDefaultSubline:
    "Blaai deur {name} se volledige katalogus — voeg by jou mandjie of stuur 'n navraag in 'n paar tikke.",
  contactHeroDefaultSubline: "Vrae oor 'n bestelling of produk? {name} help graag.",
  learnMoreAbout: 'Kom meer te wete oor {name}.',
  heroCtaShopCollection: 'Winkel die versameling',
  heroCtaOurStory: 'Ons storie',
  inStock: 'Op voorraad',
  outOfStock: 'Uit voorraad',
  addToCart: 'Voeg by mandjie',
  addedToCart: 'By mandjie gevoeg',
  orderOnWhatsApp: 'Bestel op WhatsApp',
  emailEnquiry: 'E-posnavraag',
  contactUsToOrder: 'Kontak ons om te bestel',
  youMayAlsoLike: 'Jy sal dalk ook hou van',
  productDetails: 'Produkbesonderhede',
  noAdditionalDetails: 'Nog geen bykomende besonderhede nie.',
  shippingDelivery: 'Versending en aflewering',
  flatRateShippingLine: 'Vas tarief versending: {amount}',
  shippingRatesAtCheckout: 'Versendingstariewe word by betaalpunt gewys.',
  collectionAtCheckout: 'Afhaal beskikbaar by betaalpunt.',
  fullShippingPolicy: 'Volledige versendingsbeleid',
  productEnquiryMessage: "Hallo, ek wil navraag doen oor {name} ({price}).",
  cartNotEnabledYet: 'Aanlyn-mandjie en betaalpunt is nog nie op hierdie werf geaktiveer nie.',
  cartDrawerTitle: 'Mandjie',
  cartEmpty: 'Jou mandjie is leeg.',
  closeCartAria: 'Sluit mandjie',
  subtotal: 'Subtotaal',
  checkoutButton: 'Betaalpunt',
  openCartAria: 'Open mandjie',
  themeToDark: 'Skakel oor na donker modus',
  themeToLight: 'Skakel oor na ligte modus',
  openCartWithCountAria: 'Open mandjie, {count} items',
  addedProductToCart: '{name} by mandjie gevoeg',
  loadingCart: 'Laai mandjie…',
  checkoutTitle: 'Betaalpunt',
  cartCheckoutDisabled:
    'Mandjie en betaalpunt is nie op hierdie werf beskikbaar nie. Kontak die winkel om te bestel.',
  goToContactPage: 'Gaan na kontakbladsy',
  continueShopping: '← Gaan voort met inkopies',
  sectionContact: 'Kontak',
  alreadyHaveAccountLogin: 'Het jy reeds \'n rekening? Meld aan',
  placeholderFirstName: 'Voornaam',
  placeholderLastName: 'Van',
  orderNotesOptional: 'Bestelnotas (opsioneel)',
  createAccountForCheckout: 'Skep \'n rekening vir vinniger betaalpunt volgende keer',
  labelChoosePassword: 'Kies \'n wagwoord',
  sectionDelivery: 'Aflewering',
  flatRateShippingOption: 'Vas tarief versending',
  collectionFreeOption: 'Afhaal (gratis)',
  placeholderStreetAddress: 'Straatadres',
  placeholderCity: 'Stad',
  placeholderPostalCode: 'Poskode',
  courierGuyRatesHint:
    'Courier Guy live tariewe verskyn wanneer jy versending in eienaarsinstellings gekoppel het.',
  sectionPayment: 'Betaling',
  paymentYoco: 'Yoco-kaartbetaalpunt',
  paymentPayfast: 'PayFast (herleiding)',
  orderSummary: 'Bestellingopsomming',
  labelShipping: 'Versending',
  labelTotal: 'Totaal',
  placingOrder: 'Plaas bestelling…',
  placeOrder: 'Plaas bestelling',
  enquiryNoOnlinePayment: 'Stuur jou bestelling aan die winkel — geen aanlyn betaling op hierdie werf nie.',
  sendOrderViaWhatsApp: 'Stuur bestelling via WhatsApp',
  whatsAppUnavailableHint:
    'WhatsApp onbeskikbaar — voeg \'n foonnommer by in werf-kontakinstellings.',
  sendOrderViaEmail: 'Stuur bestelling via e-pos',
  contactTheShop: 'Kontak die winkel',
  navHome: 'Tuis',
  navProducts: 'Produkte',
  backToStore: '← Terug na winkel',
  signInOwnerTitle: 'Meld aan by jou werf-eienaarsrekening',
  signInShopTitle: 'Meld aan om te koop',
  signInOwnerSubtitle: 'Gebruik die e-pos en wagwoord wat jy gekies het toe jy hierdie werf geloods het.',
  signInShopSubtitle: 'Gebruik jou kopersrekening om bestellings te volg en vinniger af te reken.',
  newHere: 'Nuut hier?',
  createAccountLink: 'Skep \'n rekening',
  hidePassword: 'Versteek wagwoord',
  showPassword: 'Wys wagwoord',
  forgotPassword: 'Wagwoord vergeet?',
  checkingAccount: 'Kontroleer jou rekening…',
  redirecting: 'Herlei…',
  signingIn: 'Meld tans aan…',
  signInButton: 'Meld aan',
  sessionVerifyFailed: 'Kon nie jou sessie verifieer nie',
  aboutSectionOurStory: 'Ons storie',
  aboutSectionWhatWeStandFor: 'Waarvoor ons staan',
  aboutSectionVisitContact: 'Besoek en kontak',
  aboutHoursLabel: 'Ure:',
  communityTitle: 'Sluit aan by die {name}-gemeenskap',
  communitySubtitle:
    'Skep \'n rekening om bestellings te volg en te hoor van nuwe produkte wanneer ons dit deel.',
  communityCreateAccount: 'Skep \'n rekening',
  policyContactFallback: 'Gebruik die kontakbesonderhede op hierdie werf om ons te bereik.',
  policyShippingMarkdown:
    '# Versending\n\nOns versend bestellings vanaf {shop}. Afleweringsareas, tydsberekening en enige versendingskoste word bevestig wanneer jy jou bestelling plaas.\n\n{contact}',
  policyReturnsMarkdown:
    '# Retoure en omruilings\n\nAs iets nie reg is met jou bestelling van {shop} nie, kontak ons en ons werk regverdig aan retoure of omruilings.\n\n{contact}',
  policyFaqMarkdown:
    '# Gereelde vrae\n\n**Hoe plaas ek \'n bestelling?**\nBlaai produkte, voeg items by jou mandjie en voltooi betaalpunt of stuur jou navraag.\n\n**Hoe bereik ek {shop}?**\n{contact}',
  policyPrivacyMarkdown:
    '# Privaatheidsbeleid\n\n{shop} respekteer jou privaatheid. Ons gebruik kontak- en bestelbesonderhede net om bestellings te vervul en navrae te beantwoord.\n\n{contact}',
  policyTermsMarkdown:
    '# Diensbepalings\n\nDeur {shop} se webwerf te gebruik, stem jy in tot hierdie bepalings. Produkbeskrywings en pryse kan verander; ons poog om inligting akkuraat te hou.\n\n{contact}',
  qtyLabel: 'Hvl',
  closeAria: 'Sluit',
  decreaseAria: 'Verminder',
  increaseAria: 'Vermeerder',
  removeAria: 'Verwyder',
  placeholderEmail: 'E-pos',
  placeholderPhone: 'Foon',
  checkoutFailed: 'Betaalpunt het misluk',
  breadcrumbAria: 'Broodkrummels',
  navArticles: 'Artikels',
  loadingEllipsis: 'Laai tans…',
  labelEmail: 'E-pos',
  labelPassword: 'Wagwoord',
  loginFailed: 'Aanmelding het misluk',
  socialInstagram: 'Instagram-bladsy',
  socialFacebook: 'Facebook-bladsy',
  socialWebsite: 'Webwerf',
  socialLinkedIn: 'LinkedIn-profiel',
  policyContactEmail: 'E-pos: {email}',
  policyContactPhone: 'Foon: {phone}',
  navAbout: 'Oor ons',
  navContact: 'Kontak',
  footerShop: 'Winkel',
  footerCustomerService: 'Kliëntediens',
  footerContact: 'Kontak',
  footerSections: 'Afdelings',
  footerNews: 'Nuus',
  footerAllProducts: 'Alle produkte',
  footerTheme: 'Tema',
  footerPrivacy: 'Privaatheid',
  footerTerms: 'Bepalings',
  footerShipping: 'Versending',
  footerReturns: 'Terugsendings',
  footerFaq: 'Vrae',
  footerAbout: 'Oor ons',
  footerAllStories: 'Alle stories',
  footerSearch: 'Soek',
  paymentFooterSingle: 'Kaartbetalings verwerk met {provider}.',
  paymentFooterDual: 'Kaartbetalings verwerk met {a} en {b}.',
  cookieNoticeAria: 'Koekie-kennisgewing',
  cookieEssentialBody: 'Ons gebruik noodsaaklike koekies om hierdie winkel te bedryf',
  cookieAnalyticsSuffix: 'en opsionele analitika indien geaktiveer. Sien ons',
  cookiePrivacyLinkText: 'privaatheidsbeleid',
  cookieDismiss: 'Het dit',
  contactPlaceholderName: 'Jou naam',
  contactPlaceholderHelp: 'Hoe kan ons help?',
  contactSending: 'Stuur tans…',
  contactSendMessage: 'Stuur boodskap',
  contactThanks: 'Dankie — ons het jou boodskap ontvang.',
  contactError: 'Iets het verkeerd geloop. Probeer asseblief weer.',
  contactWhatsApp: 'Gesels op WhatsApp',
  contactSendEmail: 'Stuur e-pos',
  contactBookTime: 'Bespreek \'n tyd',
  contactCalTitle: 'Bespreek met Cal.com',
  productBadgeSale: 'Uitverkoping',
  productBadgeNew: 'Nuut',
  productQuickAddAria: 'Voeg vinnig {name} by',
  productViewAria: 'Bekyk produk',
  shopSearchResultsFor: 'Resultate vir “{q}”',
  announcementDismiss: 'Maak aankondiging toe',
  signupTitle: 'Skep jou rekening',
  signupIntro: 'Koop vinniger en sien jou bestelgeskiedenis.',
  signupHaveAccount: 'Het jy reeds ’n rekening?',
  signupSubmitting: 'Skep rekening…',
  signupFailed: 'Registrasie het misluk',
  shopClearSearch: 'Vee soektog uit',
  shopFilterAll: 'Alles',
  contactWhatsAppGreeting: 'Hallo {name}, ek het ’n vraag.',
  accountSignIn: 'Meld aan',
  accountSignUp: 'Registreer',
  accountSignOut: 'Meld af',
  accountMyAccount: 'My rekening',
  accountMyOrders: 'My bestellings',
  accountMenuLabel: 'Rekening',
  accountOwnerHubHint: 'Winkel-skakels is in die kopskrif — gebruik dit om jou werf te bestuur.',
  searchProductsPlaceholder: 'Soek produkte',
  searchProductsAria: 'Soek produkte',
  searchSubmit: 'Soek',
  shopNoProductsMatch: 'Geen produkte pas nog by jou filters nie.',
  shopProductResultsSr: 'Produkresultate',
  shopAllProductsSr: 'Alle produkte',
  shelvesEmptyTitle: 'Jou produkrakke sal hier verskyn',
  shelvesEmptyHint:
    'Voeg kategorieë en produkte by in jou kontroleskerm — elke kategorie met minstens een produk wys as \'n A–Z rak.',
  shelvesBrowseProducts: 'Blaai produkte',
  shelvesOurProducts: 'Ons produkte',
  shelvesViewAll: 'Bekyk alles ({count})',
  metaTitleShop: 'Winkel | {business}',
  metaTitleAbout: 'Oor ons | {business}',
  metaTitleContact: 'Kontak | {business}',
  metaTitleFaq: 'Vrae | {business}',
  metaTitleShipping: 'Versending | {business}',
  metaTitleReturns: 'Terugsendings | {business}',
  metaTitlePrivacy: 'Privaatheid | {business}',
  metaTitleTerms: 'Bepalings | {business}',
  metaTitleBlog: 'Artikels | {business}',
};

/* needs native speaker review */
const ZU: LangTable = {
  ...EN,
  defaultAnnouncementText:
    'Oda ukuze kulethwe noma ku-WhatsApp — bheka isitolo bese usithinta noma nini.',
  homeHeroDefaultHeading: 'Thola ukuthi yini eyenza i-{name} ibe ngokufanele isikhathi sakho',
  homeHeroDefaultHeadingNoName: 'Siyakwamukela esitolo sethu',
  homeHeroDefaultSubline:
    'Imikhiqizo ekhethiwe, uku-oda okulula, nokwesekwa okunobungane lapho ukudinga khona.',
  shopHeroDefaultSubline:
    'Bheka ikhathalogi ephelele ye-{name} — engeza ekalishini noma uthumele umbuzo ngemizuzu embalwa.',
  contactHeroDefaultSubline: 'Imibuzo nge-oda noma umkhiqizo? I-{name} iyajabula ukusiza.',
  learnMoreAbout: 'Funda kabanzi nge-{name}.',
  heroCtaShopCollection: 'Thenga inhlanganisela',
  heroCtaOurStory: 'Indaba yethu',
  inStock: 'Ikhona ositokweni',
  outOfStock: 'Ayisekho ositokweni',
  addToCart: 'Engeza ekalishini',
  addedToCart: 'Kungenwe ekalishini',
  orderOnWhatsApp: 'Oda ku-WhatsApp',
  emailEnquiry: 'Umbuzo nge-imeyili',
  contactUsToOrder: 'Sithinte ukuze u-ode',
  youMayAlsoLike: 'Ungase ukuthande nakhu',
  productDetails: 'Imininingwane yomkhiqizo',
  noAdditionalDetails: 'Ayikho imininingwane eyengeziwe okwamanje.',
  shippingDelivery: 'Ukuthumela nokulethwa',
  flatRateShippingLine: 'Ukuthumela ngesilinganiso esisodwa: {amount}',
  shippingRatesAtCheckout: 'Izindleko zokuthumela ziboniswa lapho uqeda ukukhokha.',
  collectionAtCheckout: 'Ukuthatha kuyatholakala lapho uqeda ukukhokha.',
  fullShippingPolicy: 'Inqubomgomo ephelele yokuthumela',
  productEnquiryMessage: 'Sawubona, ngifuna ukubuza nge-{name} ({price}).',
  cartNotEnabledYet: 'Ikalishi lokuthenga nokukhokha akukavuliwe kule sayithi.',
  cartDrawerTitle: 'Ikalishi',
  cartEmpty: 'Ikalishi lakho alinalutho.',
  closeCartAria: 'Vala ikalishi',
  subtotal: 'Isamba esingaphansi',
  checkoutButton: 'Qeda ukukhokha',
  openCartAria: 'Vula ikalishi',
  themeToDark: 'Shintshela kumodi emnyama',
  themeToLight: 'Shintshela kumodi ekhanyayo',
  openCartWithCountAria: 'Vula ikalishi, izinto ezingu-{count}',
  addedProductToCart: 'Kungenwe i-{name} ekalishini',
  loadingCart: 'Kulayishwa ikalishi…',
  checkoutTitle: 'Qeda ukukhokha',
  cartCheckoutDisabled:
    'Ikalishi nokukhokha akutholakali kule sayithi. Sicela uxhumane nesitolo ukuze u-ode.',
  goToContactPage: 'Iya ekhasini lokuxhumana',
  continueShopping: '← Qhubeka nokuthenga',
  sectionContact: 'Oxhumana naye',
  alreadyHaveAccountLogin: 'Usuvele unayo i-akhawunti? Ngena',
  placeholderFirstName: 'Igama',
  placeholderLastName: 'Isibongo',
  orderNotesOptional: 'Amanothi e-oda (okuzikhethela)',
  createAccountForCheckout: 'Dala i-akhawunti ukuze ukhokhe ngokushesha ngokuzayo',
  labelChoosePassword: 'Khetha iphasiwedi',
  sectionDelivery: 'Ukulethwa',
  flatRateShippingOption: 'Ukuthumela ngesilinganiso esisodwa',
  collectionFreeOption: 'Ukuthatha (mahhala)',
  placeholderStreetAddress: 'Ikheli lesitaladi',
  placeholderCity: 'Idolobha',
  placeholderPostalCode: 'Ikhodi yeposi',
  courierGuyRatesHint:
    'Amarethi e-Courier Guy avele uma uxhume ukuthumela kuzilungiselelo zomnini.',
  sectionPayment: 'Inkokhelo',
  paymentYoco: 'Ukukhokha ngekhadi le-Yoco',
  paymentPayfast: 'I-PayFast (ukudluliswa)',
  orderSummary: 'Isifinyezo se-oda',
  labelShipping: 'Ukuthumela',
  labelTotal: 'Isamba',
  placingOrder: 'Kubekwa i-oda…',
  placeOrder: 'Beka i-oda',
  enquiryNoOnlinePayment: 'Thumela i-oda esitolo — akukho nkokhelo ye-inthanethi kule sayithi.',
  sendOrderViaWhatsApp: 'Thumela i-oda nge-WhatsApp',
  whatsAppUnavailableHint:
    'I-WhatsApp ayitholakali — engeza inombolo yocingo kuzilungiselelo zokuxhumana zesayithi.',
  sendOrderViaEmail: 'Thumela i-oda nge-imeyili',
  contactTheShop: 'Xhumana nesitolo',
  navHome: 'Ikhaya',
  navProducts: 'Imikhiqizo',
  backToStore: '← Buyela esitolo',
  signInOwnerTitle: 'Ngena ku-akhawunti yakho yomnini wesayithi',
  signInShopTitle: 'Ngena ukuze uthenge',
  signInOwnerSubtitle: 'Sebenzisa i-imeyili nephasiwedi oyikhethe lapho uqala le sayithi.',
  signInShopSubtitle:
    'Sebenzisa i-akhawunti yakho yokuthenga ukuze ulandele ama-oda bese ukhokha ngokushesha.',
  newHere: 'Umusha lapha?',
  createAccountLink: 'Dala i-akhawunti',
  hidePassword: 'Fihla iphasiwedi',
  showPassword: 'Bonisa iphasiwedi',
  forgotPassword: 'Ukhohlwe iphasiwedi?',
  checkingAccount: 'Kuhlolwa i-akhawunti yakho…',
  redirecting: 'Kuyaqondiswa…',
  signingIn: 'Kuyaningenwa…',
  signInButton: 'Ngena',
  sessionVerifyFailed: 'Ayikwazanga ukuqinisekisa iseshini yakho',
  aboutSectionOurStory: 'Indaba yethu',
  aboutSectionWhatWeStandFor: 'Esikumasimbeni',
  aboutSectionVisitContact: 'Vakashela futhi uxhumane',
  aboutHoursLabel: 'Amahora:',
  communityTitle: 'Joyina umphakathi we-{name}',
  communitySubtitle:
    'Dala i-akhawunti ukuze ulandele ama-oda futhi uzwe ngemikhiqizo emisha lapho siyabelana ngayo.',
  communityCreateAccount: 'Dala i-akhawunti',
  policyContactFallback: 'Sebenzisa imininingwane yokuxhumana kule sayithi ukuze usithinte.',
  policyShippingMarkdown:
    '# Ukuthumela\n\nSithumela ama-oda avela ku-{shop}. Izindawo zokulethwa, isikhathi, nezindleko zokuthumela ziqinisekiswa lapho ubeka i-oda.\n\n{contact}',
  policyReturnsMarkdown:
    '# Ukubuyisela nokushintshana\n\nUma kukhona okungahambanga kahle ne-oda yakho ku-{shop}, sixhumane futhi sisebenze ngokufanele ekubuyiseleni noma ekushintshaniseni.\n\n{contact}',
  policyFaqMarkdown:
    '# Imibuzo evame ukubuzwa\n\n**Ngingabeka kanjani i-oda?**\nBheka imikhiqizo, engeza ekalishini, bese uqeda ukukhokha noma uthumele umbuzo wakho.\n\n**Ngingafinyelela kanjani ku-{shop}?**\n{contact}',
  policyPrivacyMarkdown:
    '# Inqubomgomo yobumfihlo\n\nI-{shop} ihlonipha ubumfihlo bakho. Sisebenzisa imininingwane yokuxhumana nama-oda kuphela ukuze siqedele ama-oda futhi siphendule imibuzo.\n\n{contact}',
  policyTermsMarkdown:
    '# Imigomo yesevisi\n\nNgokusebenzisa iwebhusayithi ye-{shop} uyavuma le migomo. Izincazelo nemibono yemikhiqizo ingashintsha; sizama ukugcina ulwazi lunembile.\n\n{contact}',
  qtyLabel: 'Inani',
  closeAria: 'Vala',
  decreaseAria: 'Nciphisa',
  increaseAria: 'Khulisa',
  removeAria: 'Susa',
  placeholderEmail: 'I-imeyili',
  placeholderPhone: 'Ucingo',
  checkoutFailed: 'Ukuqedela ukukhokha kuhlulekile',
  breadcrumbAria: 'Ibreadcrumb',
  navArticles: 'Izindatshana',
  loadingEllipsis: 'Kuyalayishwa…',
  labelEmail: 'I-imeyili',
  labelPassword: 'Iphasiwedi',
  loginFailed: 'Ukungena kuhlulekile',
  socialInstagram: 'I-Instagram',
  socialFacebook: 'I-Facebook',
  socialWebsite: 'Iwebhusayithi',
  socialLinkedIn: 'I-LinkedIn',
  policyContactEmail: 'I-imeyili: {email}',
  policyContactPhone: 'Ucingo: {phone}',
  navAbout: 'Mayelana',
  navContact: 'Oxhumana nathi',
  footerShop: 'Isitolo',
  footerCustomerService: 'Isevisi yamakhasimende',
  footerContact: 'Oxhumana nathi',
  footerSections: 'Izigaba',
  footerNews: 'Izindaba',
  footerAllProducts: 'Yonke imikhiqizo',
  footerTheme: 'Itimu',
  footerPrivacy: 'Ubumfihlo',
  footerTerms: 'Imigomo',
  footerShipping: 'Ukuthumela',
  footerReturns: 'Ukubuyisela',
  footerFaq: 'Imibuzo ejwayelekile',
  footerAbout: 'Mayelana',
  footerAllStories: 'Zonke izindaba',
  footerSearch: 'Sesha',
  paymentFooterSingle: 'Izinkokhelo ngekhadi zicutshungulwa nge-{provider}.',
  paymentFooterDual: 'Izinkokhelo ngekhadi zicutshungulwa nge-{a} ne-{b}.',
  cookieNoticeAria: 'Isaziso samakhukhi',
  cookieEssentialBody: 'Sisebenzisa amakhukhi abalulekile ukusebenzisa lesi sitolo',
  cookieAnalyticsSuffix: 'kanye ne-analytics oyikhetha uma ivuliwe. Bona',
  cookiePrivacyLinkText: 'inqubomgomo yobumfihlo',
  cookieDismiss: 'Ngiyezwa',
  contactPlaceholderName: 'Igama lakho',
  contactPlaceholderHelp: 'Singakusiza kanjani?',
  contactSending: 'Kuyathumwa…',
  contactSendMessage: 'Thumela umlayezo',
  contactThanks: 'Siyabonga — sithole umlayezo wakho.',
  contactError: 'Kukhona okungahambanga kahle. Sicela uzame futhi.',
  contactWhatsApp: 'Xoxa ku-WhatsApp',
  contactSendEmail: 'Thumela i-imeyili',
  contactBookTime: 'Bhuka isikhathi',
  contactCalTitle: 'Bhuka nge-Cal.com',
  productBadgeSale: 'Isaphulelo',
  productBadgeNew: 'Okusha',
  productQuickAddAria: 'Engeza ngokushesha i-{name}',
  productViewAria: 'Buka umkhiqizo',
  shopSearchResultsFor: 'Imiphumela ka-“{q}”',
  announcementDismiss: 'Vala isimemezelo',
  signupTitle: 'Dala i-akhawunti yakho',
  signupIntro: 'Thenga ngokushesha futhi ubone umlando wama-oda.',
  signupHaveAccount: 'Usunayo i-akhawunti?',
  signupSubmitting: 'Kudalwa i-akhawunti…',
  signupFailed: 'Ukubhalisa kwehlulekile',
  shopClearSearch: 'Sula ukusesha',
  shopFilterAll: 'Konke',
  contactWhatsAppGreeting: 'Sawubona {name}, nginombuzo.',
  accountSignIn: 'Ngena',
  accountSignUp: 'Bhalisa',
  accountSignOut: 'Phuma',
  accountMyAccount: 'I-akhawunti yami',
  accountMyOrders: 'Ama-oda ami',
  accountMenuLabel: 'I-akhawunti',
  accountOwnerHubHint: 'Izixhumanisi zesitolo zisesihlokweni — zisebenzise ukuphatha isayithi lakho.',
  searchProductsPlaceholder: 'Sesha imikhiqizo',
  searchProductsAria: 'Sesha imikhiqizo',
  searchSubmit: 'Sesha',
  shopNoProductsMatch: 'Ayikho imikhiqizo efana nezihlungi zakho okwamanje.',
  shopProductResultsSr: 'Imiphumela yemikhiqizo',
  shopAllProductsSr: 'Yonke imikhiqizo',
  shelvesEmptyTitle: 'Amarikhi akho omkhiqizo azovela lapha',
  shelvesEmptyHint:
    'Engeza izigaba nemikhiqizo kudeshibhodi yakho — isigaba ngasinye esinomkhiqizo oyedwa okungenani sibonakala nge-A–Z.',
  shelvesBrowseProducts: 'Bheka imikhiqizo',
  shelvesOurProducts: 'Imikhiqizo yethu',
  shelvesViewAll: 'Buka konke ({count})',
  metaTitleShop: 'Isitolo | {business}',
  metaTitleAbout: 'Mayelana | {business}',
  metaTitleContact: 'Oxhumana nathi | {business}',
  metaTitleFaq: 'Imibuzo | {business}',
  metaTitleShipping: 'Ukuthumela | {business}',
  metaTitleReturns: 'Ukubuyisela | {business}',
  metaTitlePrivacy: 'Ubumfihlo | {business}',
  metaTitleTerms: 'Imigomo | {business}',
  metaTitleBlog: 'Izindatshana | {business}',
};

/* needs native speaker review */
const XH: LangTable = {
  ...EN,
  defaultAnnouncementText:
    'Oda ukuze kusitekwe okanye ku-WhatsApp — jonga ivili uze usithinte nanini na.',
  homeHeroDefaultHeading: 'Fumanisa ukuba kutheni i-{name} ifanele ixesha lakho',
  homeHeroDefaultHeadingNoName: 'Wamkelekile kwivenkile yethu',
  homeHeroDefaultSubline:
    'Iimveliso ezikhethiweyo, uku-oda okulula, nenkxaso enobubele xa uyifuna.',
  shopHeroDefaultSubline:
    'Jonga ikhathalogi epheleleyo ye-{name} — yongeza ekalishini okanye uthumele umbuzo ngemizuzwana embalwa.',
  contactHeroDefaultSubline: 'Imibuzo nge-oda okanye imveliso? I-{name} iyavuya ukunceda.',
  learnMoreAbout: 'Funda ngakumbi nge-{name}.',
  heroCtaShopCollection: 'Thenga ingqokelela',
  heroCtaOurStory: 'Ibali lethu',
  inStock: 'Ikhona kwivenkile',
  outOfStock: 'Ayisekho kwivenkile',
  addToCart: 'Yongeza ekalishini',
  addedToCart: 'Yongezwe ekalishini',
  orderOnWhatsApp: 'Oda ku-WhatsApp',
  emailEnquiry: 'Umbuzo nge-imeyile',
  contactUsToOrder: 'Sithinte ukuze u-ode',
  youMayAlsoLike: 'Unokuthanda nale',
  productDetails: 'Iinkcukacha zemveliso',
  noAdditionalDetails: 'Akukho nkcukacha ezongezelelweyo okwangoku.',
  shippingDelivery: 'Ukuthumela nokuhambisa',
  flatRateShippingLine: 'Ukuthumela ngenxa enye: {amount}',
  shippingRatesAtCheckout: 'Amaxabiso okuthumela avela xa ugqiba ukuhlawula.',
  collectionAtCheckout: 'Ukuthatha kuyafumaneka xa ugqiba ukuhlawula.',
  fullShippingPolicy: 'Inqubomgomo epheleleyo yokuthumela',
  productEnquiryMessage: 'Molo, ndifuna ukubuza nge-{name} ({price}).',
  cartNotEnabledYet: 'Ikalishi nokuhlawula akikavuliwe kule sayithi.',
  cartDrawerTitle: 'Ikalishi',
  cartEmpty: 'Ikalishi lakho alinalanto.',
  closeCartAria: 'Vala ikalishi',
  subtotal: 'Isixa esingezantsi',
  checkoutButton: 'Gqiba ukuhlawula',
  openCartAria: 'Vula ikalishi',
  themeToDark: 'Tshintshela kumodi emnyama',
  themeToLight: 'Tshintshela kumodi ekhanyayo',
  openCartWithCountAria: 'Vula ikalishi, izinto ezingu-{count}',
  addedProductToCart: 'Yongezwe i-{name} ekalishini',
  loadingCart: 'Iyalayisha ikalishi…',
  checkoutTitle: 'Gqiba ukuhlawula',
  cartCheckoutDisabled:
    'Ikalishi nokuhlawula ayifumaneki kule sayithi. Nceda uqhagamshelane nevenkile ukuze u-ode.',
  goToContactPage: 'Yiya kwiphepha loqhakamshelo',
  continueShopping: '← Qhubeka nokuthenga',
  sectionContact: 'Oqhagamshelana naye',
  alreadyHaveAccountLogin: 'Usenayo i-akhawunti? Ngena',
  placeholderFirstName: 'Igama',
  placeholderLastName: 'Ifani',
  orderNotesOptional: 'Amanqaku e-oda (ukhetho)',
  createAccountForCheckout: 'Yenza i-akhawunti ukuze uhlawule ngokukhawuleza ngokuzayo',
  labelChoosePassword: 'Khetha iphasiwedi',
  sectionDelivery: 'Ukuhanjiswa',
  flatRateShippingOption: 'Ukuthumela ngenxa enye',
  collectionFreeOption: 'Ukuthatha (simahla)',
  placeholderStreetAddress: 'Idilesi yesitalato',
  placeholderCity: 'Isixeko',
  placeholderPostalCode: 'Ikhowudi yeposi',
  courierGuyRatesHint:
    'Amaxabiso e-Courier Guy avela xa uqhagamshelana nokuthumela kuseto zomnini.',
  sectionPayment: 'Intlawulo',
  paymentYoco: 'Ukuhlawula ngekhadi le-Yoco',
  paymentPayfast: 'I-PayFast (ukudluliselwa)',
  orderSummary: 'Isishwankathelo se-oda',
  labelShipping: 'Ukuthumela',
  labelTotal: 'Isibalo',
  placingOrder: 'Kubekwa i-oda…',
  placeOrder: 'Beka i-oda',
  enquiryNoOnlinePayment: 'Thumela i-oda evenkileni — akukho ntlawulo ye-intanethi kule sayithi.',
  sendOrderViaWhatsApp: 'Thumela i-oda nge-WhatsApp',
  whatsAppUnavailableHint:
    'I-WhatsApp ayifumaneki — yongeza inombolo yefowuni kuseto zoqhakamshelo zesayithi.',
  sendOrderViaEmail: 'Thumela i-oda nge-imeyile',
  contactTheShop: 'Qhagamshelana nevenkile',
  navHome: 'Ikhaya',
  navProducts: 'Iimveliso',
  backToStore: '← Buyela evenkileni',
  signInOwnerTitle: 'Ngena kwi-akhawunti yakho yomnini wesayithi',
  signInShopTitle: 'Ngena ukuze uthenge',
  signInOwnerSubtitle: 'Sebenzisa i-imeyile nephasiwedi oyikhethe xa uqalisile le sayithi.',
  signInShopSubtitle:
    'Sebenzisa i-akhawunti yakho yokuthenga ulandele ama-oda kwaye uhlawule ngokukhawuleza.',
  newHere: 'Umusha apha?',
  createAccountLink: 'Yenza i-akhawunti',
  hidePassword: 'Fihla iphasiwedi',
  showPassword: 'Bonisa iphasiwedi',
  forgotPassword: 'Ulibele iphasiwedi?',
  checkingAccount: 'Kujongwa i-akhawunti yakho…',
  redirecting: 'Kuyaqondiswa…',
  signingIn: 'Kuyangena…',
  signInButton: 'Ngena',
  sessionVerifyFailed: 'Ayikwazanga ukuqinisekisa iseshini yakho',
  aboutSectionOurStory: 'Ibali lethu',
  aboutSectionWhatWeStandFor: 'Esimeleyo',
  aboutSectionVisitContact: 'Tyelela uze uqhagamshelane',
  aboutHoursLabel: 'Iiyure:',
  communityTitle: 'Joyina uluntu lwe-{name}',
  communitySubtitle:
    'Yenza i-akhawunti ulandele ama-oda kwaye uve iimveliso ezintsha xa sizabelana ngazo.',
  communityCreateAccount: 'Yenza i-akhawunti',
  policyContactFallback: 'Sebenzisa iinkcukacha zoqhakamshelo kule sayithi usithinte.',
  policyShippingMarkdown:
    '# Ukuthumela\n\nSithumela ama-oda avela ku-{shop}. Iindawo zokuhambisa, ixesha, neendleko zokuthumela ziqinisekisiwe xa ubeka i-oda.\n\n{contact}',
  policyReturnsMarkdown:
    '# Ukubuyisela nokutshintshiselana\n\nUkuba kukho into engahambanga kakuhle ne-oda yakho ku-{shop}, siqhagamshelane sisebenze ngokufanelekileyo ekubuyiseni okanye ekutshintshiselaneni.\n\n{contact}',
  policyFaqMarkdown:
    '# Imibuzo eqhele ukubuza\n\n**Ndingabeka njani i-oda?**\nJonga iimveliso, yongeza ekalishini, uze ugqibe ukuhlawula okanye uthumele umbuzo wakho.\n\n**Ndingafikelela njani ku-{shop}?**\n{contact}',
  policyPrivacyMarkdown:
    '# Inqubomgomo yobumfihlo\n\nI-{shop} iyalihlonipha ubume bakho. Sisebenzisa iinkcukacha zoqhakamshelo nama-oda ukuzaliseka kuphela nokuphendula imibuzo.\n\n{contact}',
  policyTermsMarkdown:
    '# Imimmiselo yenkonzo\n\nNgokusebenzisa iwebhusayithi ye-{shop} uyavumelana nemimmiselo. Iinkcazo neemveliso zingatshintsha; sizama ukugcina ulwazi luchanileyo.\n\n{contact}',
  qtyLabel: 'Inani',
  closeAria: 'Vala',
  decreaseAria: 'Nciphisa',
  increaseAria: 'Yandisa',
  removeAria: 'Susa',
  placeholderEmail: 'I-imeyile',
  placeholderPhone: 'Ifowuni',
  checkoutFailed: 'Ukuhlawula akuphumelelanga',
  breadcrumbAria: 'Indlela yokubuyela',
  navArticles: 'Amanqaku',
  loadingEllipsis: 'Iyalayisha…',
  labelEmail: 'I-imeyile',
  labelPassword: 'Iphasiwedi',
  loginFailed: 'Ukungena akuphumelelanga',
  socialInstagram: 'I-Instagram',
  socialFacebook: 'I-Facebook',
  socialWebsite: 'Iwebhusayithi',
  socialLinkedIn: 'I-LinkedIn',
  policyContactEmail: 'I-imeyile: {email}',
  policyContactPhone: 'Ifowuni: {phone}',
  navAbout: 'Malunga',
  navContact: 'Qhagamshelana',
  footerShop: 'Ivenkile',
  footerCustomerService: 'Inkonzo yabathengi',
  footerContact: 'Qhagamshelana',
  footerSections: 'Iindawo',
  footerNews: 'Iindaba',
  footerAllProducts: 'Zonke iimveliso',
  footerTheme: 'Umxholo',
  footerPrivacy: 'Ubumfihlo',
  footerTerms: 'Imimmiselo',
  footerShipping: 'Ukuthumela',
  footerReturns: 'Ukubuyisela',
  footerFaq: 'Imibuzo eqhelekileyo',
  footerAbout: 'Malunga',
  footerAllStories: 'Zonke iindaba',
  footerSearch: 'Khangela',
  paymentFooterSingle: 'Intlawulo ngekhadi icutshungulwa nge-{provider}.',
  paymentFooterDual: 'Intlawulo ngekhadi icutshungulwa nge-{a} ne-{b}.',
  cookieNoticeAria: 'Isaziso samakhuki',
  cookieEssentialBody: 'Sisebenzisa amakhuki abalulekileyo ukusebenza le venkile',
  cookieAnalyticsSuffix: 'kunye ne-analytics oyikhetha xa ivuliwe. Jonga',
  cookiePrivacyLinkText: 'umgaqo-nkqubo wobumfihlo',
  cookieDismiss: 'Ndiyiva',
  contactPlaceholderName: 'Igama lakho',
  contactPlaceholderHelp: 'Singakunceda njani?',
  contactSending: 'Kuyathunyelwa…',
  contactSendMessage: 'Thumela umyalezo',
  contactThanks: 'Enkosi — sifumene umyalezo wakho.',
  contactError: 'Kukho into engahambanga kakuhle. Nceda uzame kwakhona.',
  contactWhatsApp: 'Thetha kwi-WhatsApp',
  contactSendEmail: 'Thumela i-imeyile',
  contactBookTime: 'Bhukisha ixesha',
  contactCalTitle: 'Bhukisha nge-Cal.com',
  productBadgeSale: 'Isaphulelo',
  productBadgeNew: 'Entsha',
  productQuickAddAria: 'Yongeza ngokukhawuleza i-{name}',
  productViewAria: 'Jonga imveliso',
  shopSearchResultsFor: 'Iziphumo zika-“{q}”',
  announcementDismiss: 'Vala isaziso',
  signupTitle: 'Yenza i-akhawunti yakho',
  signupIntro: 'Thenga ngokukhawuleza kwaye ubone imbali yee-odolo zakho.',
  signupHaveAccount: 'Sele unayo i-akhawunti?',
  signupSubmitting: 'Kwenziwa i-akhawunti…',
  signupFailed: 'Ukubhalisa akuphumelelanga',
  shopClearSearch: 'Cima ukukhangela',
  shopFilterAll: 'Zonke',
  contactWhatsAppGreeting: 'Molo {name}, ndinombuzo.',
  accountSignIn: 'Ngena',
  accountSignUp: 'Bhalisa',
  accountSignOut: 'Phuma',
  accountMyAccount: 'Iakhawunti yam',
  accountMyOrders: 'Ama-odolo am',
  accountMenuLabel: 'Iakhawunti',
  accountOwnerHubHint: 'Izixhumanisi zevenkile zisehlokweni — zisebenzise ukulawula isayithi yakho.',
  searchProductsPlaceholder: 'Khangela iimveliso',
  searchProductsAria: 'Khangela iimveliso',
  searchSubmit: 'Khangela',
  shopNoProductsMatch: 'Akukho mveliso ifanelana nezihluzi zakho okwangoku.',
  shopProductResultsSr: 'Iziphumo zemveliso',
  shopAllProductsSr: 'Zonke iimveliso',
  shelvesEmptyTitle: 'Amarikha akho emveliso azakuvela apha',
  shelvesEmptyHint:
    'Yongeza iindidi nemveliso kwideshibhodi yakho — indidi nganye enemveliso enye okungenani ibonakala njengamarikha A–Z.',
  shelvesBrowseProducts: 'Jonga iimveliso',
  shelvesOurProducts: 'Iimveliso zethu',
  shelvesViewAll: 'Jonga zonke ({count})',
  metaTitleShop: 'Ivenkile | {business}',
  metaTitleAbout: 'Malunga | {business}',
  metaTitleContact: 'Qhagamshelana | {business}',
  metaTitleFaq: 'Imibuzo | {business}',
  metaTitleShipping: 'Ukuthumela | {business}',
  metaTitleReturns: 'Ukubuyisela | {business}',
  metaTitlePrivacy: 'Ubumfihlo | {business}',
  metaTitleTerms: 'Imimmiselo | {business}',
  metaTitleBlog: 'Amanqaku | {business}',
};

const TABLES: Record<ScriptedChatLang, LangTable> = {
  en: EN,
  af: AF,
  zu: ZU,
  xh: XH,
};

export const STOREFRONT_UI_EN = EN;

type SiteLanguageConfig = Pick<SiteConfig, 'preferredLanguage'> & {
  default_language?: string;
};

export function storefrontLang(config: SiteLanguageConfig): ScriptedChatLang {
  const raw =
    config.preferredLanguage?.trim() ||
    (typeof config.default_language === 'string' ? config.default_language.trim() : '');
  return asScriptedChatLang(raw || 'en');
}

export function sfString(
  lang: string | undefined,
  key: SfKey,
  params?: Record<string, string | number>
): string {
  const code = asScriptedChatLang(lang);
  let text = TABLES[code][key] ?? EN[key];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}