'use client';

import { useRef, useState, type RefObject, type Dispatch, type SetStateAction } from 'react';
import {
  shouldAutoFocusTerminalPassword,
  shouldAutoFocusTerminalTextarea,
  type TerminalComposerFocusContext,
} from '@/lib/onboarding/onboarding-terminal-composer-focus';
import { useTerminalInputAutoFocus } from '@/lib/onboarding/use-terminal-input-auto-focus';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { OnboardingTerminalCommandLine } from '@/components/onboarding/onboarding-terminal-command-line';
import { showTerminalBlinkCursor } from '@/lib/onboarding/onboarding-terminal-command-line';
import { ImageUploadLimitsHint } from '@/components/ui/image-upload-limits-hint';
import { OnboardingTerminalChrome } from '@/components/onboarding/onboarding-terminal-chrome';
import { OnboardingTerminalFooter } from '@/components/onboarding/onboarding-terminal-footer';
import { OnboardingTerminalPrompt } from '@/components/onboarding/onboarding-terminal-prompt';
import { OnboardingTerminalVisualStage } from '@/components/onboarding/onboarding-terminal-visual-stage';
import { OnboardingTerminalLogPanel } from '@/components/onboarding/onboarding-terminal-log-panel';
import { OnboardingTerminalPreviewPanel } from '@/components/onboarding/onboarding-terminal-preview-panel';
import { OnboardingSelectablePlanCards } from '@/components/onboarding/onboarding-selectable-plan-cards';
import { OnboardingColorPicker } from '@/components/onboarding/onboarding-color-picker';
import { OnboardingLayoutPicker } from '@/components/onboarding/onboarding-layout-picker';
import {
  BrandColorsConfirmationBar,
  LayoutConfirmationBar,
} from '@/components/onboarding/onboarding-design-confirmation-bar';
import {
  BRAND_COLORS_CONTINUE,
  BRAND_COLORS_UNDO,
  LAYOUT_CONTINUE,
  LAYOUT_UNDO,
  shouldShowBrandColorsUi,
} from '@/lib/onboarding/brand-colors-protocol';
import { OnboardingBrandImagePicker } from '@/components/onboarding/onboarding-brand-image-picker';
import { OnboardingBrandImageProgress } from '@/components/onboarding/onboarding-brand-image-progress';
import { OnboardingOptionalExtrasPanel } from '@/components/onboarding/onboarding-optional-extras-panel';
import { OnboardingImageGenerationError } from '@/components/onboarding/onboarding-image-generation-error';
import { ONBOARDING_IMAGE_UPLOAD_ACCEPT } from '@/lib/onboarding/onboarding-image-file-validation';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { fetchBrandImageCandidateDataUrl } from '@/lib/onboarding/onboarding-brand-image-candidate-client';
import { REGEN_LOGO_TOKEN } from '@/lib/onboarding/onboarding-logo-generation-turn';
import { REGEN_BANNER_TOKEN } from '@/lib/onboarding/onboarding-banner-generation-turn';
import { activeBrandImageGenerationKind } from '@/lib/onboarding/brand-image-generation';
import {
  brandImageGenerationChargesUsage,
  brandImageJobChargesUsage,
} from '@/lib/onboarding/brand-image-generation-billing';
import type { ChatMessage, OnboardingState } from '@/lib/onboarding/types';
import { OnboardingSocialProviders } from '@/components/onboarding/onboarding-social-providers';
import { OnboardingSocialConfirmPanel } from '@/components/onboarding/onboarding-social-confirm-panel';
import type { OnboardingScreen } from '@/lib/onboarding/onboarding-persist';
import type { OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import type { ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import type { StoreLayoutId, HeaderVariantId, FooterVariantId } from '@/lib/site-config';
import type { LayoutThumbnailOwnerContent } from '@/components/onboarding/onboarding-layout-thumbnail';
import type { AiPlanId } from '@/config/ai-allowances';
import type { BillingInterval } from '@/config/billing-checkout';

export type TerminalWizardViewProps = {
  chatLang: string;
  state: OnboardingState;
  messages: ChatMessage[];
  screen: OnboardingScreen;
  siteLaunched: boolean;
  showCloneSite: boolean;
  terminalChatOpen: boolean;
  terminalPreviewOpen: boolean;
  answerReviewOpen: boolean;
  terminalCompact: boolean;
  onTerminalChatToggle: () => void;
  onTerminalPreviewToggle: () => void;
  displayPrompt: string;
  composerPlaceholder: string;
  browsingHistory: boolean;
  historyAnswer: string | null;
  input: string;
  onInputChange: (v: string) => void;
  composerMaxLength?: number;
  isVisualPrimaryStep: boolean;
  phaseOptions: { hint: string; variant?: 'chips' | 'cards'; options: string[] };
  visibleOptions: { label: string }[];
  loading: boolean;
  launching: boolean;
  brandImageBusy: boolean;
  brandImageStartedAt?: number;
  brandImageErrorVisible: boolean;
  showDebugErrors: boolean;
  error: string | null;
  errorDebug: OnboardingClientDebugError | null;
  passwordDraft: string;
  onPasswordDraftChange: (v: string) => void;
  onSubmitPassword: () => void;
  showImageUploadLimits: boolean;
  imageUploadLang: ScriptedChatLang;
  summary: { label: string; value: string | undefined }[];
  speakEnabled: boolean;
  onSpeakEnabledChange: (v: boolean) => void;
  lastAssistantText?: string;
  lastPlanMessage?: ChatMessage;
  previewLayout: StoreLayoutId | null;
  previewColours: { primary: string; accent: string } | null;
  previewHeaderVariant: HeaderVariantId | null;
  previewFooterVariant: FooterVariantId | null;
  ownerPreviewContent: LayoutThumbnailOwnerContent;
  backDisabled: boolean;
  nextDisabled: boolean;
  onBack: () => void;
  onNext: () => void;
  onStartOver: () => void;
  onCloneSite?: () => void;
  sendChat: (msg: string) => void;
  goToScreen: (screen: 'answer_review' | 'review' | 'chat') => void;
  handleSelectPlan: (
    token: string,
    planId?: AiPlanId,
    title?: string,
    interval?: BillingInterval
  ) => void;
  handlePlanChange: (planId: AiPlanId) => void;
  handleOptionalExtrasDraft: (s: OnboardingState) => void;
  submitOptionalExtras: (s: OnboardingState, token: string) => void;
  handleColourPreview: (primary: string, accent: string) => void;
  handleLayoutLivePreview: (payload: {
    layout: StoreLayoutId;
    headerVariant: HeaderVariantId;
    footerVariant: FooterVariantId;
  }) => void;
  sendOnboardingImageUpload: (dataUrl: string, kind: 'logo' | 'banner') => Promise<void>;
  openBrandImageFilePicker: (kind: 'logo' | 'banner') => void;
  setState: Dispatch<SetStateAction<OnboardingState>>;
  onQuickPick: (label: string) => void;
  logoFileRef: RefObject<HTMLInputElement | null>;
  bannerFileRef: RefObject<HTMLInputElement | null>;
  productFileRef: RefObject<HTMLInputElement | null>;
  onImageFile: (file: File, kind: 'logo' | 'banner' | 'product') => void;
};

export function OnboardingTerminalWizardView(props: TerminalWizardViewProps) {
  const {
    chatLang,
    state,
    messages,
    screen,
    siteLaunched,
    showCloneSite,
    terminalChatOpen,
    terminalPreviewOpen,
    answerReviewOpen,
    terminalCompact,
    onTerminalChatToggle,
    onTerminalPreviewToggle,
    displayPrompt,
    composerPlaceholder,
    browsingHistory,
    historyAnswer,
    input,
    onInputChange,
    composerMaxLength,
    isVisualPrimaryStep,
    phaseOptions,
    visibleOptions,
    loading,
    launching,
    brandImageBusy,
    brandImageStartedAt,
    brandImageErrorVisible,
    showDebugErrors,
    error,
    errorDebug,
    passwordDraft,
    onPasswordDraftChange,
    onSubmitPassword,
    showImageUploadLimits,
    imageUploadLang,
    summary,
    speakEnabled,
    onSpeakEnabledChange,
    lastAssistantText,
    lastPlanMessage,
    previewLayout,
    previewColours,
    previewHeaderVariant,
    previewFooterVariant,
    ownerPreviewContent,
    backDisabled,
    nextDisabled,
    onBack,
    onNext,
    onStartOver,
    onCloneSite,
    sendChat,
    goToScreen,
    handleSelectPlan,
    handlePlanChange,
    handleOptionalExtrasDraft,
    submitOptionalExtras,
    handleColourPreview,
    handleLayoutLivePreview,
    sendOnboardingImageUpload,
    openBrandImageFilePicker,
    setState,
    onQuickPick,
    logoFileRef,
    bannerFileRef,
    productFileRef,
    onImageFile,
  } = props;

  const previewLayoutResolved = previewLayout || state.layout || 'modern';
  const previewPrimary =
    previewColours?.primary ||
    (state.phase === 'brand_colors' || state.brandColorsConfirmed
      ? state.brandColor || '#64748B'
      : '#64748B');
  const previewAccent =
    previewColours?.accent ||
    (state.phase === 'brand_colors' || state.brandColorsConfirmed
      ? state.secondaryColor || '#94A3B8'
      : '#94A3B8');

  const passwordInputRef = useRef<HTMLInputElement>(null);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const focusContext: TerminalComposerFocusContext = {
    loading,
    launching,
    brandImageBusy,
    browsingHistory,
    terminalChatOpen,
    terminalPreviewOpen,
    answerReviewOpen,
    isVisualPrimaryStep,
    phase: state.phase,
  };

  const autoFocusTextarea = shouldAutoFocusTerminalTextarea(focusContext);
  const autoFocusPassword = shouldAutoFocusTerminalPassword(focusContext);
  const passwordFocusGeneration = `${state.phase}|${loading}|${launching}`;

  useTerminalInputAutoFocus(passwordInputRef, autoFocusPassword, passwordFocusGeneration);

  const passwordDisabled = loading || launching;
  const passwordBlink = showTerminalBlinkCursor({
    ready: true,
    disabled: passwordDisabled,
    empty: !passwordDraft,
    focused: passwordFocused,
  });

  const visualPanels = (
    <>
      {state.phase === 'choose_plan' && lastPlanMessage?.embedPricingPlans ? (
        <div
          data-testid="onboarding-plan-picker"
          className="w-full min-w-0 max-w-full"
        >
          <OnboardingSelectablePlanCards
            language={chatLang}
            lead={lastPlanMessage.pricingPlansLead}
            selectedPlanId={state.billingPlanId}
            billingInterval={state.billingPlanInterval ?? 'monthly'}
            onBillingIntervalChange={(interval) =>
              setState((prev) => ({ ...prev, billingPlanInterval: interval }))
            }
            disabled={loading || launching}
            onSelectPlan={handleSelectPlan}
            className="px-0"
          />
        </div>
      ) : null}
      {shouldShowBrandColorsUi(state) && !state.brandColorsConfirmed ? (
        <div data-testid="onboarding-color-picker-panel">
          <OnboardingColorPicker
            state={state}
            lang={chatLang}
            disabled={loading || launching}
            onLivePreview={handleColourPreview}
            onConfirm={({ message }) => void sendChat(message)}
          />
        </div>
      ) : null}
      {shouldShowBrandColorsUi(state) && state.brandColorsConfirmed ? (
        <BrandColorsConfirmationBar
          lang={chatLang}
          primary={state.brandColor || '#64748B'}
          accent={state.secondaryColor || '#94A3B8'}
          canUndo={Boolean(state.brandColorUndo)}
          disabled={loading || launching}
          onChange={() => setState((s) => ({ ...s, brandColorsConfirmed: false }))}
          onUndo={() => void sendChat(BRAND_COLORS_UNDO)}
          onContinue={() => void sendChat(BRAND_COLORS_CONTINUE)}
        />
      ) : null}
      {state.phase === 'layout' && !state.layoutConfirmed ? (
        <OnboardingLayoutPicker
          state={state}
          lang={chatLang}
          disabled={loading || launching}
          onLivePreview={handleLayoutLivePreview}
          onConfirm={({ message }) => void sendChat(message)}
        />
      ) : null}
      {state.phase === 'layout' && state.layoutConfirmed && state.layout ? (
        <LayoutConfirmationBar
          lang={chatLang}
          layout={state.layout}
          canUndo={Boolean(state.layoutUndo)}
          disabled={loading || launching}
          onChange={() => setState((s) => ({ ...s, layoutConfirmed: false }))}
          onUndo={() => void sendChat(LAYOUT_UNDO)}
          onContinue={() => void sendChat(LAYOUT_CONTINUE)}
        />
      ) : null}
      {state.brandingStep === 'logo_pick' && (state.generatedLogoCandidates?.length ?? 0) > 0 ? (
        <OnboardingBrandImagePicker
          title="Pick a logo"
          images={state.generatedLogoCandidates!}
          disabled={loading}
          onPick={(src) => {
            void (async () => {
              const dataUrl = await fetchBrandImageCandidateDataUrl(src);
              await sendOnboardingImageUpload(dataUrl, 'logo');
            })();
          }}
          onRegenerate={() => void sendChat(REGEN_LOGO_TOKEN)}
        />
      ) : null}
      {state.brandingStep === 'banner_pick' && (state.generatedBannerCandidates?.length ?? 0) > 0 ? (
        <OnboardingBrandImagePicker
          title="Pick a homepage banner"
          kind="banner"
          language={chatLang}
          images={state.generatedBannerCandidates!}
          disabled={loading}
          onPick={(src) => {
            void (async () => {
              const dataUrl = await fetchBrandImageCandidateDataUrl(src);
              await sendOnboardingImageUpload(dataUrl, 'banner');
            })();
          }}
          onRegenerate={() => void sendChat(REGEN_BANNER_TOKEN)}
        />
      ) : null}
      {(state.phase === 'optional_extras' || state.phase === 'feature_consent') && (
        <OnboardingOptionalExtrasPanel
          state={state}
          language={chatLang}
          disabled={loading || launching}
          onPlanChange={handlePlanChange}
          onDraftChange={handleOptionalExtrasDraft}
          onSubmit={submitOptionalExtras}
        />
      )}
      {brandImageBusy && activeBrandImageGenerationKind(state) ? (
        <OnboardingBrandImageProgress
          kind={activeBrandImageGenerationKind(state)!}
          language={chatLang}
          startedAt={brandImageStartedAt}
          chargesUsage={
            state.brandImageCursorJob
              ? brandImageJobChargesUsage(state.brandImageCursorJob)
              : brandImageGenerationChargesUsage(state, activeBrandImageGenerationKind(state)!)
          }
        />
      ) : null}
      {brandImageErrorVisible && state.imageGenerationError ? (
        <OnboardingImageGenerationError
          kind={state.imageGenerationError.kind}
          code={state.imageGenerationError.code}
          debug={state.imageGenerationError.debug}
          showDebugErrors={showDebugErrors}
          language={chatLang}
          disabled={loading || launching}
          onRetry={() => {
            const errKind = state.imageGenerationError!.kind;
            setState((s) => ({ ...s, imageGenerationError: undefined }));
            if (state.phase === 'logo') {
              void sendChat(errKind === 'logo' ? REGEN_LOGO_TOKEN : REGEN_BANNER_TOKEN);
            }
          }}
          onSkip={() => {
            const skip =
              state.imageGenerationError!.kind === 'logo'
                ? 'Skip logo for now'
                : 'Skip banner for now';
            setState((s) => ({ ...s, imageGenerationError: undefined }));
            void sendChat(skip);
          }}
          onUpload={() => openBrandImageFilePicker(state.imageGenerationError!.kind)}
        />
      ) : null}
    </>
  );

  return (
    <div
      className="relative flex min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden"
      data-testid="onboarding-chat-card"
    >
      <OnboardingTerminalChrome
        state={state}
        language={chatLang}
        previewOpen={terminalPreviewOpen}
        chatOpen={terminalChatOpen}
        compact={terminalCompact}
        onPreviewToggle={onTerminalPreviewToggle}
        onChatToggle={onTerminalChatToggle}
      />
      <div className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden">
        {isVisualPrimaryStep ? (
          <OnboardingTerminalVisualStage
            prompt={displayPrompt}
            compact={terminalCompact}
            compactScroll={
              state.phase === 'optional_extras' || state.phase === 'feature_consent'
            }
          >
            {state.phase === 'optional_extras' || state.phase === 'feature_consent' ? (
              <div className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden">{visualPanels}</div>
            ) : (
              visualPanels
            )}
          </OnboardingTerminalVisualStage>
        ) : state.phase === 'social_confirm' && !browsingHistory ? (
          <OnboardingSocialConfirmPanel
            language={chatLang}
            state={state}
            disabled={loading || launching}
            onConfirm={(token) => sendChat(token)}
          />
        ) : state.phase === 'account_password' && !browsingHistory ? (
          <div
            className={cn(
              'onboarding-terminal-composer-stage mx-auto flex w-full max-w-xl min-w-0 flex-1 flex-col px-3 sm:px-4',
              terminalCompact ? 'min-h-0 justify-start py-0' : 'justify-center py-16'
            )}
          >
            <p className="text-sm sm:text-base" data-testid="onboarding-terminal-prompt">
              {uiString(chatLang, 'accountPasswordPrompt')}
            </p>
            <div
              data-testid="onboarding-account-password-panel"
              className="mt-2 flex flex-col gap-3"
            >
              <OnboardingTerminalCommandLine
                showBlinkCursor={passwordBlink}
                onActivate={() =>
                  passwordInputRef.current?.focus({ preventScroll: true })
                }
              >
                <input
                  ref={passwordInputRef}
                  type="password"
                  autoComplete="new-password"
                  value={passwordDraft}
                  onChange={(e) => onPasswordDraftChange(e.target.value)}
                  placeholder={uiString(chatLang, 'passwordFieldPlaceholder')}
                  disabled={passwordDisabled}
                  aria-label={uiString(chatLang, 'passwordFieldPlaceholder')}
                  data-testid="onboarding-terminal-password-input"
                  className={cn(
                    'min-h-11 w-full min-w-0 bg-transparent py-2 text-sm leading-relaxed sm:text-base',
                    passwordDisabled && 'opacity-50'
                  )}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                />
              </OnboardingTerminalCommandLine>
              <Button
                type="button"
                className="min-h-11 w-full"
                disabled={loading || passwordDraft.length < 8}
                onClick={() => onSubmitPassword()}
              >
                {uiString(chatLang, 'savePassword')}
              </Button>
            </div>
            {error ? (
              <div role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
                <p>{error}</p>
              </div>
            ) : null}
          </div>
        ) : state.phase === 'account_email' && !browsingHistory ? (
          <OnboardingTerminalVisualStage
            prompt={displayPrompt || '…'}
            compact={terminalCompact}
          >
            {!state.socialProfileEditMode ? (
              <OnboardingSocialProviders
                language={chatLang}
                state={state}
                messages={messages}
                screen={screen}
                disabled={loading || launching || brandImageBusy}
              />
            ) : null}
            <OnboardingTerminalPrompt
              embedded
              prompt={displayPrompt || '…'}
              placeholder={composerPlaceholder}
              readOnlyAnswer={historyAnswer}
              inputValue={input}
              onInputChange={onInputChange}
              onSubmit={(msg) => {
                onInputChange('');
                sendChat(msg);
              }}
              inputDisabled={loading || launching || brandImageBusy}
              showCursor={!browsingHistory}
              maxLength={composerMaxLength}
              quickOptions={visibleOptions}
              quickOptionsHint={phaseOptions.hint}
              quickOptionsVariant={phaseOptions.variant}
              quickOptionsDisabled={loading || launching || brandImageBusy}
              onQuickPick={onQuickPick}
              error={error}
              errorDebug={errorDebug}
              showDebugErrors={showDebugErrors}
              chatLang={chatLang}
              focusInput={autoFocusTextarea}
              compact={terminalCompact}
            />
          </OnboardingTerminalVisualStage>
        ) : (
          <OnboardingTerminalPrompt
            prompt={displayPrompt || '…'}
            placeholder={composerPlaceholder}
            readOnlyAnswer={historyAnswer}
            inputValue={input}
            onInputChange={onInputChange}
            onSubmit={(msg) => {
              onInputChange('');
              sendChat(msg);
            }}
            inputDisabled={
              loading ||
              launching ||
              brandImageBusy ||
              state.phase === 'account_password' ||
              state.phase === 'social_confirm'
            }
            showCursor={!browsingHistory}
            maxLength={composerMaxLength}
            quickOptions={
              browsingHistory ||
              state.phase === 'optional_extras' ||
              state.phase === 'feature_consent'
                ? []
                : visibleOptions
            }
            quickOptionsHint={phaseOptions.hint}
            quickOptionsVariant={phaseOptions.variant}
            quickOptionsDisabled={loading || launching || brandImageBusy}
            onQuickPick={onQuickPick}
            error={browsingHistory ? null : error}
            errorDebug={errorDebug}
            showDebugErrors={showDebugErrors}
            chatLang={chatLang}
            focusInput={autoFocusTextarea}
            compact={terminalCompact}
          />
        )}
      </div>

      {showImageUploadLimits ? (
        <ImageUploadLimitsHint
          id="onboarding-image-upload-limits"
          lang={imageUploadLang}
          className="mx-auto w-full max-w-xl px-3 pb-2 text-[11px] text-[var(--terminal-muted)]"
        />
      ) : null}

      <OnboardingTerminalFooter
        language={chatLang}
        backDisabled={backDisabled}
        nextDisabled={nextDisabled}
        onBack={onBack}
        onNext={onNext}
      />

      <input
        ref={logoFileRef}
        type="file"
        accept={ONBOARDING_IMAGE_UPLOAD_ACCEPT}
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onImageFile(file, 'logo');
        }}
      />
      <input
        ref={productFileRef}
        type="file"
        accept={ONBOARDING_IMAGE_UPLOAD_ACCEPT}
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onImageFile(file, 'product');
        }}
      />
      <input
        ref={bannerFileRef}
        type="file"
        accept={ONBOARDING_IMAGE_UPLOAD_ACCEPT}
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onImageFile(file, 'banner');
        }}
      />

      <OnboardingTerminalLogPanel
        open={terminalChatOpen}
        onClose={onTerminalChatToggle}
        chatLang={chatLang}
        state={state}
        messages={props.messages}
        loading={loading}
        launching={launching}
        siteLaunched={siteLaunched}
        showCloneSite={showCloneSite}
        onCloneSite={onCloneSite}
        onStartOver={onStartOver}
        onSendChat={sendChat}
        goToScreen={goToScreen}
        summary={summary.map((r) => ({ label: r.label, value: r.value ?? '' }))}
        speakEnabled={speakEnabled}
        onSpeakEnabledChange={onSpeakEnabledChange}
        composerValue={input}
        onComposerChange={onInputChange}
        composerMaxLength={composerMaxLength}
        lastAssistantText={lastAssistantText}
        onSelectPlan={handleSelectPlan}
        onBillingIntervalChange={(interval: BillingInterval) =>
          setState((prev) => ({ ...prev, billingPlanInterval: interval }))
        }
      />

      <OnboardingTerminalPreviewPanel
        open={terminalPreviewOpen}
        onClose={onTerminalPreviewToggle}
        lang={props.imageUploadLang}
        layout={previewLayoutResolved}
        primary={previewPrimary}
        accent={previewAccent}
        headerVariant={previewHeaderVariant || state.headerVariant || 'balanced'}
        footerVariant={previewFooterVariant || state.footerVariant || 'standard'}
        ownerContent={ownerPreviewContent}
      />
    </div>
  );
}