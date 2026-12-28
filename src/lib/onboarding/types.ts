import type { AiPlanId } from '@/config/ai-allowances';
import type {
  FooterVariantId,
  HeaderVariantId,
  PageHeroContent,
  SitePageContent,
  StoreLayoutId,
} from '@/lib/site-config';

export type PageContentKey = keyof Pick<SitePageContent, 'about' | 'contact' | 'shop'>;

export type { PageHeroContent };

export type SiteMode = 'commerce' | 'news';

export type OnboardingPhase =
  | 'language'
  | 'choose_plan'
  | 'account_email'
  | 'social_confirm'
  | 'account_names'
  | 'account_password'
  | 'company_name'
  | 'what_you_sell'
  | 'business_context'
  | 'news_coverage'
  | 'news_sections'
  | 'news_editors'
  | 'payments_providers'
  | 'custom_domain_name'
  | 'calcom_booking_link'
  | 'address'
  | 'contact'
  | 'social'
  | 'brand_colors'
  | 'logo'
  | 'layout'
  | 'page_content'
  | 'products'
  | 'feature_consent'
  | 'optional_extras'
  | 'answer_review'
  | 'review'
  | 'open_chat'
  | 'complete';

export type AddressCollectField = 'street' | 'suburb' | 'city' | 'postal';

export interface OnboardingAddressParts {
  street?: string;
  suburb?: string;
  city?: string;
  postalCode?: string;
  onlineOnly?: boolean;
  suburbSkipped?: boolean;
  postalSkipped?: boolean;
}

export type ProductCollectStep =
  | 'intro'
  | 'name'
  | 'price'
  | 'description'
  | 'description_confirm'
  | 'category'
  | 'photo'
  | 'stock'
  | 'after_item';

export interface ProductDraftFields {
  name?: string;
  price?: string;
  description?: string;
  descriptionDraft?: string;
  ownerDescriptionInput?: string;
  imageDataUrl?: string;
  stockNote?: string;
  variantsNote?: string;
  categoryName?: string;
}

export interface DraftProduct {
  localId: string;
  name: string;
  description: string;
  price: string;
  categoryName?: string;
  imageDataUrl?: string;
  stockNote?: string;
  variantsNote?: string;
  confirmed: boolean;
}

export interface OnboardingSocialLinks {
  facebook?: string;
  instagram?: string;
  twitter?: string;
  linkedin?: string;
  tiktok?: string;
  website?: string;
}

export interface OnboardingState {
  phase: OnboardingPhase;
  chatLanguage?: string;
  chatLanguageCustom?: string;
  /** After user taps Other — waiting for a typed language name */
  awaitingLanguageName?: boolean;
  email?: string;
  /** Typed owner email held while user picks "my account" vs "different email". */
  pendingOwnerEmail?: string;
  /** User confirmed an already-registered owner email; launch should sign in. */
  ownerEmailUseExistingAccount?: boolean;
  ownerEmailRegistration?: {
    email: string;
    available: boolean;
    checkedAt: number;
  };
  contactPhoneRegistration?: {
    phone: string;
    available: boolean;
    checkedAt: number;
    lookupSupported: boolean;
  };
  password?: string;
  /** Password registration (default) vs passwordless social sign-in. */
  authMode?: 'password' | 'social';
  socialProfilePending?: boolean;
  socialAuthConfirmed?: boolean;
  /** User chose Edit details on social confirm — collect name/email without reverting to OAuth. */
  socialProfileEditMode?: boolean;
  socialEditPhase?: 'first_name' | 'last_name' | 'email';
  /** OAuth email at edit start; used to detect email change vs typo-fix. */
  socialEditOriginalEmail?: string;
  socialProvider?: string;
  socialProviderName?: string;
  socialEmailExists?: boolean;
  firstName?: string;
  lastName?: string;
  companyName?: string;
  tagline?: string;
  description?: string;
  whatYouSell?: string;
  targetCustomers?: string;
  toneOfVoice?: string;
  uniqueSellingPoints?: string;
  serviceArea?: string;
  openingHours?: string;
  primaryCta?: string;
  contextCollectField?: string;
  contextSkipped?: Partial<
    Record<
      'target_customers' | 'tone' | 'usp' | 'service_area' | 'hours' | 'social' | 'cta',
      boolean
    >
  >;
  siteMode?: SiteMode;
  newsCoverageAreas?: string;
  newsSectionsRaw?: string;
  newsEditorsRaw?: string;
  newsBreakingHeadline?: string;
  newsCoverageSkipped?: boolean;
  newsSectionsSkipped?: boolean;
  newsEditorsSkipped?: boolean;
  /** Yoco / PayFast preference — setup task only, not stored in chat as secrets */
  paymentProviderChoice?: 'yoco' | 'payfast' | 'both' | 'undecided';
  /** FQDN for custom_domain_dns admin task (Start plan). */
  requestedCustomDomain?: string;
  /** Parsed TLD from {@link requestedCustomDomain} (supported list only). */
  customDomainTld?: string;
  customDomainSupplierPriceZar?: number;
  customDomainMarkup?: number;
  /** Customer-facing yearly registration price (ZAR). */
  customDomainPriceZar?: number;
  /** Cal.com public booking link (embed URL) when calcom_bookings is enabled. */
  calcomBookingUrl?: string;
  /** In-progress optional extras multi-select (persisted before Continue). */
  optionalExtrasSelectedIds?: import('@/lib/commerce/feature-consent').FeatureConsentId[];
  addressLine?: string;
  addressParts?: OnboardingAddressParts;
  addressCollectField?: AddressCollectField;
  contactCollectField?: 'email' | 'phone';
  contactPhoneSkipped?: boolean;
  contactStepSkipped?: boolean;
  socialAwaitingLink?: 'facebook' | 'instagram';
  pricingIntroShown?: boolean;
  paidExtrasSelections?: {
    featureId: string;
    label: string;
    priceZarMonthly?: number;
    planId?: string;
  }[];
  brandingStep?:
    | 'logo_intro'
    | 'logo_describe'
    | 'logo_pick'
    | 'banner_intro'
    | 'banner_describe'
    | 'banner_pick';
  /** English logo ideas for AI generation (sanitized, max 300 chars). */
  logoGenerationNotes?: string;
  /** English banner brief for AI generation (sanitized, max 300 chars). */
  bannerGenerationNotes?: string;
  /** While on banner_describe after Regenerate — Skip uses suggested brief. */
  bannerDescribeRegenerate?: boolean;
  /** While on logo_describe after Regenerate — Skip keeps existing notes. */
  logoDescribeRegenerate?: boolean;
  /** Successful logo/banner generation jobs (first of each kind is free). */
  brandImageGenerationCompleted?: { logo?: boolean; banner?: boolean };
  /** Signed API thumbnail URLs — not inline base64. */
  generatedLogoCandidates?: string[];
  generatedBannerCandidates?: string[];
  brandImageCandidateSetId?: string;
  /** Set on server-sanitized drafts; full images stay in browser localStorage. */
  generatedLogoCandidatesCount?: number;
  generatedBannerCandidatesCount?: number;
  generatedLogoCandidatesStoredLocally?: boolean;
  generatedBannerCandidatesStoredLocally?: boolean;
  logoStoredLocally?: boolean;
  bannerStoredLocally?: boolean;
  bannerDataUrl?: string;
  pendingImageGeneration?: 'logo' | 'banner';
  /** Client or server stamp while POST/cursor job runs (for slow hints and timeout). */
  brandImageGenerationStartedAt?: number;
  brandImageCursorJob?: import('@/lib/server/onboarding-brand-image-cursor').OnboardingBrandImageCursorJob;
  imageGenerationError?: {
    kind: 'logo' | 'banner';
    code: import('@/lib/server/ai-image-errors').AiImageErrorCode;
    /** Sanitized technical details — only when server SHOW_DEBUG_ERRORS=true. */
    debug?: import('@/lib/onboarding/onboarding-debug-types').OnboardingClientDebugError;
  };
  contactEmail?: string;
  contactPhone?: string;
  social?: OnboardingSocialLinks;
  brandColor?: string;
  secondaryColor?: string;
  selectedPaletteId?: string;
  brandColorUndo?: { primary: string; accent: string; paletteId?: string };
  brandColorsConfirmed?: boolean;
  layoutUndo?: {
    layout: StoreLayoutId;
    headerVariant: HeaderVariantId;
    footerVariant: FooterVariantId;
  };
  layoutConfirmed?: boolean;
  pageContent?: SitePageContent;
  pageContentCollect?: PageContentKey;
  pageContentSkipped?: Partial<Record<PageContentKey, boolean>>;
  /** When set, the next chat line is optional notes before rule-based page copy. */
  pageContentWriteAwaitingKey?: PageContentKey;
  pageContentWriteNotes?: Partial<Record<PageContentKey, string>>;
  logoDataUrl?: string;
  layout?: StoreLayoutId;
  headerVariant?: HeaderVariantId;
  footerVariant?: FooterVariantId;
  layoutOptionsOffered?: StoreLayoutId[];
  products: DraftProduct[];
  productCollectStep?: ProductCollectStep;
  productDraft?: ProductDraftFields;
  productsSkipped?: boolean;
  aboutContent?: string;
  awaitingEmailVerification?: boolean;
  backendCompanyId?: string;
  backendCompanySlug?: string;
  accessToken?: string;
  refreshToken?: string;
  categoryId?: string;
  productRefs?: { id: string; slug: string }[];
  /** Owner Yes/No per feature — undefined means not asked yet; only `true` is acceptance. */
  featureConsent?: import('@/lib/commerce/feature-consent').FeatureConsentMap;
  /** Set after the multi-select optional extras step (replaces one-by-one feature_consent). */
  optionalExtrasCompleted?: boolean;
  billingPlanId?: AiPlanId;
  billingPlanInterval?: import('@/config/billing-checkout').BillingInterval;
  billingPlanCheckoutCompleted?: boolean;
  answerReview?: import('./onboarding-answer-review-types').AnswerReviewState;
}

export const emptyOnboardingState = (): OnboardingState => ({
  phase: 'language',
  products: [],
  layoutOptionsOffered: ['modern', 'classic', 'minimal', 'bold', 'grid', 'story'],
});

export type OnboardingPricingPlanCardPayload = {
  id: AiPlanId;
  title: string;
  lines: string[];
};

export type OnboardingChatImageKind = 'logo' | 'banner' | 'product';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
  /** References onboarding-image-attachments localStorage (never send base64 in content). */
  imageAttachmentId?: string;
  imageAttachmentKind?: OnboardingChatImageKind;
  /** Rich plan breakdown shown under this assistant bubble (after language pick). */
  embedPricingPlans?: boolean;
  /** When true, plan cards are selectable (first onboarding step). */
  pricingPlansSelectable?: boolean;
  pricingPlans?: OnboardingPricingPlanCardPayload[];
  pricingPlansLead?: string;
}