'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Globe, Loader2, Rocket, Save, X } from 'lucide-react';
import { onboardingOwnerPreviewContent } from '@/lib/onboarding/onboarding-owner-preview-content';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { OnboardingColorPicker } from '@/components/onboarding/onboarding-color-picker';
import { OnboardingLayoutPicker } from '@/components/onboarding/onboarding-layout-picker';
import { OnboardingSidebarPreview } from '@/components/onboarding/onboarding-sidebar-preview';
import { OnboardingBrandLogoReview } from '@/components/onboarding/onboarding-brand-logo-review';
import Link from 'next/link';
import { formatPaidExtrasSummary } from '@/lib/onboarding/onboarding-pricing';
import type { AiPlanId } from '@/config/ai-allowances';
import {
  FEATURE_CONSENT_UPGRADE_HREF,
  featureCatalogByPlanSections,
  featureConsentPlanSectionHeading,
  featureConsentRowCanToggle,
  featureConsentSiteModeLocked,
} from '@/lib/commerce/feature-consent';
import type { OnboardingState, PageContentKey } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import {
  featureConsentCommerceOnlyFeatureHint,
  featureConsentExplanation,
  featureConsentNewsPublisherSiteRequiredHint,
  featureConsentNewsSectionCommerceCopy,
  featureConsentNewsUpgradeLinkLabelLocalized,
} from '@/lib/i18n/feature-consent-copy';
import {
  canonicalizeOnboardingOption,
  localizeOnboardingOption,
} from '@/lib/i18n/onboarding-option-copy';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import type { StoreLayoutId } from '@/lib/site-config';
import { cn } from '@/lib/utils';
import { OnboardingDebugErrorToggle } from '@/components/onboarding/onboarding-debug-error-toggle';
import {
  REVIEW_TAB_ORDER,
  type ReviewTabId,
  proposalsForField,
  proposalsForTab,
  reviewTabIssueMap,
} from '@/lib/onboarding/onboarding-review-tabs';
import type { AnswerFixProposal } from '@/lib/onboarding/onboarding-answer-review-types';
import {
  launchPaymentsChecklistVisible,
  launchPaymentsProviderLabels,
} from '@/lib/onboarding/launch-payments-checklist';
import { applySingleAnswerFix } from '@/lib/onboarding/apply-answer-fix';
import {
  formatAnswerReviewProposalValue,
  isAcceptableAnswerFix,
} from '@/lib/onboarding/onboarding-answer-review-values';
import {
  reviewFieldElementId,
  type ReviewFocusTarget,
} from '@/lib/onboarding/onboarding-review-focus';
import { parseEmailInput, parseSaPhoneInput } from '@/lib/onboarding/onboarding-field-validation';
import { fetchOnboardingRegistrationAvailability } from '@/lib/onboarding/onboarding-registration-client';
import {
  contactPhoneRegistrationStamp,
  ownerEmailRegistrationStamp,
} from '@/lib/onboarding/onboarding-registration-tokens';
import { OnboardingPlanCheckoutCta } from '@/components/onboarding/onboarding-plan-checkout-cta';
import { formatPlanPriceLine, planPublicLabelLocalized } from '@/config/plan-display';
import { formatZarMoney } from '@/config/zar-format';
import { invalidateCompletedAnswerReview } from '@/lib/onboarding/invalidate-answer-review';
import '@/components/onboarding/onboarding-terminal.css';

const REVIEW_FIELD_CONTROL_CLASS = 'mt-1 text-base sm:text-sm';

const TAB_UI_KEY: Record<ReviewTabId, import('@/lib/i18n/onboarding-ui').UiKey> = {
  business: 'reviewTabBusiness',
  brand: 'reviewTabBrand',
  contact: 'reviewTabContact',
  account: 'reviewTabAccount',
  pages: 'reviewTabPages',
  products: 'reviewTabProducts',
  features: 'reviewTabFeatures',
  plan: 'reviewTabPlan',
};

function ReviewTabStrip({
  lang,
  visibleTabs,
  tab,
  onSelectTab,
  tabIssues,
  className,
}: {
  lang: string;
  visibleTabs: ReviewTabId[];
  tab: ReviewTabId;
  onSelectTab: (id: ReviewTabId) => void;
  tabIssues: Partial<Record<ReviewTabId, boolean>>;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex max-w-full min-w-0 flex-wrap gap-1 overflow-x-hidden max-[480px]:gap-1.5 lg:flex-nowrap lg:overflow-x-auto lg:overscroll-x-contain lg:[-ms-overflow-style:auto] lg:[scrollbar-width:thin]',
        className
      )}
      role="tablist"
      aria-label={uiString(lang, 'reviewTabListLabel')}
      data-testid="onboarding-review-tabs"
    >
      {visibleTabs.map((id) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={tab === id}
          onClick={() => onSelectTab(id)}
          data-testid={`onboarding-review-tab-${id}`}
          className={cn(
            'flex min-h-11 min-w-0 max-w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium [overflow-wrap:anywhere] transition-colors max-[400px]:text-xs sm:px-3',
            tab === id
              ? 'bg-[var(--accent)] text-[var(--background)]'
              : 'text-[var(--muted)] hover:bg-[var(--surface)]'
          )}
        >
          {uiString(lang, TAB_UI_KEY[id])}
          {tabIssues[id] && (
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                tab === id ? 'bg-amber-300' : 'bg-amber-500'
              )}
              aria-label={uiString(lang, 'reviewTabNeedsAttention')}
            />
          )}
        </button>
      ))}
    </div>
  );
}

function ReviewMobileSectionNav({
  lang,
  visibleTabs,
  tab,
  tabIssues,
  onSelectTab,
}: {
  lang: string;
  visibleTabs: ReviewTabId[];
  tab: ReviewTabId;
  tabIssues: Partial<Record<ReviewTabId, boolean>>;
  onSelectTab: (id: ReviewTabId) => void;
}) {
  const index = Math.max(0, visibleTabs.indexOf(tab));
  const total = visibleTabs.length;
  const sectionLabel = uiString(lang, TAB_UI_KEY[tab]);
  const position = uiString(lang, 'reviewSectionPosition')
    .replace('{index}', String(index + 1))
    .replace('{total}', String(total))
    .replace('{section}', sectionLabel);

  return (
    <div
      className="onboarding-review-mobile-section-nav sticky top-0 z-10 -mx-3 mb-3 border-b border-[var(--border)] bg-[var(--background)] px-3 py-1.5 sm:-mx-6 sm:px-6 lg:hidden"
      data-testid="onboarding-review-mobile-section-nav"
    >
      <p className="sr-only" data-testid="onboarding-review-section-position">
        {position}
      </p>
      <div className="flex min-h-11 min-w-0 max-w-full items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          className="h-11 w-11 shrink-0 p-0"
          disabled={index <= 0}
          data-testid="onboarding-review-section-prev"
          aria-label={uiString(lang, 'reviewSectionPrev')}
          onClick={() => onSelectTab(visibleTabs[index - 1]!)}
        >
          <ChevronLeft className="h-5 w-5 shrink-0" aria-hidden />
        </Button>
        <select
          className="h-11 min-h-11 min-w-0 flex-1 truncate rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-base text-[var(--foreground)]"
          value={tab}
          aria-label={uiString(lang, 'reviewSectionJumpLabel')}
          data-testid="onboarding-review-mobile-section-select"
          onChange={(e) => onSelectTab(e.target.value as ReviewTabId)}
        >
          {visibleTabs.map((id) => (
            <option key={id} value={id}>
              {uiString(lang, TAB_UI_KEY[id])}
              {tabIssues[id] ? ` — ${uiString(lang, 'reviewTabNeedsAttention')}` : ''}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          className="h-11 w-11 shrink-0 p-0"
          disabled={index >= total - 1}
          data-testid="onboarding-review-section-next"
          aria-label={uiString(lang, 'reviewSectionNext')}
          onClick={() => onSelectTab(visibleTabs[index + 1]!)}
        >
          <ChevronRight className="h-5 w-5 shrink-0" aria-hidden />
        </Button>
      </div>
    </div>
  );
}

export function OnboardingReviewPanel({
  lang,
  state,
  onChange,
  onBack,
  onSave,
  onLaunch,
  onCheckAnswers,
  showCloneSite,
  onCloneSite,
  launching,
  saving,
  saveFlash,
  error,
  errorDebug,
  showDebugErrors,
  launchErrorCode,
  onSignOut,
  previewLayout,
  previewPrimary,
  previewAccent,
  reviewFocus,
  onReviewFocusHandled,
  onboardingSessionToken,
}: {
  lang: string;
  state: OnboardingState;
  onChange: (s: OnboardingState) => void;
  onBack: () => void;
  onSave: () => void;
  onLaunch: () => void;
  onCheckAnswers?: () => void;
  showCloneSite?: boolean;
  onCloneSite?: () => void;
  launching: boolean;
  saving?: boolean;
  saveFlash?: boolean;
  error: string | null;
  errorDebug?: import('@/lib/onboarding/onboarding-debug-types').OnboardingClientDebugError | null;
  showDebugErrors?: boolean;
  launchErrorCode?: string | null;
  onSignOut?: () => void;
  previewLayout?: StoreLayoutId | null;
  previewPrimary?: string;
  previewAccent?: string;
  reviewFocus?: ReviewFocusTarget | null;
  onReviewFocusHandled?: () => void;
  onboardingSessionToken?: string | number;
}) {
  const scripted = asScriptedChatLang(lang);
  const proposals = state.answerReview?.proposals ?? [];
  const pushState = useCallback(
    (next: OnboardingState) => {
      onChange(
        invalidateCompletedAnswerReview(Boolean(state.answerReview?.completed), state, next)
      );
    },
    [onChange, state]
  );
  const tabIssues = useMemo(() => reviewTabIssueMap(state, proposals), [state, proposals]);
  const visibleTabs = REVIEW_TAB_ORDER.filter(
    (t) => state.siteMode !== 'news' || (t !== 'products' && t !== 'pages')
  );
  const [tab, setTab] = useState<ReviewTabId>(visibleTabs[0]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const mobilePreviewCloseRef = useRef<HTMLButtonElement>(null);
  const reviewScrollRef = useRef<HTMLDivElement>(null);
  const launchErrorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    reviewScrollRef.current?.scrollTo({ top: 0 });
  }, [tab]);

  useEffect(() => {
    if (!error) return;
    const frame = window.requestAnimationFrame(() => {
      launchErrorRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [error]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setPreviewOpen(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!previewOpen) return;
    const isNarrow = window.matchMedia('(max-width: 1023px)').matches;
    if (!isNarrow) return;
    const t = window.setTimeout(() => mobilePreviewCloseRef.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [previewOpen]);

  useEffect(() => {
    if (!reviewFocus) return;
    if (visibleTabs.includes(reviewFocus.tab)) {
      setTab(reviewFocus.tab);
    }
    const id = reviewFieldElementId(reviewFocus.field);
    const frame = window.requestAnimationFrame(() => {
      if (id) {
        const el = document.getElementById(id);
        if (el && 'focus' in el && typeof el.focus === 'function') {
          el.focus();
        }
      }
      onReviewFocusHandled?.();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [reviewFocus, visibleTabs, onReviewFocusHandled]);

  const layout = (previewLayout || state.layout || 'modern') as StoreLayoutId;
  const primary =
    previewPrimary ||
    (state.brandColorsConfirmed || state.phase === 'brand_colors'
      ? state.brandColor || '#64748B'
      : '#64748B');
  const accent = previewAccent || state.secondaryColor;
  const ownerPreview = useMemo(() => onboardingOwnerPreviewContent(state), [state]);
  const headerVariant = state.headerVariant || 'balanced';
  const footerVariant = state.footerVariant || 'standard';

  const previewNode = (
    <OnboardingSidebarPreview
      layout={layout}
      primary={primary}
      accent={accent}
      headerVariant={headerVariant}
      footerVariant={footerVariant}
      ownerContent={ownerPreview}
      lang={lang}
    />
  );

  const acceptProposal = (p: AnswerFixProposal) => {
    const next = applySingleAnswerFix(state, p);
    const remaining = proposals.filter((x) => x.id !== p.id);
    onChange({
      ...next,
      answerReview: {
        proposals: remaining,
        decisions: { ...state.answerReview?.decisions, [p.id]: 'accepted' },
        completed: state.answerReview?.completed ?? true,
      },
    });
  };

  return (
    <div
      className="onboarding-review-viewport-shell flex min-h-0 min-w-0 max-w-full flex-col bg-[var(--background)]"
      data-testid="onboarding-review-panel"
    >
      <header className="onboarding-review-header min-w-0 shrink-0 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 sm:px-6 lg:py-4 [@media(max-height:520px)]:py-1.5 [@media(max-height:720px)]:py-2">
        <h1 className="text-lg font-semibold text-[var(--foreground)] [overflow-wrap:anywhere] sm:text-xl [@media(max-height:520px)]:text-base">
          {uiString(lang, 'reviewTitle')}
        </h1>
        <p className="mt-1 hidden text-sm text-[var(--muted)] [overflow-wrap:anywhere] lg:block">
          {uiString(lang, 'reviewSubtitle')}
        </p>
      </header>

      <AutomaticMobilePreviewToggle
        open={previewOpen}
        onOpen={() => setPreviewOpen(true)}
        lang={lang}
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:min-h-0 lg:flex-row">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <div className="sr-only lg:hidden">
            <ReviewTabStrip
              lang={lang}
              visibleTabs={visibleTabs}
              tab={tab}
              onSelectTab={setTab}
              tabIssues={tabIssues}
            />
          </div>
          <div className="hidden shrink-0 border-b border-[var(--border)] bg-[var(--background)] px-4 py-2 sm:px-6 lg:block">
            <ReviewTabStrip
              lang={lang}
              visibleTabs={visibleTabs}
              tab={tab}
              onSelectTab={setTab}
              tabIssues={tabIssues}
            />
          </div>
          <div
            ref={reviewScrollRef}
            className="onboarding-review-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto"
            data-testid="onboarding-review-scroll"
          >
            <div className="min-w-0 max-w-full space-y-4 px-3 py-3 sm:px-6 sm:py-6 [@media(max-height:520px)]:py-2">
              <ReviewMobileSectionNav
                lang={lang}
                visibleTabs={visibleTabs}
                tab={tab}
                tabIssues={tabIssues}
                onSelectTab={setTab}
              />
              <p className="text-sm leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere] lg:hidden [@media(max-height:520px)]:hidden">
                {uiString(lang, 'reviewSubtitle')}
              </p>

            {tab === 'business' && (
              <BusinessTab lang={lang} state={state} onChange={pushState} proposals={proposals} onAccept={acceptProposal} />
            )}
            {tab === 'brand' && (
              <BrandTab lang={lang} state={state} onChange={pushState} />
            )}
            {tab === 'contact' && (
              <ContactTab
                lang={lang}
                state={state}
                onChange={pushState}
                proposals={proposals}
                onAccept={acceptProposal}
                onboardingSessionToken={onboardingSessionToken}
              />
            )}
            {tab === 'account' && (
              <AccountTab
                lang={lang}
                state={state}
                onChange={pushState}
                proposals={proposals}
                onAccept={acceptProposal}
                onboardingSessionToken={onboardingSessionToken}
              />
            )}
            {tab === 'pages' && (
              <PagesTab lang={lang} state={state} onChange={pushState} proposals={proposals} onAccept={acceptProposal} />
            )}
            {tab === 'products' && (
              <ProductsTab lang={lang} state={state} />
            )}
            {tab === 'features' && (
              <FeaturesTab lang={lang} state={state} scripted={scripted} proposals={proposals} onAccept={acceptProposal} />
            )}
            {tab === 'plan' && (
              <PlanTab lang={lang} state={state} onChange={pushState} />
            )}

            {launchPaymentsChecklistVisible(state) && (
              <div className="mt-4 w-full min-w-0 max-w-full rounded-xl border border-amber-300/80 bg-amber-50 px-3 py-3 text-sm text-amber-950 [overflow-wrap:anywhere] dark:border-amber-700/80 dark:bg-amber-950/40 dark:text-amber-50 sm:px-4">
                {uiString(lang, 'reviewLaunchPaymentsChecklist').replace(
                  '{providers}',
                  launchPaymentsProviderLabels(state)
                )}
              </div>
            )}
            {error ? (
              <div
                ref={launchErrorRef}
                role="alert"
                data-testid="onboarding-review-launch-error"
                className="max-h-28 min-w-0 space-y-2 overflow-y-auto overscroll-y-contain rounded-lg border border-red-300/80 bg-red-50/90 px-3 py-3 dark:border-red-900/50 dark:bg-red-950/30"
              >
                <p className="text-sm text-red-600 dark:text-red-400 [overflow-wrap:anywhere]">{error}</p>
                <OnboardingDebugErrorToggle
                  lang={lang}
                  showDebugErrors={Boolean(showDebugErrors)}
                  debug={errorDebug}
                />
                {launchErrorCode === 'wrong_account_signed_in' && onSignOut ? (
                  <Button variant="outline" size="sm" className="min-h-11" onClick={onSignOut}>
                    {uiString(lang, 'launchSignOut')}
                  </Button>
                ) : null}
              </div>
            ) : null}
            </div>
          </div>
        </div>

        {previewOpen && (
          <aside className="hidden min-h-0 w-[min(100%,360px)] shrink-0 overflow-y-auto border-l border-[var(--border)] p-4 lg:block">
            <p className="mb-2 text-xs font-medium text-[var(--muted)]">
              {uiString(lang, 'reviewLivePreview')}
            </p>
            {previewNode}
          </aside>
        )}
      </div>

      {previewOpen && (
        <h1 className="sr-only" id="onboarding-review-preview-title">
          {uiString(lang, 'reviewPreviewDialogTitle')}
        </h1>
      )}
      {previewOpen && (
        <div
          className="fixed inset-0 z-[60] flex flex-col bg-[var(--background)] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="onboarding-review-preview-title"
          data-testid="onboarding-review-preview-dialog"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
            <h2 className="text-base font-semibold text-[var(--foreground)]">
              {uiString(lang, 'reviewPreviewDialogTitle')}
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              data-testid="onboarding-review-close-preview"
              ref={mobilePreviewCloseRef}
              onClick={() => setPreviewOpen(false)}
            >
              <X className="h-4 w-4" aria-hidden />
              {uiString(lang, 'reviewClosePreview')}
            </Button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-6">
            <OnboardingSidebarPreview
              layout={layout}
              primary={primary}
              accent={accent}
              headerVariant={headerVariant}
              footerVariant={footerVariant}
              ownerContent={ownerPreview}
              lang={lang}
              compactTitle
            />
          </div>
        </div>
      )}

      <footer
        className="grid shrink-0 grid-cols-2 gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-3 py-2 sm:gap-3 sm:px-6 sm:py-3 [@media(max-height:720px)]:gap-2 [@media(max-height:720px)]:py-2"
        data-testid="onboarding-review-actions"
      >
        <Button variant="outline" className="min-h-11 min-w-0" onClick={onBack}>
          {uiString(lang, 'backToChat')}
        </Button>
        <Button
          variant="outline"
          className="min-h-11 min-w-0 gap-2"
          onClick={onSave}
          disabled={saving}
        >
          {saving ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <Save className="h-4 w-4 shrink-0" />}
          <span className="truncate">{uiString(lang, 'reviewSave')}</span>
        </Button>
        {saveFlash ? (
          <span className="col-span-2 text-center text-sm text-emerald-600 dark:text-emerald-400">
            {uiString(lang, 'reviewSaved')}
          </span>
        ) : null}
        {showCloneSite && onCloneSite ? (
          <Button
            type="button"
            variant="outline"
            className="col-span-2 min-h-11 min-w-0 gap-1.5 text-sm"
            data-testid="onboarding-review-clone-site"
            onClick={onCloneSite}
          >
            <Globe className="h-4 w-4 shrink-0" aria-hidden />
            <span className="truncate">{uiString(lang, 'cloneSite')}</span>
          </Button>
        ) : null}
        {!state.answerReview?.completed && onCheckAnswers ? (
          <Button
            className="col-span-2 min-h-11 gap-2 sm:col-span-1 sm:col-start-2"
            onClick={onCheckAnswers}
            data-testid="onboarding-review-check-answers"
          >
            {uiString(lang, 'checkMyAnswers')}
          </Button>
        ) : (
          <Button
            className="col-span-2 min-h-11 gap-2 sm:col-span-1 sm:col-start-2"
            onClick={onLaunch}
            disabled={launching}
          >
            {launching ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <Rocket className="h-4 w-4 shrink-0" />
            )}
            {uiString(lang, 'launch')}
          </Button>
        )}
      </footer>
    </div>
  );
}

function AutomaticMobilePreviewToggle({
  open,
  onOpen,
  lang,
}: {
  open: boolean;
  onOpen: () => void;
  lang: string;
}) {
  if (open) return null;
  return (
    <div className="flex justify-end border-b border-[var(--border)] px-4 py-2 max-[520px]:hidden [@media(max-height:520px)]:hidden lg:hidden">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onOpen}
        className="gap-1"
        data-testid="onboarding-review-show-preview"
      >
        <ChevronDown className="h-4 w-4" aria-hidden />
        {uiString(lang, 'reviewShowPreview')}
      </Button>
    </div>
  );
}

function InlineSuggestion({
  lang,
  proposal,
  onAccept,
}: {
  lang: string;
  proposal: AnswerFixProposal;
  onAccept: () => void;
}) {
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50/90 p-3 text-sm dark:border-amber-900 dark:bg-amber-950/40">
      <p className="font-medium text-amber-950 dark:text-amber-100">{proposal.fieldLabel}</p>
      <p className="mt-1 text-amber-900/90 dark:text-amber-200/90">{proposal.reason}</p>
      {isAcceptableAnswerFix(proposal) && (
        <p className="mt-1 text-xs text-[var(--muted)]">
          {uiString(lang, 'answerReviewSuggested')}:{' '}
          {formatAnswerReviewProposalValue(proposal.suggestedValue, proposal.field)}
        </p>
      )}
      {isAcceptableAnswerFix(proposal) && (
        <Button type="button" size="sm" className="mt-2" variant="outline" onClick={onAccept}>
          {uiString(lang, 'reviewApplySuggestion')}
        </Button>
      )}
    </div>
  );
}

function BusinessTab({
  lang,
  state,
  onChange,
  proposals,
  onAccept,
}: {
  lang: string;
  state: OnboardingState;
  onChange: (s: OnboardingState) => void;
  proposals: AnswerFixProposal[];
  onAccept: (p: AnswerFixProposal) => void;
}) {
  return (
    <div className="space-y-3">
      <FieldWithSuggestions
        field="companyName"
        proposals={proposals}
        onAccept={onAccept}
        lang={lang}
        label={uiString(lang, 'companyName')}
        value={state.companyName}
        onChange={(v) => onChange({ ...state, companyName: v })}
      />
      <Field
        label={uiString(lang, 'whatYouSell')}
        textarea
        value={localizeOnboardingOption(state.whatYouSell ?? '', lang) || state.whatYouSell}
        onChange={(v) => {
          const canonical = canonicalizeOnboardingOption(v, lang);
          onChange({ ...state, whatYouSell: canonical, description: canonical });
        }}
      />
      <Field label={uiString(lang, 'reviewIdealCustomers')} value={state.targetCustomers} onChange={(v) => onChange({ ...state, targetCustomers: v })} />
      <Field label={uiString(lang, 'reviewTone')} value={state.toneOfVoice} onChange={(v) => onChange({ ...state, toneOfVoice: v })} />
      <Field label={uiString(lang, 'reviewUnique')} textarea value={state.uniqueSellingPoints} onChange={(v) => onChange({ ...state, uniqueSellingPoints: v })} />
      <Field
        label={uiString(lang, 'reviewServiceArea')}
        value={localizeOnboardingOption(state.serviceArea ?? '', lang) || state.serviceArea}
        onChange={(v) =>
          onChange({ ...state, serviceArea: canonicalizeOnboardingOption(v, lang) })
        }
      />
      <Field label={uiString(lang, 'reviewHours')} value={state.openingHours} onChange={(v) => onChange({ ...state, openingHours: v })} />
      <Field
        label={uiString(lang, 'reviewPrimaryCta')}
        value={localizeOnboardingOption(state.primaryCta ?? '', lang) || state.primaryCta}
        onChange={(v) =>
          onChange({ ...state, primaryCta: canonicalizeOnboardingOption(v, lang) })
        }
      />
    </div>
  );
}

function FieldWithSuggestions({
  field,
  proposals,
  onAccept,
  lang,
  label,
  value,
  onChange,
  textarea,
  password,
  inputId,
  onBlur,
}: {
  field: string;
  proposals: AnswerFixProposal[];
  onAccept: (p: AnswerFixProposal) => void;
  lang: string;
  label: string;
  value?: string;
  onChange: (v: string) => void;
  textarea?: boolean;
  password?: boolean;
  inputId?: string;
  onBlur?: () => void;
}) {
  const fieldProposals = proposalsForField(proposals, field);
  return (
    <div>
      {fieldProposals.map((p) => (
        <InlineSuggestion key={p.id} lang={lang} proposal={p} onAccept={() => onAccept(p)} />
      ))}
      <Field
        label={label}
        value={value}
        onChange={onChange}
        textarea={textarea}
        password={password}
        inputId={inputId}
        onBlur={onBlur}
      />
    </div>
  );
}

function BrandTab({
  lang,
  state,
  onChange,
}: {
  lang: string;
  state: OnboardingState;
  onChange: (s: OnboardingState) => void;
}) {
  return (
    <div className="min-w-0 max-w-full space-y-6 [&>*]:min-w-0 [&>*]:max-w-full">
      <OnboardingBrandLogoReview lang={lang} state={state} />
      <OnboardingColorPicker
        state={state}
        lang={lang}
        onConfirm={({ primary, accent, paletteId }) => {
          onChange({
            ...state,
            brandColor: primary,
            secondaryColor: accent,
            selectedPaletteId: paletteId,
            brandColorsConfirmed: true,
          });
        }}
      />
      <OnboardingLayoutPicker
        state={state}
        lang={lang}
        onConfirm={({ layout, headerVariant, footerVariant }) => {
          onChange({
            ...state,
            layout,
            headerVariant,
            footerVariant,
            layoutConfirmed: true,
          });
        }}
      />
    </div>
  );
}

function ContactTab({
  lang,
  state,
  onChange,
  proposals,
  onAccept,
  onboardingSessionToken,
}: {
  lang: string;
  state: OnboardingState;
  onChange: (s: OnboardingState) => void;
  proposals: AnswerFixProposal[];
  onAccept: (p: AnswerFixProposal) => void;
  onboardingSessionToken?: string | number;
}) {
  const recheckPhone = async (raw: string) => {
    const parsed = parseSaPhoneInput(raw);
    if (!parsed.ok) return;
    const res = await fetchOnboardingRegistrationAvailability(
      'phone',
      parsed.value,
      onboardingSessionToken
    );
    if (!res.ok) return;
    onChange({
      ...state,
      contactPhone: parsed.value,
      contactPhoneRegistration: contactPhoneRegistrationStamp(parsed.value, res.lookupSupported),
    });
  };

  return (
    <div className="space-y-3">
      <Field
        label={uiString(lang, 'address')}
        value={localizeOnboardingOption(state.addressLine ?? '', lang) || state.addressLine}
        onChange={(v) =>
          onChange({ ...state, addressLine: canonicalizeOnboardingOption(v, lang) })
        }
      />
      <p className="text-xs text-[var(--muted)]">{uiString(lang, 'reviewContactEmailHint')}</p>
      <FieldWithSuggestions
        field="contactEmail"
        proposals={proposals}
        onAccept={onAccept}
        lang={lang}
        label={uiString(lang, 'contactEmail')}
        value={state.contactEmail}
        onChange={(v) => onChange({ ...state, contactEmail: v })}
      />
      <FieldWithSuggestions
        field="contactPhone"
        proposals={proposals}
        onAccept={onAccept}
        lang={lang}
        label={uiString(lang, 'reviewPhone')}
        value={state.contactPhone}
        onChange={(v) => onChange({ ...state, contactPhone: v })}
        onBlur={() => void recheckPhone(state.contactPhone || '')}
      />
    </div>
  );
}

function PagesTab({
  lang,
  state,
  onChange,
  proposals,
  onAccept,
}: {
  lang: string;
  state: OnboardingState;
  onChange: (s: OnboardingState) => void;
  proposals: AnswerFixProposal[];
  onAccept: (p: AnswerFixProposal) => void;
}) {
  const page = (key: PageContentKey) => state.pageContent?.[key];
  return (
    <div className="space-y-4">
      {(['about', 'contact', 'shop'] as const).map((key) => (
        <div key={key}>
          {proposalsForField(proposals, `pageContent.${key}`).map((p) => (
            <InlineSuggestion key={p.id} lang={lang} proposal={p} onAccept={() => onAccept(p)} />
          ))}
          <PageHeroEditor
            lang={lang}
            title={key}
            hero={page(key)}
            onChange={(hero) =>
              onChange({
                ...state,
                pageContent: { ...state.pageContent, [key]: hero },
                ...(key === 'about' && hero.intro ? { aboutContent: hero.intro } : {}),
              })
            }
          />
        </div>
      ))}
    </div>
  );
}

function ProductsTab({ lang, state }: { lang: string; state: OnboardingState }) {
  const count = state.products?.length ?? 0;
  if (state.productsSkipped || count === 0) {
    return <p className="text-sm text-[var(--muted)]">{uiString(lang, 'reviewProductsEmpty')}</p>;
  }
  return (
    <ul className="space-y-2 text-sm">
      {state.products.map((p) => (
        <li key={p.localId} className="rounded-lg border border-[var(--border)] p-3">
          <span className="font-medium">{p.name}</span>
          <span className="ml-2 text-[var(--muted)]">{formatZarMoney(p.price ?? '')}</span>
        </li>
      ))}
    </ul>
  );
}

function FeaturesTab({
  lang,
  state,
  scripted,
  proposals,
  onAccept,
}: {
  lang: string;
  state: OnboardingState;
  scripted: ReturnType<typeof asScriptedChatLang>;
  proposals: AnswerFixProposal[];
  onAccept: (p: AnswerFixProposal) => void;
}) {
  const siteMode = state.siteMode === 'news' ? 'news' : 'commerce';
  const planId = (state.billingPlanId ?? 'free') as AiPlanId;
  const featureSections = featureCatalogByPlanSections(siteMode);

  return (
    <div className="space-y-4 text-sm">
      {proposalsForTab('features', proposals).map((p) => (
        <InlineSuggestion key={p.id} lang={lang} proposal={p} onAccept={() => onAccept(p)} />
      ))}
      {featureSections.map((section) => {
        const heading = featureConsentPlanSectionHeading(section.plan, siteMode, scripted);
        const newsSectionOnCommerce = section.plan === 'news' && siteMode !== 'news';
        return (
          <section key={section.plan} className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              {heading.label}
              {heading.priceConfigured ? ` · ${heading.priceFormatted}` : ''}
            </h4>
            {newsSectionOnCommerce ? (
              <p className="text-xs leading-relaxed text-[var(--muted)]">
                {featureConsentNewsSectionCommerceCopy(scripted)}{' '}
                <Link
                  href={FEATURE_CONSENT_UPGRADE_HREF}
                  className="inline-flex min-h-6 items-center font-medium text-[var(--accent)] underline underline-offset-2"
                >
                  {featureConsentNewsUpgradeLinkLabelLocalized(scripted)}
                </Link>
              </p>
            ) : null}
            <ul className="space-y-2">
              {section.features.map((f) => {
                const canToggle = featureConsentRowCanToggle(f, planId, siteMode);
                const siteLocked = featureConsentSiteModeLocked(f, siteMode);
                const accepted = canToggle && state.featureConsent?.[f.id] === true;
                const answered = state.featureConsent?.[f.id] !== undefined;
                const explanation = featureConsentExplanation(scripted, f.id);
                return (
                  <li
                    key={f.id}
                    className="flex flex-col gap-1 rounded-lg border border-[var(--border)] p-3 sm:flex-row sm:justify-between sm:gap-2"
                  >
                    <div className="min-w-0 space-y-1">
                      <span className="font-medium">{explanation.title}</span>
                      <p className="text-xs leading-relaxed text-[var(--muted)]">
                        {explanation.body}
                      </p>
                      {siteLocked ? (
                        <p className="text-xs text-[var(--muted)]">
                          {f.newsOnly ? (
                            <>
                              {featureConsentNewsPublisherSiteRequiredHint(scripted)}{' '}
                              <Link
                                href={FEATURE_CONSENT_UPGRADE_HREF}
                                className="inline-flex min-h-6 items-center font-medium text-[var(--accent)] underline underline-offset-2"
                              >
                                {featureConsentNewsUpgradeLinkLabelLocalized(scripted)}
                              </Link>
                            </>
                          ) : (
                            featureConsentCommerceOnlyFeatureHint(scripted)
                          )}
                        </p>
                      ) : null}
                    </div>
                    <span
                      className={`shrink-0 ${accepted ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--muted)]'}`}
                    >
                      {siteLocked
                        ? uiString(lang, 'featureStatusOff')
                        : !answered
                          ? uiString(lang, 'featureStatusNotAsked')
                          : accepted
                            ? uiString(lang, 'featureStatusOn')
                            : uiString(lang, 'featureStatusOff')}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function AccountTab({
  lang,
  state,
  onChange,
  proposals,
  onAccept,
  onboardingSessionToken,
}: {
  lang: string;
  state: OnboardingState;
  onChange: (s: OnboardingState) => void;
  proposals: AnswerFixProposal[];
  onAccept: (p: AnswerFixProposal) => void;
  onboardingSessionToken?: string | number;
}) {
  const [ownerEmailWarning, setOwnerEmailWarning] = useState<string | null>(null);
  const clearOwnerSession = () => ({
    accessToken: undefined,
    backendCompanyId: undefined,
    refreshToken: undefined,
  });

  const recheckOwnerEmail = async (raw: string) => {
    const parsed = parseEmailInput(raw);
    if (!parsed.ok) {
      setOwnerEmailWarning(null);
      return;
    }
    const res = await fetchOnboardingRegistrationAvailability(
      'email',
      parsed.value,
      onboardingSessionToken
    );
    if (!res.ok) return;
    const stamp = ownerEmailRegistrationStamp(parsed.value, res.available);
    onChange({
      ...state,
      email: parsed.value,
      ownerEmailRegistration: stamp,
      ownerEmailUseExistingAccount: res.available ? false : state.ownerEmailUseExistingAccount,
      pendingOwnerEmail: res.available ? undefined : parsed.value,
      ...clearOwnerSession(),
    });
    setOwnerEmailWarning(res.available ? null : uiString(lang, 'ownerEmailAlreadyRegisteredChat'));
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--muted)]">{uiString(lang, 'reviewAccountSectionLead')}</p>
      {ownerEmailWarning && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
          {ownerEmailWarning}
        </p>
      )}
      <FieldWithSuggestions
        field="email"
        proposals={proposals}
        onAccept={onAccept}
        lang={lang}
        label={uiString(lang, 'ownerEmail')}
        value={state.email}
        inputId="review-owner-email"
        onChange={(v) => {
          setOwnerEmailWarning(null);
          onChange({ ...state, email: v, ...clearOwnerSession() });
        }}
        onBlur={() => void recheckOwnerEmail(state.email || '')}
      />
      <Field
        label={uiString(lang, 'ownerPassword')}
        password
        value={state.password}
        inputId="review-owner-password"
        onChange={(v) => onChange({ ...state, password: v, accessToken: undefined, refreshToken: undefined })}
      />
    </div>
  );
}

function PlanTab({
  lang,
  state,
  onChange,
}: {
  lang: string;
  state: OnboardingState;
  onChange: (state: OnboardingState) => void;
}) {
  const planId = (state.billingPlanId ?? 'free') as AiPlanId;
  const interval = state.billingPlanInterval ?? 'monthly';
  const scripted = asScriptedChatLang(lang);
  return (
    <div className="space-y-3">
      <div
        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
        data-testid="onboarding-review-plan-summary"
      >
        <p className="text-sm font-medium text-[var(--foreground)]">
          {uiString(scripted, 'reviewPlanCurrentLabel').replace(
            '{plan}',
            planPublicLabelLocalized(planId, scripted)
          )}
        </p>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {formatPlanPriceLine(planId, interval, scripted)}
        </p>
        {state.billingPlanCheckoutCompleted ? (
          <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-300">
            {uiString(scripted, 'reviewPlanPaidNote')}
          </p>
        ) : null}
      </div>
      <OnboardingPlanCheckoutCta
        lang={lang}
        state={state}
        onIntervalChange={(interval) =>
          onChange({ ...state, billingPlanInterval: interval })
        }
      />
      {formatPaidExtrasSummary(state) && (
        <div className="whitespace-pre-wrap rounded-lg border border-indigo-100 bg-indigo-50/80 p-3 text-sm text-indigo-950 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-100">
          {formatPaidExtrasSummary(state)!.replace(/\*\*/g, '')}
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  textarea,
  password,
  inputId,
  onBlur,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  textarea?: boolean;
  password?: boolean;
  inputId?: string;
  onBlur?: () => void;
}) {
  return (
    <label className="block min-w-0 max-w-full text-sm">
      <span className="text-[var(--muted)] [overflow-wrap:anywhere]">{label}</span>
      {textarea ? (
        <Textarea
          className={REVIEW_FIELD_CONTROL_CLASS}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          id={inputId}
          className={REVIEW_FIELD_CONTROL_CLASS}
          type={password ? 'password' : 'text'}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        />
      )}
    </label>
  );
}

function PageHeroEditor({
  lang,
  title,
  hero,
  onChange,
}: {
  lang: string;
  title: string;
  hero?: { title?: string; heading?: string; intro?: string };
  onChange: (hero: { title?: string; heading?: string; intro?: string }) => void;
}) {
  const pageLabel =
    title === 'shop'
      ? uiString(lang, 'reviewPageShop')
      : title === 'about'
        ? uiString(lang, 'reviewPageAbout')
        : uiString(lang, 'reviewPageContact');
  return (
    <div className="rounded-lg border border-dashed border-[var(--border)] p-3">
      <p className="mb-2 text-xs font-semibold uppercase text-[var(--muted)]">{pageLabel}</p>
      <Field label={uiString(lang, 'reviewPageTitle')} value={hero?.title} onChange={(v) => onChange({ ...hero, title: v })} />
      <Field label={uiString(lang, 'reviewHeroHeading')} value={hero?.heading} onChange={(v) => onChange({ ...hero, heading: v })} />
      <Field label={uiString(lang, 'reviewPageIntro')} textarea value={hero?.intro} onChange={(v) => onChange({ ...hero, intro: v })} />
    </div>
  );
}