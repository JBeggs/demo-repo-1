import type { OnboardingLanguageCode } from './onboarding-languages';
import { isScriptedChatLang, type ScriptedChatLang } from './scripted-chat-lang';
import { xh } from './onboarding-ui-xh';

export type UiKey =
  | 'startOver'
  | 'startOverConfirm'
  | 'startOverHint'
  | 'resetMySite'
  | 'resetExplain'
  | 'resetConfirmDialog'
  | 'resetPendingMessage'
  | 'resetRemoveProducts'
  | 'shiftEnterNewLine'
  | 'reviewTitle'
  | 'reviewSubtitle'
  | 'reviewPlanCurrentLabel'
  | 'reviewPlanPaidNote'
  | 'ownerEmail'
  | 'ownerPassword'
  | 'companyName'
  | 'contactEmail'
  | 'whatYouSell'
  | 'address'
  | 'brandColor'
  | 'layout'
  | 'launch'
  | 'launchWrongAccount'
  | 'launchSignOut'
  | 'launchOwnerSignInRequired'
  | 'backToChat'
  | 'jumpReview'
  | 'collectedDetails'
  | 'assistantTitle'
  | 'assistantTitleMobile'
  | 'assistantSubtitle'
  | 'inputPlaceholder'
  | 'placeholderOwnerEmail'
  | 'placeholderCompanyName'
  | 'placeholderContextAnswer'
  | 'placeholderAddressStreet'
  | 'placeholderAddressSuburb'
  | 'placeholderAddressCity'
  | 'placeholderAddressPostal'
  | 'placeholderContactEmail'
  | 'placeholderContactPhone'
  | 'placeholderSocialUrl'
  | 'placeholderProductName'
  | 'placeholderProductPrice'
  | 'placeholderProductDescription'
  | 'placeholderProductStock'
  | 'placeholderProductPhoto'
  | 'placeholderPageContent'
  | 'placeholderCustomDomain'
  | 'placeholderCalcomBookingUrl'
  | 'placeholderNewsFreeText'
  | 'placeholderBrandHex'
  | 'moreLanguagesNeedAi'
  | 'choosePlanPrompt'
  | 'choosePlanInvalid'
  | 'planChangedMessage'
  | 'planUpgradeNeeded'
  | 'planSwitchTo'
  | 'planUpgradeStay'
  | 'planCheckoutTitle'
  | 'planCheckoutYocoHint'
  | 'planCheckoutPayButton'
  | 'planCheckoutNeedAccount'
  | 'planUpgradeProductHint'
  | 'changePlanButton'
  | 'accountEmailPrompt'
  | 'accountFirstNamePrompt'
  | 'accountFirstNameInvalid'
  | 'accountLastNamePrompt'
  | 'accountLastNameInvalid'
  | 'accountPasswordPrompt'
  | 'socialOrEnterEmail'
  | 'socialContinueWith'
  | 'socialConfirmPrompt'
  | 'socialConfirmProviderLine'
  | 'socialConfirmNameLine'
  | 'socialConfirmEmailLine'
  | 'socialConfirmMissingSurnameNote'
  | 'socialConfirmYesContinue'
  | 'socialConfirmEditDetails'
  | 'socialAuthExpired'
  | 'socialAuthFailed'
  | 'passwordFieldPlaceholder'
  | 'savePassword'
  | 'passwordSaved'
  | 'bannerResolutionNote'
  | 'micUnavailableTooltip'
  | 'micRecordNoTranscribe'
  | 'voiceListeningLabel'
  | 'voiceListeningStop'
  | 'ownerEmailTypePrompt'
  | 'ownerEmailExampleTap'
  | 'ownerEmailInvalid'
  | 'onboardingStaleQuickReply'
  | 'ownerEmailAlreadyRegisteredChat'
  | 'ownerEmailMyAccount'
  | 'ownerEmailUseDifferent'
  | 'ownerEmailRecheckRequired'
  | 'contactPhoneInvalid'
  | 'socialUrlInvalid'
  | 'companyNameTypePrompt'
  | 'businessTypeTypePrompt'
  | 'brandColorTypePrompt'
  | 'logoDescribePrompt'
  | 'logoDescribeAsk'
  | 'logoDescribeSkipOption'
  | 'logoDescribeBusinessNameOption'
  | 'logoDescribeExistingNotesPrefix'
  | 'bannerDescribePrompt'
  | 'bannerDescribeAsk'
  | 'bannerDescribeUseSuggestionOption'
  | 'bannerDescribeSkipOption'
  | 'bannerDescribeSuggestionPrefix'
  | 'bannerDescribeExistingNotesPrefix'
  | 'typeYourAnswer'
  | 'quickOptionsHint'
  | 'addressIntroPrompt'
  | 'addressStreetPrompt'
  | 'addressSuburbPrompt'
  | 'addressCityPrompt'
  | 'addressPostalPrompt'
  | 'contactIntroPrompt'
  | 'contactTypeDetailsPrompt'
  | 'useGmailIntentLabel'
  | 'typeCompanyNameIntentLabel'
  | 'contactEmailPrompt'
  | 'contactPhonePrompt'
  | 'contactSkipOption'
  | 'useOwnerEmailContact'
  | 'socialFacebookIntent'
  | 'socialInstagramIntent'
  | 'socialSkipOption'
  | 'socialUrlPrompt'
  | 'productsIntroPrompt'
  | 'productsIntroServicesPrompt'
  | 'productsNamePrompt'
  | 'productsNameServicesPrompt'
  | 'productsPricePrompt'
  | 'productsDescriptionPrompt'
  | 'productsDescriptionConfirmPrompt'
  | 'productsCategoryPrompt'
  | 'productsPhotoPrompt'
  | 'productsUploadPhoto'
  | 'productsStockPrompt'
  | 'productsAfterItemPrompt'
  | 'productsAddLater'
  | 'productsDoneAdding'
  | 'productsAddAnother'
  | 'productsUseDraftDescription'
  | 'checkMyAnswers'
  | 'terminalStepCounter'
  | 'terminalPreviewOpen'
  | 'terminalPreviewClose'
  | 'terminalPreviewTitle'
  | 'terminalChatOpen'
  | 'terminalChatClose'
  | 'terminalLogTitle'
  | 'terminalBack'
  | 'terminalNext'
  | 'cloneSite'
  | 'clonePanelDescription'
  | 'cloneCapturedSummaryTitle'
  | 'cloneWebsiteUrlLabel'
  | 'cloneUrlHintPublic'
  | 'cloneAdaptNotesLabel'
  | 'cloneAdaptNotesOptional'
  | 'cloneAnalyzeSite'
  | 'cloneBackToWizard'
  | 'cloneAnalyzing'
  | 'answerReviewIntro'
  | 'answerReviewReviewing'
  | 'answerReviewNoIssues'
  | 'answerReviewContinue'
  | 'answerReviewAccept'
  | 'answerReviewReject'
  | 'answerReviewAcceptAll'
  | 'answerReviewCurrent'
  | 'answerReviewSuggested'
  | 'answerReviewAiPartialNote'
  | 'answerReviewUnavailable'
  | 'answerReviewTryAgain'
  | 'featureConsentHint'
  | 'optionalExtrasTitle'
  | 'optionalExtrasHint'
  | 'optionalExtrasPickBelow'
  | 'optionalExtrasSkip'
  | 'optionalExtrasContinue'
  | 'imageErrorRetry'
  | 'imageErrorSkipLogo'
  | 'imageErrorSkipBanner'
  | 'imageErrorUploadLogo'
  | 'imageErrorUploadBanner'
  | 'logoUploadedChat'
  | 'bannerUploadedChat'
  | 'productPhotoUploadedChat'
  | 'useUploadedLogo'
  | 'useUploadedBanner'
  | 'brandImageProgressLogo'
  | 'brandImageProgressBanner'
  | 'brandImageProgressHint'
  | 'brandImageProgressStillWorking'
  | 'brandImageChatWorking'
  | 'brandImagePricingNoteFree'
  | 'brandImagePricingNotePaid'
  | 'imageUploadInvalidType'
  | 'accountPasswordFieldHint'
  | 'reviewSectionBusiness'
  | 'reviewSectionBrand'
  | 'reviewSectionPages'
  | 'reviewSectionLocation'
  | 'reviewSectionFeatures'
  | 'reviewTabBusiness'
  | 'reviewTabBrand'
  | 'reviewTabContact'
  | 'reviewTabAccount'
  | 'reviewAccountSectionLead'
  | 'reviewContactEmailHint'
  | 'reviewTabPages'
  | 'reviewTabProducts'
  | 'reviewTabFeatures'
  | 'reviewTabPlan'
  | 'reviewTabNeedsAttention'
  | 'reviewSave'
  | 'reviewSaved'
  | 'reviewShowPreview'
  | 'reviewHidePreview'
  | 'reviewClosePreview'
  | 'reviewLivePreview'
  | 'billingIntervalAria'
  | 'billingMonthly'
  | 'billingAnnual'
  | 'planCardSelectCta'
  | 'sendMessageAria'
  | 'readRepliesAloudAria'
  | 'themeToLight'
  | 'themeToDark'
  | 'previewLayoutSubtitle'
  | 'progressSectionWord'
  | 'progressStepWord'
  | 'paletteSwatchAria'
  | 'productDescriptionDraftRetail'
  | 'productDescriptionDraftService'
  | 'reviewPreviewDialogTitle'
  | 'reviewTabListLabel'
  | 'reviewSectionPrev'
  | 'reviewSectionNext'
  | 'reviewSectionJumpLabel'
  | 'reviewSectionPosition'
  | 'reviewLaunchPaymentsChecklist'
  | 'reviewApplySuggestion'
  | 'reviewPageTitle'
  | 'reviewHeroHeading'
  | 'reviewPageIntro'
  | 'reviewPageAbout'
  | 'reviewPageContact'
  | 'reviewPageShop'
  | 'reviewProductsEmpty'
  | 'reviewIdealCustomers'
  | 'reviewTone'
  | 'reviewUnique'
  | 'reviewServiceArea'
  | 'reviewHours'
  | 'reviewPrimaryCta'
  | 'reviewPhone'
  | 'featureStatusOn'
  | 'featureStatusOff'
  | 'featureStatusNotAsked'
  | 'productsSummary'
  | 'brandColoursTitle'
  | 'brandColoursFromLogo'
  | 'customColoursShow'
  | 'customColoursHide'
  | 'brandPrimaryLabel'
  | 'brandAccentLabel'
  | 'brandContrastPrefix'
  | 'brandContrastOk'
  | 'brandContrastLow'
  | 'brandContrastReadable'
  | 'useTheseColours'
  | 'brandColoursChosen'
  | 'changeColours'
  | 'undoColours'
  | 'continueToLogo'
  | 'layoutPickerTitle'
  | 'layoutHeaderLabel'
  | 'layoutFooterLabel'
  | 'useThisLayout'
  | 'layoutChosen'
  | 'changeLayout'
  | 'undoLayout'
  | 'continueToPages'
  | 'launchingTitle'
  | 'launchWorking'
  | 'launchStepAccount'
  | 'launchStepProvision'
  | 'launchStepSiteConfig'
  | 'launchStepDeploy'
  | 'launchStepBackend'
  | 'launchStepMerge'
  | 'launchStillDeploying'
  | 'launchWaitingVersion'
  | 'showTechnicalDetails'
  | 'hideTechnicalDetails'
  | 'brandFaviconNoLogo'
  | 'brandFaviconTitle'
  | 'brandFaviconHint'
  | 'brandFaviconLogoLabel'
  | 'brandFaviconTabLabel';

export const ONBOARDING_UI_KEYS: UiKey[] = [
  'startOver',
  'startOverConfirm',
  'startOverHint',
  'resetMySite',
  'resetExplain',
  'resetConfirmDialog',
  'resetPendingMessage',
  'resetRemoveProducts',
  'shiftEnterNewLine',
  'reviewTitle',
  'reviewSubtitle',
  'reviewPlanCurrentLabel',
  'reviewPlanPaidNote',
  'ownerEmail',
  'ownerPassword',
  'companyName',
  'contactEmail',
  'whatYouSell',
  'address',
  'brandColor',
  'layout',
  'launch',
  'launchWrongAccount',
  'launchSignOut',
  'launchOwnerSignInRequired',
  'backToChat',
  'jumpReview',
  'collectedDetails',
  'assistantTitle',
  'assistantTitleMobile',
  'assistantSubtitle',
  'inputPlaceholder',
  'placeholderOwnerEmail',
  'placeholderCompanyName',
  'placeholderContextAnswer',
  'placeholderAddressStreet',
  'placeholderAddressSuburb',
  'placeholderAddressCity',
  'placeholderAddressPostal',
  'placeholderContactEmail',
  'placeholderContactPhone',
  'placeholderSocialUrl',
  'placeholderProductName',
  'placeholderProductPrice',
  'placeholderProductDescription',
  'placeholderProductStock',
  'placeholderProductPhoto',
  'placeholderPageContent',
  'placeholderCustomDomain',
  'placeholderCalcomBookingUrl',
  'placeholderNewsFreeText',
  'placeholderBrandHex',
  'moreLanguagesNeedAi',
  'choosePlanPrompt',
  'choosePlanInvalid',
  'planCardSelectCta',
  'planChangedMessage',
  'planUpgradeNeeded',
  'planSwitchTo',
  'planUpgradeStay',
  'planCheckoutTitle',
  'planCheckoutYocoHint',
  'planCheckoutPayButton',
  'planCheckoutNeedAccount',
  'planUpgradeProductHint',
  'changePlanButton',
  'accountEmailPrompt',
  'accountFirstNamePrompt',
  'accountFirstNameInvalid',
  'accountLastNamePrompt',
  'accountLastNameInvalid',
  'accountPasswordPrompt',
  'socialOrEnterEmail',
  'socialContinueWith',
  'socialConfirmPrompt',
  'socialConfirmProviderLine',
  'socialConfirmNameLine',
  'socialConfirmEmailLine',
  'socialConfirmMissingSurnameNote',
  'socialConfirmYesContinue',
  'socialConfirmEditDetails',
  'socialAuthExpired',
  'socialAuthFailed',
  'passwordFieldPlaceholder',
  'savePassword',
  'passwordSaved',
  'bannerResolutionNote',
  'micUnavailableTooltip',
  'micRecordNoTranscribe',
  'voiceListeningLabel',
  'voiceListeningStop',
  'ownerEmailTypePrompt',
  'ownerEmailExampleTap',
  'ownerEmailInvalid',
  'onboardingStaleQuickReply',
  'ownerEmailAlreadyRegisteredChat',
  'ownerEmailMyAccount',
  'ownerEmailUseDifferent',
  'ownerEmailRecheckRequired',
  'contactPhoneInvalid',
  'socialUrlInvalid',
  'companyNameTypePrompt',
  'businessTypeTypePrompt',
  'brandColorTypePrompt',
  'logoDescribePrompt',
  'logoDescribeAsk',
  'logoDescribeSkipOption',
  'logoDescribeBusinessNameOption',
  'logoDescribeExistingNotesPrefix',
  'bannerDescribePrompt',
  'bannerDescribeAsk',
  'bannerDescribeUseSuggestionOption',
  'bannerDescribeSkipOption',
  'bannerDescribeSuggestionPrefix',
  'bannerDescribeExistingNotesPrefix',
  'typeYourAnswer',
  'quickOptionsHint',
  'addressIntroPrompt',
  'addressStreetPrompt',
  'addressSuburbPrompt',
  'addressCityPrompt',
  'addressPostalPrompt',
  'contactIntroPrompt',
  'contactTypeDetailsPrompt',
  'contactEmailPrompt',
  'contactPhonePrompt',
  'contactSkipOption',
  'useOwnerEmailContact',
  'useGmailIntentLabel',
  'typeCompanyNameIntentLabel',
  'socialFacebookIntent',
  'socialInstagramIntent',
  'socialSkipOption',
  'socialUrlPrompt',
  'productsIntroPrompt',
  'productsIntroServicesPrompt',
  'productsNamePrompt',
  'productsNameServicesPrompt',
  'productsPricePrompt',
  'productsDescriptionPrompt',
  'productsDescriptionConfirmPrompt',
  'productsCategoryPrompt',
  'productsPhotoPrompt',
  'productsUploadPhoto',
  'productsStockPrompt',
  'productsAfterItemPrompt',
  'productsAddLater',
  'productsDoneAdding',
  'productsAddAnother',
  'productsUseDraftDescription',
  'checkMyAnswers',
  'answerReviewIntro',
  'answerReviewReviewing',
  'answerReviewNoIssues',
  'answerReviewContinue',
  'answerReviewAccept',
  'answerReviewReject',
  'answerReviewAcceptAll',
  'answerReviewCurrent',
  'answerReviewSuggested',
  'answerReviewAiPartialNote',
  'answerReviewUnavailable',
  'answerReviewTryAgain',
  'featureConsentHint',
  'optionalExtrasTitle',
  'optionalExtrasHint',
  'optionalExtrasPickBelow',
  'optionalExtrasSkip',
  'optionalExtrasContinue',
  'imageErrorRetry',
  'imageErrorSkipLogo',
  'imageErrorSkipBanner',
  'imageErrorUploadLogo',
  'imageErrorUploadBanner',
  'logoUploadedChat',
  'bannerUploadedChat',
  'productPhotoUploadedChat',
  'useUploadedLogo',
  'useUploadedBanner',
  'brandImageProgressLogo',
  'brandImageProgressBanner',
  'brandImageProgressHint',
  'brandImageProgressStillWorking',
  'brandImageChatWorking',
  'brandImagePricingNoteFree',
  'brandImagePricingNotePaid',
  'imageUploadInvalidType',
  'accountPasswordFieldHint',
  'reviewSectionBusiness',
  'reviewSectionBrand',
  'reviewSectionPages',
  'reviewSectionLocation',
  'reviewSectionFeatures',
  'reviewTabBusiness',
  'reviewTabBrand',
  'reviewTabContact',
  'reviewTabAccount',
  'reviewAccountSectionLead',
  'reviewContactEmailHint',
  'reviewTabPages',
  'reviewTabProducts',
  'reviewTabFeatures',
  'reviewTabPlan',
  'reviewTabNeedsAttention',
  'reviewSave',
  'reviewSaved',
  'reviewShowPreview',
  'reviewHidePreview',
  'reviewClosePreview',
  'reviewLivePreview',
  'reviewPreviewDialogTitle',
  'reviewTabListLabel',
  'reviewSectionPrev',
  'reviewSectionNext',
  'reviewSectionJumpLabel',
  'reviewSectionPosition',
  'reviewLaunchPaymentsChecklist',
  'reviewApplySuggestion',
  'reviewPageTitle',
  'reviewHeroHeading',
  'reviewPageIntro',
  'reviewPageAbout',
  'reviewPageContact',
  'reviewPageShop',
  'reviewProductsEmpty',
  'reviewIdealCustomers',
  'reviewTone',
  'reviewUnique',
  'reviewServiceArea',
  'reviewHours',
  'reviewPrimaryCta',
  'reviewPhone',
  'featureStatusOn',
  'featureStatusOff',
  'featureStatusNotAsked',
  'productsSummary',
  'brandColoursTitle',
  'brandColoursFromLogo',
  'customColoursShow',
  'customColoursHide',
  'brandPrimaryLabel',
  'brandAccentLabel',
  'brandContrastPrefix',
  'brandContrastOk',
  'brandContrastLow',
  'brandContrastReadable',
  'useTheseColours',
  'brandColoursChosen',
  'changeColours',
  'undoColours',
  'continueToLogo',
  'layoutPickerTitle',
  'layoutHeaderLabel',
  'layoutFooterLabel',
  'useThisLayout',
  'layoutChosen',
  'changeLayout',
  'undoLayout',
  'continueToPages',
  'launchingTitle',
  'launchWorking',
  'launchStepAccount',
  'launchStepProvision',
  'launchStepSiteConfig',
  'launchStepDeploy',
  'launchStepBackend',
  'launchStepMerge',
  'launchStillDeploying',
  'launchWaitingVersion',
  'showTechnicalDetails',
  'hideTechnicalDetails',
  'brandFaviconNoLogo',
  'brandFaviconTitle',
  'brandFaviconHint',
  'brandFaviconLogoLabel',
  'brandFaviconTabLabel',
];

export const ONBOARDING_UI_EN: Record<UiKey, string> = {
  startOver: 'Start over',
  startOverConfirm: 'Start over? This clears your answers so far.',
  startOverHint: 'Clears setup chat only — not your launched site.',
  resetMySite: 'Reset my site',
  resetExplain:
    'Once-off R{fee} fee. Rebuilds your site design and setup chat from scratch. Your account, company, plan, and domain stay as they are.',
  resetConfirmDialog:
    'Reset your site for R{fee} once-off? We will rebuild setup from scratch. Your account, company, plan, and domain are kept.',
  resetPendingMessage: "Reset requested — we'll confirm payment and reset your site.",
  resetRemoveProducts: 'Also remove my products',
  shiftEnterNewLine: 'Shift+Enter for a new line',
  reviewTitle: 'Final review',
  reviewSubtitle: 'Edit anything before we publish. Your answers are saved as you typed them.',
  reviewPlanCurrentLabel: 'Selected plan: {plan}',
  reviewPlanPaidNote: 'Plan payment completed.',
  ownerEmail: 'Owner account email',
  ownerPassword: 'Owner password',
  companyName: 'Company name',
  contactEmail: 'Contact email',
  whatYouSell: 'What you sell',
  address: 'Address',
  brandColor: 'Brand colour',
  layout: 'Layout',
  launch: 'Launch my site',
  launchWrongAccount:
    "You're signed in as a different account. Sign out to launch this site as its owner.",
  launchSignOut: 'Sign out',
  launchOwnerSignInRequired:
    'This site already exists. Sign in as the site owner to publish your changes.',
  backToChat: 'Back to chat',
  jumpReview: 'Jump to review',
  collectedDetails: 'Collected details',
  assistantTitle: 'Site setup assistant',
  assistantTitleMobile: 'Site setup',
  assistantSubtitle: 'Answer one question at a time — I will reply in your chosen language.',
  inputPlaceholder: 'Type your answer…',
  placeholderOwnerEmail: 'you@yourbusiness.co.za',
  placeholderCompanyName: 'Your company name',
  placeholderContextAnswer: 'Your answer…',
  placeholderAddressStreet: 'Street and number',
  placeholderAddressSuburb: 'Suburb',
  placeholderAddressCity: 'City or town',
  placeholderAddressPostal: 'Postal code',
  placeholderContactEmail: 'customers@yourbusiness.co.za',
  placeholderContactPhone: '0XX XXX XXXX',
  placeholderSocialUrl: 'https://…',
  placeholderProductName: 'Product or service name',
  placeholderProductPrice: '199.00',
  placeholderProductDescription: 'Describe it in a few sentences…',
  placeholderProductStock: 'Optional stock or variants',
  placeholderProductPhoto: 'Paste image URL or skip below',
  placeholderPageContent: 'Heading | intro | call to action',
  placeholderCustomDomain: 'www.yourbusiness.co.za',
  placeholderCalcomBookingUrl: 'https://cal.com/yourname/30min',
  placeholderNewsFreeText: 'Your answer…',
  placeholderBrandHex: '#4F46E5',
  quickOptionsHint: 'Tap an option or type below',
  ownerEmailTypePrompt: 'Great — type the email address you want for your owner account.',
  ownerEmailExampleTap:
    'That button is just an example. Type the real email address you want to use.',
  ownerEmailInvalid:
    "That doesn't look like an email address. Use your address with @ and a domain (e.g. you@yourbusiness.co.za).",
  onboardingStaleQuickReply:
    'That button was from an earlier step. Use the options for this step below, or type your answer.',
  ownerEmailAlreadyRegisteredChat:
    'That email is already on 3Pillars. If it is yours, continue to enter your password. Otherwise choose a different email.',
  ownerEmailMyAccount: 'This is my account, enter password',
  ownerEmailUseDifferent: 'Use a different email',
  ownerEmailRecheckRequired:
    'We need to verify that email again — wait a moment, then send it once more.',
  contactPhoneInvalid:
    "That doesn't look like a South African phone number. Use a 10-digit number starting with 0, or start with +27.",
  socialUrlInvalid:
    "That doesn't look like a web link. Paste a full URL starting with https://.",
  companyNameTypePrompt: 'What is your company or shop name? Type it below.',
  businessTypeTypePrompt: 'Tell me what you sell or offer in your own words.',
  brandColorTypePrompt: 'Type a brand colour as hex, e.g. #4F46E5',
  logoDescribePrompt: 'Describe your logo briefly, or skip for now.',
  logoDescribeAsk:
    'Any ideas for your logo? Like a style, an icon, or letters to include. Type it in the chat, or tap Skip.',
  logoDescribeSkipOption: 'Skip, surprise me',
  logoDescribeBusinessNameOption: 'Just use my business name',
  logoDescribeExistingNotesPrefix: 'Your last notes:',
  bannerDescribePrompt: 'What should your homepage banner show?',
  bannerDescribeAsk:
    'What should your homepage banner show or say? Describe the mood, imagery, and any headline or offer (a short phrase is fine).',
  bannerDescribeUseSuggestionOption: 'Use suggested brief',
  bannerDescribeSkipOption: 'Use suggestion only',
  bannerDescribeSuggestionPrefix: 'Suggested starting point:',
  bannerDescribeExistingNotesPrefix: 'Your last brief:',
  typeYourAnswer: 'Type your answer below.',
  addressIntroPrompt:
    'Where are you based? Type your street, suburb, city, and postal code in one message — or tap Online only if you have no street address.',
  addressStreetPrompt: 'What is your street address?',
  addressSuburbPrompt: 'Which suburb? (Tap Skip if not needed)',
  addressCityPrompt: 'Which city or town?',
  addressPostalPrompt: 'What is the postal code? (Tap Skip if not needed)',
  contactIntroPrompt:
    'What contact email and phone should customers see? Type them below (one or both).',
  contactTypeDetailsPrompt: 'Type the contact email and/or phone number customers should see.',
  contactEmailPrompt: 'What contact email should customers see?',
  contactPhonePrompt: 'What phone number should customers see?',
  contactSkipOption: 'Skip',
  useOwnerEmailContact: 'Use owner email',
  useGmailIntentLabel: 'Use a Gmail I check daily',
  typeCompanyNameIntentLabel: 'Type my company name',
  socialSkipOption: 'Skip for now',
  socialFacebookIntent: 'Add Facebook link',
  socialInstagramIntent: 'Add Instagram link',
  socialUrlPrompt: 'Paste the full link (starting with https://).',
  productsIntroPrompt:
    "Add what you sell to your shop. Type a product name below, or tap I'll add products later.",
  productsIntroServicesPrompt:
    "Add a service or booking to your site. Type the service name below, or tap I'll add products later.",
  productsNamePrompt: 'What is this product called?',
  productsNameServicesPrompt: 'What is this service or package called?',
  productsPricePrompt: 'What is the price in ZAR (numbers only, e.g. 199 or 199.50)?',
  productsDescriptionPrompt: 'Describe it in your own words (a few sentences).',
  productsDescriptionConfirmPrompt:
    'Here is a draft description based only on what you typed. Edit in chat or tap Use this description.',
  productsCategoryPrompt:
    'Which category should this go in? Type a name (we create it if needed) or tap Skip.',
  productsPhotoPrompt:
    'Optional product photo: tap Upload photo, paste an https image link, or tap Skip.',
  productsUploadPhoto: 'Upload product photo',
  productsStockPrompt:
    'Optional: note stock quantity or variants (e.g. Size S/M/L), or tap Skip.',
  productsAfterItemPrompt: 'Product saved. Add another product or finish setup.',
  productsAddLater: "I'll add products later",
  productsDoneAdding: 'Done adding products',
  productsAddAnother: 'Add another product',
  productsUseDraftDescription: 'Use this description',
  moreLanguagesNeedAi:
    'More languages work fully when AI_API_KEY is set (e.g. free Google Gemini). Continuing in English for now.',
  choosePlanPrompt: 'First, pick the plan that fits you today.',
  choosePlanInvalid: 'Tap one of the plan cards above to continue.',
  planChangedMessage: 'Plan updated to {plan}.',
  planUpgradeNeeded:
    '{feature} needs the {requiredPlan} plan. You are on {currentPlan} right now.',
  planSwitchTo: 'Switch to {plan}',
  planUpgradeStay: 'Keep my current plan',
  planCheckoutTitle: 'Pay for {plan} with Yoco card checkout',
  planCheckoutYocoHint:
    'You will complete payment on Yoco’s secure checkout. When payment succeeds we apply {plan} to your account.',
  planCheckoutPayButton: 'Pay with Yoco',
  planCheckoutNeedAccount:
    'Save your owner email and password in the Account tab before paying.',
  planUpgradeProductHint: 'Upgrade your plan to add more products, or finish adding products later.',
  changePlanButton: 'Change plan',
  accountEmailPrompt: 'What email should we use for your owner account?',
  socialOrEnterEmail: 'or enter your email',
  socialContinueWith: 'Continue with {provider}',
  socialConfirmPrompt: 'Is this right?',
  socialConfirmProviderLine: 'Signed in with {provider}',
  socialConfirmNameLine: 'Name: {name}',
  socialConfirmEmailLine: 'Email: {email}',
  socialConfirmMissingSurnameNote: 'We did not get a surname from {provider} — you can add it on the next step.',
  socialConfirmYesContinue: 'Yes, continue',
  socialConfirmEditDetails: 'Edit details',
  socialAuthExpired: 'Your social sign-in expired. Please sign in with your provider again.',
  socialAuthFailed: 'Social sign-in failed. Try again or enter your email below.',
  accountFirstNamePrompt: 'What is your first name? (e.g. Alex)',
  accountFirstNameInvalid: 'Enter your first name (no numbers or email addresses).',
  accountLastNamePrompt: 'And what is your surname? (e.g. Johnson)',
  accountLastNameInvalid: 'Enter your surname (no numbers or email addresses).',
  accountPasswordPrompt: 'Choose a password below — it never appears in the chat history.',
  passwordFieldPlaceholder: 'Create a strong password',
  savePassword: 'Save password',
  passwordSaved: 'Password saved securely',
  bannerResolutionNote:
    'This banner is {actual} px. The site looks sharpest at {target} px or larger, so it may look soft on large or high-density screens.',
  micUnavailableTooltip:
    'Voice typing needs Chrome or Edge. You can still type your answer.',
  micRecordNoTranscribe:
    'Recorded audio, but this browser cannot transcribe speech. Please type your answer.',
  voiceListeningLabel: 'Listening… tap to stop',
  voiceListeningStop: 'Stop listening',
  checkMyAnswers: 'Check my answers',
  terminalStepCounter: '{section}/{sections} · {step}/{steps}',
  terminalPreviewOpen: 'Preview',
  terminalPreviewClose: 'Close',
  terminalPreviewTitle: 'Live preview',
  terminalChatOpen: 'Chat',
  terminalChatClose: 'Close',
  terminalLogTitle: 'Chat log',
  terminalBack: 'Back',
  terminalNext: 'Next',
  cloneSite: 'Clone a site',
  clonePanelDescription:
    'Paste any public website URL to crawl key pages and extract content, then launch a Cursor build that adapts it for your brand.',
  cloneCapturedSummaryTitle: 'Onboarding context included in the clone build',
  cloneWebsiteUrlLabel: 'Website URL',
  cloneUrlHintPublic: 'Public http:// or https:// only.',
  cloneAdaptNotesLabel: 'Adaptation notes',
  cloneAdaptNotesOptional: '(optional)',
  cloneAnalyzeSite: 'Analyze site',
  cloneBackToWizard: 'Back to chat wizard',
  cloneAnalyzing: 'Crawling pages and analyzing the site…',
  answerReviewIntro:
    'We suggest fixes only — nothing changes until you accept them. This uses the same free setup AI as onboarding chat (not your monthly owner AI edits).',
  answerReviewReviewing: 'Reviewing your answers…',
  answerReviewNoIssues: 'No issues found — you can continue to review.',
  answerReviewContinue: 'Continue to review',
  answerReviewAccept: 'Accept',
  answerReviewReject: 'Reject',
  answerReviewAcceptAll: 'Accept all',
  answerReviewCurrent: 'Current',
  answerReviewSuggested: 'Suggested',
  answerReviewAiPartialNote:
    'Automated checks are shown below. Extra AI suggestions could not run — you can still continue.',
  answerReviewUnavailable:
    'We could not run the answer check right now. You can try again.',
  answerReviewTryAgain: 'Try again',
  featureConsentHint: 'Yes turns it on. No or Skip leaves it off.',
  optionalExtrasTitle: 'Optional extras for your site',
  optionalExtrasHint: 'Pick only what you want — nothing turns on unless you select it.',
  optionalExtrasPickBelow: 'Use the checklist below. Skip leaves everything off.',
  optionalExtrasSkip: 'Skip for now',
  optionalExtrasContinue: 'Save my choices',
  imageErrorRetry: 'Retry',
  brandImageProgressLogo:
    'Generating your logos — this can take up to a minute, please wait…',
  brandImageProgressBanner:
    'Generating your homepage banner — this can take up to a minute, please wait…',
  brandImageProgressHint: 'Keep this tab open while we work.',
  brandImageProgressStillWorking: 'Still working — almost there…',
  brandImageChatWorking: 'Generating images…',
  brandImagePricingNoteFree:
    'Your first logo and first homepage banner are included — this run does not use a monthly AI edit.',
  brandImagePricingNotePaid:
    'This regeneration uses one of your monthly AI edits. Need more? Compare plans or buy credit packs anytime.',
  imageUploadInvalidType: 'Please choose a JPEG, PNG, GIF, or WebP image.',
  imageErrorSkipLogo: 'Skip logo for now',
  imageErrorSkipBanner: 'Skip banner for now',
  imageErrorUploadLogo: 'Upload my logo',
  imageErrorUploadBanner: 'Upload my banner',
  logoUploadedChat: 'Logo uploaded',
  bannerUploadedChat: 'Banner uploaded',
  productPhotoUploadedChat: 'Product photo uploaded',
  useUploadedLogo: 'Use this logo',
  useUploadedBanner: 'Use this banner',
  accountPasswordFieldHint: 'Use the secure password field below (not the chat box).',
  reviewSectionBusiness: 'Business',
  reviewSectionBrand: 'Brand',
  reviewSectionPages: 'Pages',
  reviewSectionLocation: 'Location & contact',
  reviewSectionFeatures: 'Feature choices',
  reviewTabBusiness: 'Business',
  reviewTabBrand: 'Brand',
  reviewTabContact: 'Contact',
  reviewTabAccount: 'Account',
  reviewAccountSectionLead:
    'Your 3Pillars owner login — used only to register and manage this site. Customers never see this password.',
  reviewContactEmailHint: 'Shown to customers on your site. This is not your owner login email.',
  reviewTabPages: 'Pages',
  reviewTabProducts: 'Products',
  reviewTabFeatures: 'Features',
  reviewTabPlan: 'Plan',
  reviewTabNeedsAttention: 'Needs attention',
  reviewSave: 'Save',
  reviewSaved: 'Saved',
  reviewShowPreview: 'Show preview',
  reviewHidePreview: 'Hide preview',
  reviewClosePreview: 'Close preview',
  reviewLivePreview: 'Live preview',
  billingIntervalAria: 'Billing interval',
  billingMonthly: 'Monthly',
  billingAnnual: 'Annual (2 months free)',
  planCardSelectCta: 'Select',
  sendMessageAria: 'Send message',
  readRepliesAloudAria: 'Read replies aloud',
  themeToLight: 'Switch to light mode',
  themeToDark: 'Switch to dark mode',
  previewLayoutSubtitle: '{layout} · header & footer applied',
  progressSectionWord: 'Section',
  progressStepWord: 'Step',
  paletteSwatchAria: 'Colour palette: {name}',
  productDescriptionDraftRetail:
    'Optional starting point for {product}: materials, sizing, or what is in the box ({topic}).',
  productDescriptionDraftService:
    "Optional starting point for {product}: what's included, duration, and how customers book ({topic}).",
  reviewPreviewDialogTitle: 'Site preview',
  reviewTabListLabel: 'Review sections',
  reviewSectionPrev: 'Previous section',
  reviewSectionNext: 'Next section',
  reviewSectionJumpLabel: 'Jump to section',
  reviewSectionPosition: '{index} / {total} · {section}',
  reviewLaunchPaymentsChecklist:
    'Online payments ({providers}): create and verify your own Yoco merchant account and add gateway keys after launch. Until keys are set, customers checkout via WhatsApp or email — not card.',
  reviewApplySuggestion: 'Apply suggestion',
  reviewPageTitle: 'Page title',
  reviewHeroHeading: 'Header',
  reviewPageIntro: 'Description',
  reviewPageAbout: 'About page',
  reviewPageContact: 'Contact page',
  reviewPageShop: 'Products page',
  reviewProductsEmpty: 'No products yet — you can add them later or go back to chat.',
  reviewIdealCustomers: 'Ideal customers',
  reviewTone: 'Tone of voice',
  reviewUnique: 'What makes you unique',
  reviewServiceArea: 'Service area',
  reviewHours: 'Hours',
  reviewPrimaryCta: 'Main call to action',
  reviewPhone: 'Phone',
  featureStatusOn: 'On',
  featureStatusOff: 'Off',
  featureStatusNotAsked: 'Not asked',
  productsSummary: 'Products',
  brandColoursTitle: 'Brand colours',
  brandColoursFromLogo: 'From your logo',
  customColoursShow: 'Custom colours',
  customColoursHide: 'Hide custom colours',
  brandPrimaryLabel: 'Primary',
  brandAccentLabel: 'Accent',
  brandContrastPrefix: 'Contrast on white:',
  brandContrastOk: '(OK)',
  brandContrastLow: '(low)',
  brandContrastReadable: 'Easy to read',
  useTheseColours: 'Use these colours',
  brandColoursChosen: 'Chosen colours',
  changeColours: 'Change',
  undoColours: 'Undo',
  continueToLogo: 'Continue to logo',
  layoutPickerTitle: 'Homepage layout',
  layoutHeaderLabel: 'Header',
  layoutFooterLabel: 'Footer',
  useThisLayout: 'Use this layout',
  layoutChosen: 'Chosen layout',
  changeLayout: 'Change',
  undoLayout: 'Undo',
  continueToPages: 'Continue to page content',
  launchingTitle: 'Launching your site',
  launchWorking: 'Working…',
  launchStepAccount: 'Account setup',
  launchStepProvision: 'Registering company & products',
  launchStepSiteConfig: 'Committing site-config.json',
  launchStepDeploy: 'Waiting for Vercel deploy',
  launchStepBackend: 'Backend setup',
  launchStepMerge: 'Merge to main',
  launchStillDeploying:
    'Your site is still deploying. Refresh this page in a minute to continue.',
  launchWaitingVersion: 'Waiting for deploy version {version}…',
  showTechnicalDetails: 'Show technical details',
  hideTechnicalDetails: 'Hide technical details',
  brandFaviconNoLogo: 'Add a logo in chat before launch to get a site favicon.',
  brandFaviconTitle: 'Logo & browser tab icon',
  brandFaviconHint:
    'We generate a favicon from your logo for browser tabs and home-screen shortcuts.',
  brandFaviconLogoLabel: 'Logo',
  brandFaviconTabLabel: 'Tab icon',
};

const en = ONBOARDING_UI_EN;

const af: Record<UiKey, string> = {
  startOver: 'Begin voor',
  startOverConfirm: 'Begin voor? Dit vee jou antwoorde tot dusver uit.',
  startOverHint: 'Vee net die opstel-klets uit — nie \'n gepubliseerde werf nie.',
  resetMySite: 'Herstel my werf',
  resetExplain:
    'R{fee} eensmalig. Bou jou werf-ontwerp en opstel-klets van voor af. Rekening, maatskappy, plan en domein bly.',
  resetConfirmDialog:
    'Herstel jou werf vir R{fee} eensmalig? Ons begin die opstel van voor af. Rekening, maatskappy, plan en domein bly.',
  resetPendingMessage: 'Herstel aangevra — ons bevestig betaling en herstel jou werf.',
  resetRemoveProducts: 'Verwyder ook my produkte',
  shiftEnterNewLine: 'Shift+Enter vir \'n nuwe reël',
  reviewTitle: 'Laaste hersiening',
  reviewSubtitle: 'Wysig enige iets voor ons publiseer. Jou antwoorde word gestoor soos jy dit getik het.',
  reviewPlanCurrentLabel: 'Geselekteerde plan: {plan}',
  reviewPlanPaidNote: 'Planbetaling voltooi.',
  ownerEmail: 'Eienaars e-pos',
  ownerPassword: 'Eienaars wagwoord',
  companyName: 'Maatskappy naam',
  contactEmail: 'Kontak e-pos',
  whatYouSell: 'Wat jy verkoop',
  address: 'Adres',
  brandColor: 'Handelsmerk kleur',
  layout: 'Uitleg',
  launch: 'Begin my werf',
  launchWrongAccount:
    'Jy is as ’n ander rekening aangemeld. Meld af om hierdie werf as die eienaar te begin.',
  launchSignOut: 'Meld af',
  launchOwnerSignInRequired:
    'Hierdie werf bestaan reeds. Meld as die werfeienaar aan om jou veranderinge te publiseer.',
  backToChat: 'Terug na klets',
  jumpReview: 'Gaan na hersiening',
  collectedDetails: 'Versamelde besonderhede',
  assistantTitle: 'Werf-opstel assistent',
  assistantTitleMobile: 'Werf-opstel',
  assistantSubtitle: 'Beantwoord een vraag op \'n slag — ek antwoord in Afrikaans.',
  inputPlaceholder: 'Tik jou antwoord…',
  placeholderOwnerEmail: 'jy@joubesigheid.co.za',
  placeholderCompanyName: 'Jou maatskappy se naam',
  placeholderContextAnswer: 'Jou antwoord…',
  placeholderAddressStreet: 'Straat en nommer',
  placeholderAddressSuburb: 'Voorstad',
  placeholderAddressCity: 'Stad of dorp',
  placeholderAddressPostal: 'Poskode',
  placeholderContactEmail: 'kliënte@joubesigheid.co.za',
  placeholderContactPhone: '0XX XXX XXXX',
  placeholderSocialUrl: 'https://…',
  placeholderProductName: 'Produk- of diensnaam',
  placeholderProductPrice: '199.00',
  placeholderProductDescription: 'Beskryf dit in \'n paar sinne…',
  placeholderProductStock: 'Opsioneel voorraad of variante',
  placeholderProductPhoto: 'Plak beeld-URL of slaan hieronder oor',
  placeholderPageContent: 'Opskrif | inleiding | oproep tot aksie',
  placeholderCustomDomain: 'www.joubesigheid.co.za',
  placeholderCalcomBookingUrl: 'https://cal.com/jounaam/30min',
  placeholderNewsFreeText: 'Jou antwoord…',
  placeholderBrandHex: '#4F46E5',
  choosePlanPrompt: 'Kies eers die plan wat vir jou vandag pas.',
  choosePlanInvalid: 'Tik op een van die plan-kaarte hierbo om voort te gaan.',
  planChangedMessage: 'Plan opgedateer na {plan}.',
  planUpgradeNeeded:
    '{feature} benodig die {requiredPlan}-plan. Jy is tans op {currentPlan}.',
  planSwitchTo: 'Wissel na {plan}',
  planUpgradeStay: 'Behou my huidige plan',
  planCheckoutTitle: 'Betaal vir {plan} met Yoco-kaartcheckout',
  planCheckoutYocoHint:
    'Jy voltooi betaling op Yoco se veilige checkout. By sukses pas ons {plan} op jou rekening toe.',
  planCheckoutPayButton: 'Betaal met Yoco',
  planCheckoutNeedAccount:
    'Stoor eers jou eienaars-e-pos en wagwoord op die Rekening-oortjie voor betaling.',
  planUpgradeProductHint:
    'Gradeer jou plan op om meer produkte by te voeg, of maak later klaar met produkte.',
  changePlanButton: 'Verander plan',
  accountEmailPrompt: 'Watter e-pos vir jou eienaarsrekening?',
  socialOrEnterEmail: 'of tik jou e-pos',
  socialContinueWith: 'Gaan voort met {provider}',
  socialConfirmPrompt: 'Is dit reg?',
  socialConfirmProviderLine: 'Aangemeld met {provider}',
  socialConfirmNameLine: 'Naam: {name}',
  socialConfirmEmailLine: 'E-pos: {email}',
  socialConfirmMissingSurnameNote: 'Ons het geen van van {provider} gekry nie — jy kan dit op die volgende stap byvoeg.',
  socialConfirmYesContinue: 'Ja, gaan voort',
  socialConfirmEditDetails: 'Wysig besonderhede',
  socialAuthExpired: 'Jou sosiale aanmelding het verval. Meld weer met jou verskaffer aan.',
  socialAuthFailed: 'Sosiale aanmelding het misluk. Probeer weer of tik jou e-pos hieronder.',
  accountFirstNamePrompt: 'Wat is jou voornaam? (bv. Alex)',
  accountFirstNameInvalid: 'Voer jou voornaam in (geen syfers of e-posadresse nie).',
  accountLastNamePrompt: 'En wat is jou van? (bv. Johnson)',
  accountLastNameInvalid: 'Voer jou van in (geen syfers of e-posadresse nie).',
  accountPasswordPrompt: 'Kies \'n wagwoord hieronder — dit verskyn nie in die kletsgeskiedenis nie.',
  passwordFieldPlaceholder: 'Skep \'n sterk wagwoord',
  savePassword: 'Stoor wagwoord',
  passwordSaved: 'Wagwoord veilig gestoor',
  bannerResolutionNote:
    'Hierdie banier is {actual} px. Die webwerf lyk die skerpste by {target} px of groter, so dit kan sag lyk op groot of hoë-digtheid skerms.',
  quickOptionsHint: 'Tik \'n opsie of tik hieronder',
  ownerEmailTypePrompt: 'Mooi — tik die e-posadres vir jou eienaarsrekening.',
  ownerEmailExampleTap:
    'Daardie knoppie is net \'n voorbeeld. Tik die regte e-posadres wat jy wil gebruik.',
  ownerEmailInvalid:
    'Dit lyk nie soos \'n e-posadres nie. Gebruik jou adres met @ en \'n domein (bv. jy@joubesigheid.co.za).',
  onboardingStaleQuickReply:
    'Daardie knoppie was van \'n vroeëre stap. Gebruik die opsies vir hierdie stap hieronder, of tik jou antwoord.',
  ownerEmailAlreadyRegisteredChat:
    'Daardie e-pos is reeds op 3Pillars. As dit joune is, gaan voort om jou wagwoord in te voer. Anders kies \'n ander e-pos.',
  ownerEmailMyAccount: 'Dit is my rekening, voer wagwoord in',
  ownerEmailUseDifferent: 'Gebruik \'n ander e-pos',
  ownerEmailRecheckRequired:
    'Ons moet daardie e-pos weer verifieer — wag \'n oomblik en stuur dit weer.',
  contactPhoneInvalid:
    'Dit lyk nie soos \'n SA-foonnommer nie. Gebruik 10 syfers wat met 0 begin, of begin met +27.',
  socialUrlInvalid:
    'Dit lyk nie soos \'n webskakel nie. Plak \'n volledige URL wat met https:// begin.',
  companyNameTypePrompt: 'Wat is jou maatskappy- of winkelnaam? Tik dit hieronder.',
  businessTypeTypePrompt: 'Vertel in jou eie woorde wat jy verkoop of aanbied.',
  brandColorTypePrompt: 'Tik \'n handelsmerk kleur as hex, bv. #4F46E5',
  logoDescribePrompt: 'Beskryf jou logo kortliks, of slaan vir nou oor.',
  logoDescribeAsk:
    'Enige idees vir jou logo? Soos ’n styl, ikoon of letters om in te sluit. Tik dit, of tik Slaan oor.',
  logoDescribeSkipOption: 'Slaan oor, verras my',
  logoDescribeBusinessNameOption: 'Gebruik net my besigheidsnaam',
  logoDescribeExistingNotesPrefix: 'Jou vorige notas:',
  bannerDescribePrompt: 'Wat moet jou tuisblad-banier wys?',
  bannerDescribeAsk:
    'Wat moet jou tuisblad-banier wys of sê? Beskryf die bui, beelde en enige opskrif of aanbod.',
  bannerDescribeUseSuggestionOption: 'Gebruik voorgestelde brief',
  bannerDescribeSkipOption: 'Gebruik net voorstel',
  bannerDescribeSuggestionPrefix: 'Voorgestelde vertrekpunt:',
  bannerDescribeExistingNotesPrefix: 'Jou vorige brief:',
  typeYourAnswer: 'Tik jou antwoord hieronder.',
  addressIntroPrompt:
    'Waar is jy geleë? Tik straat, voorstad, stad en poskode in een boodskap — of tik Slegs aanlyn as jy geen straatadres het nie.',
  addressStreetPrompt: 'Wat is jou straatadres?',
  addressSuburbPrompt: 'Watter voorstad? (Tik Slaan oor indien nie nodig nie)',
  addressCityPrompt: 'Watter stad of dorp?',
  addressPostalPrompt: 'Wat is die poskode? (Tik Slaan oor indien nie nodig nie)',
  contactIntroPrompt:
    'Watter kontak-e-pos en foon moet kliënte sien? Tik dit hieronder (een of albei).',
  contactTypeDetailsPrompt: 'Tik die kontak-e-pos en/of foonnommer wat kliënte moet sien.',
  contactEmailPrompt: 'Watter kontak-e-pos moet kliënte sien?',
  contactPhonePrompt: 'Watter foonnommer moet kliënte sien?',
  contactSkipOption: 'Slaan oor',
  useOwnerEmailContact: 'Gebruik eienaars-e-pos',
  useGmailIntentLabel: 'Gebruik \'n Gmail wat ek daagliks lees',
  typeCompanyNameIntentLabel: 'Tik my maatskappy se naam',
  socialSkipOption: 'Slaan vir nou oor',
  socialFacebookIntent: 'Voeg Facebook-skakel by',
  socialInstagramIntent: 'Voeg Instagram-skakel by',
  socialUrlPrompt: 'Plak die volledige skakel (begin met https://).',
  productsIntroPrompt:
    'Voeg by wat jy verkoop by jou winkel. Tik \'n produknaam, of tik Ek sal later produkte byvoeg.',
  productsIntroServicesPrompt:
    'Voeg \'n diens of bespreking by jou werf. Tik die diensnaam, of tik Ek sal later produkte byvoeg.',
  productsNamePrompt: 'Wat word hierdie produk genoem?',
  productsNameServicesPrompt: 'Wat word hierdie diens of pakket genoem?',
  productsPricePrompt: 'Wat is die prys in ZAR (slegs syfers, bv. 199 of 199.50)?',
  productsDescriptionPrompt: 'Beskryf dit in jou eie woorde (\'n paar sinne).',
  productsDescriptionConfirmPrompt:
    'Hier is \'n konsep gebaseer op wat jy getik het. Wysig in die klets of tik Gebruik hierdie beskrywing.',
  productsCategoryPrompt:
    'In watter kategorie moet dit wees? Tik \'n naam (ons skep dit indien nodig) of tik Slaan oor.',
  productsPhotoPrompt:
    'Opsionele produkfoto: tik Laai foto op, plak \'n https-skakel, of tik Slaan oor.',
  productsUploadPhoto: 'Laai produk-foto op',
  productsStockPrompt:
    'Opsioneel: noem voorraad of variante (bv. Groottes S/M/L), of tik Slaan oor.',
  productsAfterItemPrompt: 'Produk gestoor. Voeg nog een by of voltooi opstel.',
  productsAddLater: 'Ek sal later produkte byvoeg',
  productsDoneAdding: 'Klaar met produkte byvoeg',
  productsAddAnother: 'Voeg nog \'n produk by',
  productsUseDraftDescription: 'Gebruik hierdie beskrywing',
  moreLanguagesNeedAi:
    'Meer tale werk volledig wanneer AI_API_KEY gestel is (bv. gratis Google Gemini). Kies Engels, Afrikaans, isiZulu of isiXhosa, of stel AI op vir ander tale.',
  micUnavailableTooltip:
    'Stemtik benodig Chrome of Edge. Jy kan steeds jou antwoord tik.',
  micRecordNoTranscribe:
    'Klank is opgeneem, maar hierdie blaaier kan nie spraak transkribeer nie. Tik asseblief jou antwoord.',
  voiceListeningLabel: 'Luister… tik om te stop',
  voiceListeningStop: 'Stop luister',
  checkMyAnswers: 'Gaan jou antwoorde na',
  terminalStepCounter: '{section}/{sections} · {step}/{steps}',
  terminalPreviewOpen: 'Voorskou',
  terminalPreviewClose: 'Maak toe',
  terminalPreviewTitle: 'Lewendige voorskou',
  terminalChatOpen: 'Klets',
  terminalChatClose: 'Maak toe',
  terminalLogTitle: 'Kletslog',
  terminalBack: 'Terug',
  terminalNext: 'Volgende',
  cloneSite: 'Kloon ’n werf',
  clonePanelDescription:
    'Plak enige publieke werf-URL om sleutelbladsye te besoek en inhoud te onttrek, en begin dan ’n Cursor-bou wat dit vir jou handelsmerk aanpas.',
  cloneCapturedSummaryTitle: 'Opstelling-konteks ingesluit by die kloon-bou',
  cloneWebsiteUrlLabel: 'Werf-URL',
  cloneUrlHintPublic: 'Slegs publieke http:// of https://.',
  cloneAdaptNotesLabel: 'Aanpassingsnotas',
  cloneAdaptNotesOptional: '(opsioneel)',
  cloneAnalyzeSite: 'Ontleed werf',
  cloneBackToWizard: 'Terug na klets-wizard',
  cloneAnalyzing: 'Besoek bladsye en ontleed die werf…',
  answerReviewIntro:
    'Ons stel slegs regstellings voor — niks verander totdat jy aanvaar nie. Dieselfde gratis opstel-KI as die klets (nie jou maandelikse eienaars-KI-redigeringe nie).',
  answerReviewReviewing: 'Jou antwoorde word nagegaan…',
  answerReviewNoIssues: 'Geen probleme gevind nie — jy kan voortgaan na hersiening.',
  answerReviewContinue: 'Gaan voort na hersiening',
  answerReviewAccept: 'Aanvaar',
  answerReviewReject: 'Verwerp',
  answerReviewAcceptAll: 'Aanvaar alles',
  answerReviewCurrent: 'Huidige',
  answerReviewSuggested: 'Voorgestelde',
  answerReviewAiPartialNote:
    'Outomatiese kontroles word hieronder gewys. Ekstra KI-voorstelle kon nie loop nie — jy kan steeds voortgaan.',
  answerReviewUnavailable:
    'Ons kon nie nou die antwoord-nagaan loop nie. Probeer weer.',
  answerReviewTryAgain: 'Probeer weer',
  featureConsentHint: 'Ja skakel dit aan. Nee of Slaan oor laat dit af.',
  optionalExtrasTitle: 'Opsionele ekstras vir jou werf',
  optionalExtrasHint: 'Kies net wat jy wil — niks skakel aan tensy jy dit kies nie.',
  optionalExtrasPickBelow: 'Gebruik die kontrolelys hieronder. Slaan oor laat alles af.',
  optionalExtrasSkip: 'Slaan vir eers oor',
  optionalExtrasContinue: 'Stoor my keuses',
  imageErrorRetry: 'Probeer weer',
  brandImageProgressLogo:
    'Genereer jou logo’s — dit kan tot ’n minuut neem, wag asseblief…',
  brandImageProgressBanner:
    'Genereer jou tuisblad-banier — dit kan tot ’n minuut neem, wag asseblief…',
  brandImageProgressHint: 'Hou hierdie oortjie oop terwyl ons werk.',
  brandImageProgressStillWorking: 'Nog besig — amper klaar…',
  brandImageChatWorking: 'Genereer beelde…',
  brandImagePricingNoteFree:
    'Jou eerste logo en eerste tuisblad-banier is ingesluit — hierdie run gebruik nie ’n maandelikse KI-wysiging nie.',
  brandImagePricingNotePaid:
    'Hierdie hergenereer gebruik een van jou maandelikse KI-wysigings. Meer nodig? Vergelyk planne of koop kredietpakkette.',
  imageUploadInvalidType: "Kies 'n JPEG-, PNG-, GIF- of WebP-beeld.",
  imageErrorSkipLogo: 'Slaan logo vir eers oor',
  imageErrorSkipBanner: 'Slaan banier vir eers oor',
  imageErrorUploadLogo: 'Laai my logo op',
  imageErrorUploadBanner: 'Laai my banier op',
  logoUploadedChat: 'Logo opgelaai',
  bannerUploadedChat: 'Banier opgelaai',
  productPhotoUploadedChat: 'Produkfoto opgelaai',
  useUploadedLogo: 'Gebruik hierdie logo',
  useUploadedBanner: 'Gebruik hierdie banier',
  accountPasswordFieldHint: 'Gebruik die veilige wagwoordveld hieronder (nie die kletskassie nie).',
  reviewSectionBusiness: 'Besigheid',
  reviewSectionBrand: 'Handelsmerk',
  reviewSectionPages: 'Bladsye',
  reviewSectionLocation: 'Ligging & kontak',
  reviewSectionFeatures: 'Kenmerk-keuses',
  reviewTabBusiness: 'Besigheid',
  reviewTabBrand: 'Handelsmerk',
  reviewTabContact: 'Kontak',
  reviewTabAccount: 'Rekening',
  reviewAccountSectionLead:
    'Jou 3Pillars-eienaarsaanmelding — net om hierdie webwerf te registreer en te bestuur. Kliënte sien nie hierdie wagwoord nie.',
  reviewContactEmailHint: 'Wat kliënte op jou werf sien. Dit is nie jou eienaars-e-pos nie.',
  reviewTabPages: 'Bladsye',
  reviewTabProducts: 'Produkte',
  reviewTabFeatures: 'Kenmerke',
  reviewTabPlan: 'Plan',
  reviewTabNeedsAttention: 'Benodig aandag',
  reviewSave: 'Stoor',
  reviewSaved: 'Gestoor',
  reviewShowPreview: 'Wys voorskou',
  reviewHidePreview: 'Versteek voorskou',
  reviewClosePreview: 'Maak voorskou toe',
  reviewLivePreview: 'Lewendige voorskou',
  billingIntervalAria: 'Faktuur-interval',
  billingMonthly: 'Maandeliks',
  billingAnnual: 'Jaarliks (2 maande gratis)',
  planCardSelectCta: 'Kies',
  sendMessageAria: 'Stuur boodskap',
  readRepliesAloudAria: 'Lees antwoorde hardop',
  themeToLight: 'Skakel oor na ligte modus',
  themeToDark: 'Skakel oor na donker modus',
  previewLayoutSubtitle: '{layout} · kop- en voetskrif toegepas',
  progressSectionWord: 'Afdeling',
  progressStepWord: 'Stap',
  paletteSwatchAria: 'Kleurtema: {name}',
  productDescriptionDraftRetail:
    'Opsionele vertrekpunt vir {product}: materiale, groottes of wat in die boks is ({topic}).',
  productDescriptionDraftService:
    'Opsionele vertrekpunt vir {product}: wat ingesluit is, duur en hoe klante bespreek ({topic}).',
  reviewPreviewDialogTitle: 'Werfvoorskou',
  reviewTabListLabel: 'Hersiening-afdelings',
  reviewSectionPrev: 'Vorige afdeling',
  reviewSectionNext: 'Volgende afdeling',
  reviewSectionJumpLabel: 'Spring na afdeling',
  reviewSectionPosition: '{index} / {total} · {section}',
  reviewLaunchPaymentsChecklist:
    'Aanlyn betalings ({providers}): skep en verifieer jou eie Yoco-handelaarsrekening en voeg sleutels na lansering by. Tot dan checkout via WhatsApp of e-pos.',
  reviewApplySuggestion: 'Pas voorstel toe',
  reviewPageTitle: 'Bladtitel',
  reviewHeroHeading: 'Opskrif',
  reviewPageIntro: 'Beskrywing',
  reviewPageAbout: 'Oor-ons-bladsy',
  reviewPageContact: 'Kontakbladsy',
  reviewPageShop: 'Produkte-bladsy',
  reviewProductsEmpty: 'Nog geen produkte nie — voeg later by of gaan terug na klets.',
  reviewIdealCustomers: 'Ideale kliënte',
  reviewTone: 'Toon van stem',
  reviewUnique: 'Wat maak jou uniek',
  reviewServiceArea: 'Diensgebied',
  reviewHours: 'Ure',
  reviewPrimaryCta: 'Hoof aksie',
  reviewPhone: 'Foon',
  featureStatusOn: 'Aan',
  featureStatusOff: 'Af',
  featureStatusNotAsked: 'Nie gevra nie',
  productsSummary: 'Produkte',
  brandColoursTitle: 'Handelsmerk-kleure',
  brandColoursFromLogo: 'Van jou logo',
  customColoursShow: 'Pasgemaakte kleure',
  customColoursHide: 'Versteek pasgemaakte kleure',
  brandPrimaryLabel: 'Primêr',
  brandAccentLabel: 'Aksent',
  brandContrastPrefix: 'Kontras op wit:',
  brandContrastOk: '(OK)',
  brandContrastLow: '(laag)',
  brandContrastReadable: 'Maklik om te lees',
  useTheseColours: 'Gebruik hierdie kleure',
  brandColoursChosen: 'Gekose kleure',
  changeColours: 'Verander',
  undoColours: 'Ontdoen',
  continueToLogo: 'Gaan voort na logo',
  layoutPickerTitle: 'Tuisblad-uitleg',
  layoutHeaderLabel: 'Kop',
  layoutFooterLabel: 'Voetskrif',
  useThisLayout: 'Gebruik hierdie uitleg',
  layoutChosen: 'Gekose uitleg',
  changeLayout: 'Verander',
  undoLayout: 'Ontdoen',
  continueToPages: 'Gaan voort na bladsy-inhoud',
  // needs native speaker review
  launchingTitle: 'Besig om jou werf te lanseer',
  launchWorking: 'Besig…',
  launchStepAccount: 'Rekening-opstelling',
  launchStepProvision: 'Registreer maatskappy en produkte',
  launchStepSiteConfig: 'Publiseer site-config.json',
  launchStepDeploy: 'Wag vir Vercel-ontplooiing',
  launchStepBackend: 'Agtergrond-opstelling',
  launchStepMerge: 'Voeg saam met main',
  launchStillDeploying:
    'Jou werf word nog ontplooi. Herlaai hierdie bladsy oor \'n minuut om voort te gaan.',
  launchWaitingVersion: 'Wag vir ontplooi-weergawe {version}…',
  showTechnicalDetails: 'Wys tegniese besonderhede',
  hideTechnicalDetails: 'Versteek tegniese besonderhede',
  brandFaviconNoLogo: 'Voeg \'n logo in klets by voor lansering om \'n werf-favikon te kry.',
  brandFaviconTitle: 'Logo en blaaier-oortjie-ikoon',
  brandFaviconHint:
    'Ons genereer \'n favikon uit jou logo vir blaaier-oortjies en tuisskerm-kortpaaie.',
  brandFaviconLogoLabel: 'Logo',
  brandFaviconTabLabel: 'Oortjie-ikoon',
};

const zu: Record<UiKey, string> = {
  startOver: 'Qala phansi',
  startOverConfirm: 'Qala phansi? Lokhu kususa izimpendulo zakho ezivele zikhona.',
  startOverHint: 'Kususa ingxoxo yokusetha kuphela — hhayi isayithi esishicilelwe.',
  resetMySite: 'Setha kabusha isayithi yami',
  resetExplain:
    'Imali eyodwa engu-R{fee}. Sakha kabusha ukuklama nokusetha kwengxoxo. I-akhawunti, inkampani, iphlan nomkhondo kuyahlala.',
  resetConfirmDialog:
    'Setha kabusha isayithi ngama-R{fee} eyodwa? Siqala ukusetha kabusha. I-akhawunti, inkampani, iphlan nomkhondo kuyahlala.',
  resetPendingMessage: 'Ukusetha kabusha kuceliwe — sizoqinisekisa inkokhelo nokusetha kabusha.',
  resetRemoveProducts: 'Susa nemikhiqizo yami',
  shiftEnterNewLine: 'Shift+Enter umugqa omusha',
  reviewTitle: 'Ukubuyekeza kokugcina',
  reviewSubtitle: 'Hlela ngaphambi kokushicilela. Izimpendulo zakho zigcinwa njengoba uzithayiphile.',
  reviewPlanCurrentLabel: 'Uhlelo olukhethiwe: {plan}',
  reviewPlanPaidNote: 'Inkokhelo yohlelo iqediwe.',
  ownerEmail: 'I-imeyili yomninimboni',
  ownerPassword: 'Iphasiwedi yomninimboni',
  companyName: 'Igama lenkampani',
  contactEmail: 'I-imeyili yokuxhumana',
  whatYouSell: 'Okuthengisayo',
  address: 'Ikheli',
  brandColor: 'Umbala womkhiqizo',
  layout: 'Ukuhlelwa',
  launch: 'Qalisa isayithi yami',
  launchWrongAccount:
    'Ungene ngemvume ye-akhawunti ehlukile. Phuma ukuze uqalise le sayithi njengomnikazi wayo.',
  launchSignOut: 'Phuma',
  launchOwnerSignInRequired:
    'Le sayithi isivele ikhona. Ngena njengomnikazi wesayithi ukuze ushintshe lokho okushicilelwe.',
  backToChat: 'Buyela ekuxoxeni',
  jumpReview: 'Yiya ekubuyekezeni',
  collectedDetails: 'Imininingwane eqoqiwe',
  assistantTitle: 'Umsizi wokwakha isayithi',
  assistantTitleMobile: 'Ukusetha isayithi',
  assistantSubtitle: 'Phendula umbuzo owodwa — ngizophendula ngesiZulu.',
  inputPlaceholder: 'Thayipha impendulo…',
  placeholderOwnerEmail: 'wena@ibhizinisi.co.za',
  placeholderCompanyName: 'Igama lenkampani yakho',
  placeholderContextAnswer: 'Impendulo yakho…',
  placeholderAddressStreet: 'Umgwaqo nenombolo',
  placeholderAddressSuburb: 'Isigodi',
  placeholderAddressCity: 'Idolobha noma idolobhana',
  placeholderAddressPostal: 'Ikhodi yeposi',
  placeholderContactEmail: 'amakhasimende@ibhizinisi.co.za',
  placeholderContactPhone: '0XX XXX XXXX',
  placeholderSocialUrl: 'https://…',
  placeholderProductName: 'Igama lomkhiqizo noma insizakalo',
  placeholderProductPrice: '199.00',
  placeholderProductDescription: 'Chaza ngemisho embalwa…',
  placeholderProductStock: 'Okungakhethwa — isitoko noma izinhlobo',
  placeholderProductPhoto: 'Namathisela i-URL yesithombe noma yeqa ngezansi',
  placeholderPageContent: 'Isihloko | isingeniso | isimemo',
  placeholderCustomDomain: 'www.ibhizinisi.co.za',
  placeholderCalcomBookingUrl: 'https://cal.com/igama-lakho/30min',
  placeholderNewsFreeText: 'Impendulo yakho…',
  placeholderBrandHex: '#4F46E5',
  choosePlanPrompt: 'Khetha kuqala uhlelo olukufanelekile namuhla.',
  choosePlanInvalid: 'Thepha ikhadi lehlelo elilodwa ngenhla ukuze uqhubeke.',
  planChangedMessage: 'Uhlelo lubuyekeziwe libe ngu-{plan}.',
  planUpgradeNeeded:
    '{feature} idinga uhlelo lwe-{requiredPlan}. Okwamanje useku-{currentPlan}.',
  planSwitchTo: 'Shintshela ku-{plan}',
  planUpgradeStay: 'Gcina uhlelo lwami lwamanje',
  planCheckoutTitle: 'Khokha i-{plan} nge-Yoco card checkout',
  planCheckoutYocoHint:
    'Uzokhokha ku-Yoco checkout evikelekile. Uma inkokhelo iphumelela sisebenzisa i-{plan} ku-akhawunti yakho.',
  planCheckoutPayButton: 'Khokha nge-Yoco',
  planCheckoutNeedAccount:
    'Gcina i-imeyili nephasiwedi yomnikazi ku-Account tab ngaphambi kokukhokha.',
  planUpgradeProductHint:
    'Thuthukisa uhlelo lwakho ukuze wengeze imikhiqizo eminingi, noma qeda kamuva.',
  changePlanButton: 'Shintsha uhlelo',
  accountEmailPrompt: 'Iliphi i-imeyili yomninimboni?',
  socialOrEnterEmail: 'noma faka i-imeyili yakho',
  socialContinueWith: 'Qhubeka nge-{provider}',
  socialConfirmPrompt: 'Ingabe kulungile?',
  socialConfirmProviderLine: 'Ungene nge-{provider}',
  socialConfirmNameLine: 'Igama: {name}',
  socialConfirmEmailLine: 'I-imeyili: {email}',
  socialConfirmMissingSurnameNote: 'Asitholanga isibongo ku-{provider} — ungakwengeza esinyathelweni esilandelayo.',
  socialConfirmYesContinue: 'Yebo, qhubeka',
  socialConfirmEditDetails: 'Hlela imininingwane',
  socialAuthExpired: 'Ukungena kwakho kwezokuxhumana kuphelelwe yisikhathi. Ngicela ungene futhi ngomhlinzeki wakho.',
  socialAuthFailed: 'Ukungena kwezokuxhumana kuhlulekile. Zama futhi noma faka i-imeyili yakho ngezansi.',
  accountFirstNamePrompt: 'Yini igama lakho lokuqala? (isb. Alex)',
  accountFirstNameInvalid: 'Faka igama lakho lokuqala (ngaphandle kwezinombolo noma amakheli e-imeyili).',
  accountLastNamePrompt: 'Futhi yini isibongo sakho? (isb. Johnson)',
  accountLastNameInvalid: 'Faka isibongo sakho (ngaphandle kwezinombolo noma amakheli e-imeyili).',
  accountPasswordPrompt: 'Khetha iphasiwedi ngezansi — ayibonakali kumlolongo wencoko.',
  passwordFieldPlaceholder: 'Dala iphasiwedi eqinile',
  savePassword: 'Londoloza iphasiwedi',
  passwordSaved: 'Iphasiwedi ilondoloziwe',
  bannerResolutionNote:
    'Lesi bhanela singu-{actual} px. Isayithi libukeka licace kakhulu ku-{target} px noma ngaphezulu, ngakho lingabukeka lithambile ezikrinini ezinkulu noma ezinobuningi obuphezulu bamaphikseli.',
  quickOptionsHint: 'Thepha inketho noma thayipha ngezansi',
  ownerEmailTypePrompt: 'Kuhle — thayipha ikheli le-imeyili oyifunayo lomninimboni.',
  ownerEmailExampleTap:
    'Lelo qhuba ayisibonelo kuphela. Thayipha ikheli le-imeyili elinyani oyifunayo.',
  ownerEmailInvalid:
    'Akubonakali njenge-imeyili. Sebenzisa ikheli lakho eline-@ nedomeyni (isb. wena@ibhizinisi.co.za).',
  onboardingStaleQuickReply:
    'Lelo qhosha lalinye inqanaba elidlulileyo. Sebenzisa izinketho zolu nyango engezansi, okanye thayipha impendulo yakho.',
  ownerEmailAlreadyRegisteredChat:
    'Le imeyili isivele iku-3Pillars. Uma ingeyakho, qhubeka ufake iphasiwedi yakho. Ngaphandle kwalokho khetha enye imeyili.',
  ownerEmailMyAccount: 'Lena i-akhawunti yami, faka iphasiwedi',
  ownerEmailUseDifferent: 'Sebenzisa enye imeyili',
  ownerEmailRecheckRequired:
    'Kudingeka siqinisekise le imeyili futhi — linda isikhashana, bese uyithumela futhi.',
  contactPhoneInvalid:
    'Akubonakali njengenombolo yefoni eNingizimu Afrika. Sebenzisa izinombolo eziyi-10 eziqala ngo-0, noma uqale ngo-+27.',
  socialUrlInvalid:
    'Akubonakali njengesixhumanisi sewebhu. Namathisela i-URL ephelele eqala ngo-https://.',
  companyNameTypePrompt: 'Liyini igama lenkampani noma esitolo sakho? Thayipha ngezansi.',
  businessTypeTypePrompt: 'Ngitshele ngamagama akho okuthengisayo noma okunikezayo.',
  brandColorTypePrompt: 'Thayipha umbala wemkhiqizo njenge-hex, isb. #4F46E5',
  logoDescribePrompt: 'Chaza ilogo ngokufushane, noma yeqa okwamanje.',
  logoDescribeAsk:
    'Noma imibono yethombo le-logo? Isitayela, isithonjana, noma izinhlamvu ongazifaka. Thayipha, noma thepha Yeqa.',
  logoDescribeSkipOption: 'Yeqa, ngimangele',
  logoDescribeBusinessNameOption: 'Sebenzisa igama lebhizinisi lami kuphela',
  logoDescribeExistingNotesPrefix: 'Amanothi akho okokugcina:',
  bannerDescribePrompt: 'Ibhanera lekhasi eliyinhloko kufanele ibonise ini?',
  bannerDescribeAsk:
    'Ibhanera lekhasi eliyinhloko kufanele libonise ini noma lithini? Chaza umoya, izithombe, noma isihloko esifushane.',
  bannerDescribeUseSuggestionOption: 'Sebenzisa isiphakamiso',
  bannerDescribeSkipOption: 'Sebenzisa kuphela isiphakamiso',
  bannerDescribeSuggestionPrefix: 'Isiphakamiso sokuqala:',
  bannerDescribeExistingNotesPrefix: 'Incazelo yakho yokugcina:',
  typeYourAnswer: 'Thayipha impendulo yakho ngezansi.',
  addressIntroPrompt:
    'Uhlala kuphi? Thayipha umgwaqo, isigodi, idolophu nekhodi yeposi kwisinye umlayezo — noma thayipha Ku-inthanethi kuphela uma ungenayo ikheli lomgwaqo.',
  addressStreetPrompt: 'Yikuphi ikheli lakho lomgwaqo?',
  addressSuburbPrompt: 'Liphi isigodi sakho? (Thinta Yeqa uma kungadingeki)',
  addressCityPrompt: 'Iyiphi idolophu noma idolobha?',
  addressPostalPrompt: 'Iyini ikhodi yeposi? (Thinta Yeqa uma ingadingeki)',
  contactIntroPrompt:
    'Yimaphi i-imeyili ne/okanye ifoni okumele amakhasimende awabone? Thayipha ngezansi (okukodwa noma kokubili).',
  contactTypeDetailsPrompt: 'Thayipha i-imeyili yokuxhumana ne/okanye inombolo yefoni amakhasimende azobona.',
  contactEmailPrompt: 'Iyiphi i-imeyili yokuxhumana amakhasimende azoyibona?',
  contactPhonePrompt: 'Iyiphi inombolo yefoni amakhasimende azoyibona?',
  contactSkipOption: 'Yeqa',
  useOwnerEmailContact: 'Sebenzisa i-imeyili yomninimboni',
  useGmailIntentLabel: 'Sebenzisa i-Gmail ngiyibheka nsuku zonke',
  typeCompanyNameIntentLabel: 'Thayipha igama lenkampani yami',
  socialSkipOption: 'Yeqa okwamanje',
  socialFacebookIntent: 'Engeza isixhumanisi se-Facebook',
  socialInstagramIntent: 'Engeza isixhumanisi se-Instagram',
  socialUrlPrompt: 'Namathisela isixhumanisi esiphelele (siqala ngo-https://).',
  productsIntroPrompt:
    'Engeza okuthengisayo esitolo sakho. Thayipha igama lomkhiqizo, noma uthinte Ngizongeza imikhiqizo kamuva.',
  productsIntroServicesPrompt:
    'Engeza isevisi noma ukubhuka kwisayithi lakho. Thayipha igama lesevisi, noma uthinte Ngizongeza imikhiqizo kamuva.',
  productsNamePrompt: 'Lubizwa ngani lo mkhiqizo?',
  productsNameServicesPrompt: 'Lubizwa ngani le sevisi noma iphekhi?',
  productsPricePrompt: 'Litsho malini nge-ZAR (izinombolo kuphela, isb. 199 noma 199.50)?',
  productsDescriptionPrompt: 'Chaza ngamagama akho (imisho embalwa).',
  productsDescriptionConfirmPrompt:
    'Nansi uhlaka olususelwe kuphela kuloko okuthayiphile. Hlela engxoxweni noma uthinte Sebenzisa le ncazelo.',
  productsCategoryPrompt:
    'Kusiphi isigaba lokufaka lokhu? Thayipha igama (sizodala uma kudingeka) noma uthinte Yeqa.',
  productsPhotoPrompt:
    'Isithombe somkhiqizo esingakhethwa: uthinte Layisha isithombe, unamathisele i-https, noma uthinte Yeqa.',
  productsUploadPhoto: 'Layisha isithombe somkhiqizo',
  productsStockPrompt:
    'Okungakhethwa: bhala inani lesitoko noma okuhlukile (isb. Usayizi S/M/L), noma uthinte Yeqa.',
  productsAfterItemPrompt: 'Umkhiqizo ulondoloziwe. Engeza omunye noma qeda ukusetha.',
  productsAddLater: 'Ngizongeza imikhiqizo kamuva',
  productsDoneAdding: 'Ngiphelile ukungeza imikhiqizo',
  productsAddAnother: 'Engeza omunye umkhiqizo',
  productsUseDraftDescription: 'Sebenzisa le ncazelo',
  moreLanguagesNeedAi:
    'Izilimi eziningi zisebenza ngokuphelele uma i-AI_API_KEY isethiwe (isb. i-Google Gemini yamahhala). Khetha ulimi olufakiwe noma sebenzisa i-AI yokuhumusha.',
  micUnavailableTooltip:
    'Ukuthayipha ngezwi kudinga i-Chrome noma i-Edge. Usengathayipha impendulo yakho.',
  micRecordNoTranscribe:
    'Sirekhode umsindo, kodwa lesesiphequluli asikwazi ukuguqula inkulumo. Sicela uthayiphe impendulo yakho.',
  voiceListeningLabel: 'Iyalalela… thepha ukuze umise',
  voiceListeningStop: 'Misa ukulalela',
  checkMyAnswers: 'Hlola izimpendulo zami',
  terminalStepCounter: '{section}/{sections} · {step}/{steps}',
  terminalPreviewOpen: 'Ukubuka',
  terminalPreviewClose: 'Vala',
  terminalPreviewTitle: 'Ukubuka bukhoma',
  terminalChatOpen: 'Ingxoxo',
  terminalChatClose: 'Vala',
  terminalLogTitle: 'Ilog yengxoxo',
  terminalBack: 'Emuva',
  terminalNext: 'Okulandelayo',
  cloneSite: 'Kopa isayithi',
  clonePanelDescription:
    'Namathisela noma iyiphi i-URL yewebhusayithi evulelekile ukuze uvakashele amakhasi abalulekile futhi ukhishwe okuqukethwe, bese uqala ukwakha kwe-Cursor okulungisa ibhrendi yakho.',
  cloneCapturedSummaryTitle: 'Umongo wokungena uhlanganiswe ekwakheni ikhophi',
  cloneWebsiteUrlLabel: 'I-URL yewebhusayithi',
  cloneUrlHintPublic: 'Kuphela i-http:// noma i-https:// evulelekile.',
  cloneAdaptNotesLabel: 'Amanothi okulungisa',
  cloneAdaptNotesOptional: '(uyazikhethela)',
  cloneAnalyzeSite: 'Hlaziya isayithi',
  cloneBackToWizard: 'Buyela emuva e-wizard yengxoxo',
  cloneAnalyzing: 'Kuvakashelwa amakhasi futhi kuhlaziywa isayithi…',
  answerReviewIntro:
    'Siphakamisa ukulungisa kuphela — akukho okushintsha size uvumele. I-AI yokusetha yamahhala efana nekuxoxa (hhayi ama-edits akho anyangeni).',
  answerReviewReviewing: 'Ihlola izimpendulo zakho…',
  answerReviewNoIssues: 'Akukho zinkinga — ungaqhubeka nokubuyekeza.',
  answerReviewContinue: 'Qhubeka nokubuyekeza',
  answerReviewAccept: 'Yamukela',
  answerReviewReject: 'Yenqaba',
  answerReviewAcceptAll: 'Yamukela konke',
  answerReviewCurrent: 'Okwamanje',
  answerReviewSuggested: 'Okuphakanyisiwe',
  answerReviewAiPartialNote:
    'Izihlolo ezenzakalelayo zivezwa ngezansi. Iziphakamiso ze-AI ezingeziwe azikwazanga ukusebenza — usengaqhubeka.',
  answerReviewUnavailable:
    'Asikwazanga ukuhlola izimpendulo manje. Zama futhi.',
  answerReviewTryAgain: 'Zama futhi',
  featureConsentHint: 'Yebo ivula. Cha noma Yeqa kuyishiya icishiwe.',
  optionalExtrasTitle: 'Izengezo ongazikhetha zesayithi lakho',
  optionalExtrasHint: 'Khetha kuphela okufunayo — akukho okuvulwayo ngaphandle kokuba ukukhethe.',
  optionalExtrasPickBelow: 'Sebenzisa uhlu lwezinketho ngezansi. Yeqa kushiya konke kucishiwe.',
  optionalExtrasSkip: 'Yeqa okwamanje',
  optionalExtrasContinue: 'Londoloza izinketho zami',
  imageErrorRetry: 'Zama futhi',
  brandImageProgressLogo:
    'Sikukhulula ama-logo akho — kungathatha umzuzu, sicela ulinde…',
  brandImageProgressBanner:
    'Sikukhulula ibhanera yekhasi lakho — kungathatha umzuzu, sicela ulinde…',
  brandImageProgressHint: 'Gcina leli thebhu livuliwe ngesikhathi sisebenza.',
  brandImageProgressStillWorking: 'Sisasebenza — cishe silile…',
  brandImageChatWorking: 'Sikhiqiza izithombe…',
  brandImagePricingNoteFree:
    'Ilogo lakho lokuqala kanye nebhanera yekhasi lokuqala zifakiwe — lesi sikhathi asisetshenzisi ukuhlela kwe-AI kwanyanga.',
  brandImagePricingNotePaid:
    'Lokhu kuphinda ukwenza kusebenzisa okukodwa kwama-edit akho e-AI anyanga zonke. Udinga okuningi? Qhathanisa izinhlelo noma uthenge amaphakethe ekhredithi.',
  imageUploadInvalidType: 'Khetha isithombe se-JPEG, PNG, GIF, noma WebP.',
  imageErrorSkipLogo: 'Yeqa ilogo okwamanje',
  imageErrorSkipBanner: 'Yeqa ibhanera okwamanje',
  imageErrorUploadLogo: 'Layisha ilogo yami',
  imageErrorUploadBanner: 'Layisha ibhanera yami',
  logoUploadedChat: 'Ilogo ilayishiwe',
  bannerUploadedChat: 'Ibhanera ilayishiwe',
  productPhotoUploadedChat: 'Isithombe somkhiqizo silayishiwe',
  useUploadedLogo: 'Sebenzisa le logo',
  useUploadedBanner: 'Sebenzisa le bhanera',
  accountPasswordFieldHint: 'Sebenzisa inkambu yephasiwedi evikelekile ngezansi (hhayi ibhokisi lengxoxo).',
  reviewSectionBusiness: 'Ibhizinisi',
  reviewSectionBrand: 'Ibhrendi',
  reviewSectionPages: 'Amakhasi',
  reviewSectionLocation: 'Indawo nokuxhumana',
  reviewSectionFeatures: 'Izinketho zezici',
  reviewTabBusiness: 'Ibhizinisi',
  reviewTabBrand: 'Uphawu',
  reviewTabContact: 'Oxhumana nabo',
  reviewTabAccount: 'I-akhawunti',
  reviewAccountSectionLead:
    'Ukungena kwakho njengomninimboni we-3Pillars — kusetshenziswa ukubhalisa nokuphatha le sayithi kuphela. Amakhasimende awaboni le phasiwedi.',
  reviewContactEmailHint: 'Okubonwa amakhasimende esayithini lakho. Akuyona i-imeyili yomninimboni.',
  reviewTabPages: 'Amakhasi',
  reviewTabProducts: 'Imikhiqizo',
  reviewTabFeatures: 'Izici',
  reviewTabPlan: 'Iplani',
  reviewTabNeedsAttention: 'Idinga ukunakwa',
  reviewSave: 'Londoloza',
  reviewSaved: 'Kulondoloziwe',
  reviewShowPreview: 'Bonisa ukubuka kuqala',
  reviewHidePreview: 'Fihla ukubuka kuqala',
  reviewClosePreview: 'Vala ukubuka kuqala',
  reviewLivePreview: 'Ukubuka kuqala bukhoma',
  billingIntervalAria: 'Isikhathi sebhili',
  billingMonthly: 'Nyanga zonke',
  billingAnnual: 'Ngonyaka (izinyanga ezimbili zamahhala)',
  planCardSelectCta: 'Khetha',
  sendMessageAria: 'Thumela umlayezo',
  readRepliesAloudAria: 'Funda izimpendulo ziphose',
  themeToLight: 'Shintshela kumodi ekhanyayo',
  themeToDark: 'Shintshela kumodi emnyama',
  previewLayoutSubtitle: '{layout} · iheda ne-footer zisetshenzisiwe',
  progressSectionWord: 'Isigaba',
  progressStepWord: 'Isinyathelo',
  paletteSwatchAria: 'Iphalethi yemibala: {name}',
  productDescriptionDraftRetail:
    'Indawo yokuqala ongakhetha kuyo ye-{product}: izinto, izinhluko, noma okusebhokisini ({topic}).',
  productDescriptionDraftService:
    'Indawo yokuqala ongakhetha kuyo ye-{product}: okufakiwe, isikhathi, nokubhuka kwamakhasimende ({topic}).',
  reviewPreviewDialogTitle: 'Ukubuka kwesayithi',
  reviewTabListLabel: 'Izingxenye zokubuyekeza',
  reviewSectionPrev: 'Isigaba sangaphambili',
  reviewSectionNext: 'Isigaba esilandelayo',
  reviewSectionJumpLabel: 'Yeqela kusigaba',
  reviewSectionPosition: '{index} / {total} · {section}',
  reviewLaunchPaymentsChecklist:
    'Izinkokhelo za ku-intanethi ({providers}): qamba i-akhawunti ye-Yoco bese wengeza izikhiye ngemuva kokuphuma. Kuze kube yilapho, i-checkout ihlala ku-WhatsApp/i-imeyili.',
  reviewApplySuggestion: 'Sebenzisa isiphakamiso',
  reviewPageTitle: 'Isihloko sekhasi',
  reviewHeroHeading: 'Isihloko',
  reviewPageIntro: 'Incazelo',
  reviewPageAbout: 'Ikhasi Mayelana',
  reviewPageContact: 'Ikhasi lokuxhumana',
  reviewPageShop: 'Ikhasi lemikhiqizo',
  reviewProductsEmpty: 'Ayikho imikhiqizo okwamanje — ungayengeza kamuva noma ubuyele ekuxoxeni.',
  reviewIdealCustomers: 'Amakhasimende afanele',
  reviewTone: 'Itoni lezwi',
  reviewUnique: 'Okwenza uhlukile',
  reviewServiceArea: 'Indawo yesevisi',
  reviewHours: 'Amahora',
  reviewPrimaryCta: 'Isenzo esiyinhloko',
  reviewPhone: 'Ifoni',
  featureStatusOn: 'Vuliwe',
  featureStatusOff: 'Valiwe',
  featureStatusNotAsked: 'Akubuzwanga',
  productsSummary: 'Imikhiqizo',
  brandColoursTitle: 'Imibala yebhrendi',
  brandColoursFromLogo: 'Kusuka kulo logo wakho',
  customColoursShow: 'Imibala yangokwezifiso',
  customColoursHide: 'Fihla imibala yangokwezifiso',
  brandPrimaryLabel: 'Eyisiqalo',
  brandAccentLabel: 'Igcizelela',
  brandContrastPrefix: 'Ukungqabana kubomvu:',
  brandContrastOk: '(KULUNGILE)',
  brandContrastLow: '(phansi)',
  brandContrastReadable: 'Kulula ukufunda',
  useTheseColours: 'Sebenzisa le mibala',
  brandColoursChosen: 'Imibala ekhethiwe',
  changeColours: 'Shintsha',
  undoColours: 'Buyisela',
  continueToLogo: 'Qhubeka ku-logo',
  layoutPickerTitle: 'Ukuhlelwa kwekhasi lasekhaya',
  layoutHeaderLabel: 'Inhloko',
  layoutFooterLabel: 'Umqulu',
  useThisLayout: 'Sebenzisa lokhu kuhlelwa',
  layoutChosen: 'Ukuhlelwa okukhethiwe',
  changeLayout: 'Shintsha',
  undoLayout: 'Buyisela',
  continueToPages: 'Qhubeka kokuqukethwe kwekhasi',
  // needs native speaker review
  launchingTitle: 'Siqala isayithi lakho',
  launchWorking: 'Sisebenza…',
  launchStepAccount: 'Ukusethwa kwe-akhawunti',
  launchStepProvision: 'Ukubhalisa inkampani nemikhiqizo',
  launchStepSiteConfig: 'Ukuthumela i-site-config.json',
  launchStepDeploy: 'Silinde ukuthunyelwa kwe-Vercel',
  launchStepBackend: 'Ukusethwa kwesinyathi',
  launchStepMerge: 'Hlanganisa ku-main',
  launchStillDeploying:
    'Isayithi lakho lisathunyelwa. Vuselela leli khasi ngomzuzu ukuze uqhubeke.',
  launchWaitingVersion: 'Silinde uhlobo lokuthumela {version}…',
  showTechnicalDetails: 'Bonisa imininingwane yobuchwepheshe',
  hideTechnicalDetails: 'Fihla imininingwane yobuchwepheshe',
  brandFaviconNoLogo: 'Engeza ilogo engxoxweni ngaphambi kokuqalisa ukuze uthole ifavicon yesayithi.',
  brandFaviconTitle: 'Ilogo ne-icon yethebhu yesiphequluli',
  brandFaviconHint:
    'Sikhiqiza ifavicon kusuka kulo logo wethebhu yesiphequluli nezinqamuleli zesikrini sasekhaya.',
  brandFaviconLogoLabel: 'Ilogo',
  brandFaviconTabLabel: 'Icon yethebhu',
};

const scriptedTables: Record<ScriptedChatLang, Record<UiKey, string>> = {
  en,
  af,
  zu,
  xh,
};

export function uiString(lang: string | undefined, key: UiKey): string {
  const code = (lang || 'en') as OnboardingLanguageCode;
  if (code === 'en') return en[key];
  if (isScriptedChatLang(code)) return scriptedTables[code][key];
  if (typeof console !== 'undefined') {
    console.warn(`[onboarding-ui] no static copy for ${code}.${key}`);
  }
  return en[key];
}

const LAUNCH_STEP_UI_KEY: Record<string, UiKey> = {
  'Account setup': 'launchStepAccount',
  'Backend setup': 'launchStepBackend',
  'Registering company & products': 'launchStepProvision',
  'Committing site-config.json': 'launchStepSiteConfig',
  'Commit site config': 'launchStepSiteConfig',
  'Merge to main': 'launchStepMerge',
  'Waiting for Vercel deploy': 'launchStepDeploy',
  'Vercel deploy': 'launchStepDeploy',
  'Working…': 'launchWorking',
};

/** Localize launch progress step labels returned in English from the server. */
export function launchStepLabel(lang: string | undefined, englishLabel: string): string {
  const trimmed = englishLabel.trim();
  const key = LAUNCH_STEP_UI_KEY[trimmed];
  if (key) return uiString(lang, key);
  if (/vercel/i.test(trimmed)) return uiString(lang, 'launchStepDeploy');
  return englishLabel;
}