'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Rocket, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  emptyOnboardingState,
  type ChatMessage,
  type OnboardingState,
} from '@/lib/onboarding/types';
import { cn } from '@/lib/utils';
import type { StoreLayoutId } from '@/lib/site-config';
import { auth } from '@/lib/api';
import {
  loadOnboardingProgress,
  saveOnboardingProgress,
  type OnboardingScreen,
} from '@/lib/onboarding/onboarding-persist';
import {
  buildFreshOnboardingBootstrap,
  clearOnboardingClientStorage,
  deleteOnboardingProgressRequest,
} from '@/lib/onboarding/onboarding-reset';
import {
  clearTransientOnboardingState,
  initialOnboardingSessionToken,
  nextOnboardingSessionToken,
  shouldApplyOnboardingSession,
} from '@/lib/onboarding/onboarding-transient';
import { launchStepLabel, uiString } from '@/lib/i18n/onboarding-ui';
import { storeLayoutLabel } from '@/lib/i18n/onboarding-assistant-copy';
import { ONLINE_ONLY_ADDRESS_OPTION } from '@/lib/onboarding/onboarding-address';
import { onboardingAnswerReviewEntryAllowed } from '@/lib/onboarding/onboarding-answer-review-entry';
import { onboardingProgressSetupTitle } from '@/lib/i18n/onboarding-progress-sections';
import { VoiceChatControls } from '@/components/chat/voice-chat-controls';
import {
  languageQuickReplyLabels,
  seedOpeningMessages,
} from '@/lib/onboarding/opening-turn';
import { BuilderChatComposer } from '@/components/chat/builder-chat-composer';
import { dispatchAiUsageRefresh } from '@/lib/ai/ai-usage-events';
import {
  ONBOARDING_IMAGE_UPLOAD_ACCEPT,
  isAllowedOnboardingImageDataUrl,
  validateImageUploadFile,
} from '@/lib/onboarding/onboarding-image-file-validation';
import {
  imageUploadRejectAlertMessage,
  imageUploadStoreFailedMessage,
} from '@/lib/i18n/image-upload-messages';
import { isScriptedChatLang, type ScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';
import { ImageUploadLimitsHint } from '@/components/ui/image-upload-limits-hint';
import { onboardingImageUploadLimitsVisible } from '@/lib/onboarding/onboarding-image-upload-limits-visible';
import { userMessageDisplayText } from '@/lib/onboarding/onboarding-user-message';
import {
  activeBrandImageGenerationKind,
  brandImageGenerationInFlight,
  brandImageGenerationStartedAt,
  shouldShowBrandImageGenerationError,
} from '@/lib/onboarding/brand-image-generation';
import { useOnboardingBrandImageGeneration } from '@/lib/onboarding/use-onboarding-brand-image-generation';
import { resolveOnboardingScreenAfterTurn } from '@/lib/onboarding/onboarding-screen-after-turn';
import { OnboardingOptionalExtrasPanel } from '@/components/onboarding/onboarding-optional-extras-panel';
import { OPTIONAL_EXTRAS_SKIP_TOKEN } from '@/lib/onboarding/optional-extras';
import { OnboardingImageGenerationError } from '@/components/onboarding/onboarding-image-generation-error';
import { ChatQuickOptions } from '@/components/chat/chat-quick-options';
import {
  normalizeOnboardingQuickReply,
  onboardingOptionsForPhase,
} from '@/lib/onboarding/onboarding-options';
import { onboardingInputPlaceholder } from '@/lib/onboarding/onboarding-input-placeholder';
import {
  clampLogoGenerationNotesInput,
  LOGO_GENERATION_NOTES_MAX_LENGTH,
  logoGenerationNotesCountTone,
} from '@/lib/onboarding/logo-generation-notes';
import { fetchBrandImageCandidateDataUrl } from '@/lib/onboarding/onboarding-brand-image-candidate-client';
import {
  mergeOnboardingStates,
  sanitizeOnboardingMessagesForServer,
  prepareOnboardingStateForDraftPersistence,
} from '@/lib/onboarding/sanitize-draft';
import { putOnboardingProgressToServer } from '@/lib/onboarding/onboarding-progress-sync';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { ensureLanguageFirst, mustChooseLanguageFirst } from '@/lib/onboarding/language-gate';
import {
  isQuickReplyAllowedForState,
  pickNewestOnboardingSnapshot,
  prepareOutboundChatMessage,
  repairOnboardingRestore,
  serverDraftToPersisted,
} from '@/lib/onboarding/onboarding-restore';
import { normalizeOnboardingMessages } from '@/lib/onboarding/onboarding-chat-sanitize';
import {
  canonicalizeOnboardingOption,
  localizeOnboardingOption,
} from '@/lib/i18n/onboarding-option-copy';
import { OnboardingBrandImagePicker } from '@/components/onboarding/onboarding-brand-image-picker';
import { OnboardingBrandImageProgress } from '@/components/onboarding/onboarding-brand-image-progress';
import { OnboardingTerminalShell } from '@/components/onboarding/onboarding-terminal-shell';
import { onboardingChatTurns } from '@/lib/onboarding/onboarding-chat-turns';
import { OnboardingTerminalWizardView } from '@/components/onboarding/onboarding-terminal-wizard-view';
import { useOnboardingVisualViewport } from '@/lib/onboarding/use-onboarding-visual-viewport';
import { useWalkthroughControls } from '@/components/onboarding/walkthrough-controls';
import { OnboardingChatMessageList } from '@/components/onboarding/onboarding-chat-message-list';
import { ONBOARDING_CHANGE_PLAN_TOKEN } from '@/lib/onboarding/onboarding-plan-selection';
import { REGEN_LOGO_TOKEN } from '@/lib/onboarding/onboarding-logo-generation-turn';
import {
  brandImageGenerationChargesUsage,
  brandImageJobChargesUsage,
} from '@/lib/onboarding/brand-image-generation-billing';
import { REGEN_BANNER_TOKEN } from '@/lib/onboarding/onboarding-banner-generation-turn';
import type { AiPlanId } from '@/config/ai-allowances';
import { planDisplayTitle } from '@/lib/onboarding/onboarding-plan-selection';
import { OnboardingColorPicker } from '@/components/onboarding/onboarding-color-picker';
import { OnboardingLayoutPicker } from '@/components/onboarding/onboarding-layout-picker';
import {
  BrandColorsConfirmationBar,
  LayoutConfirmationBar,
} from '@/components/onboarding/onboarding-design-confirmation-bar';
import {
  BRAND_COLORS_CONTINUE,
  BRAND_COLORS_UNDO,
  isBrandColorProtocolMessage,
  LAYOUT_CONTINUE,
  LAYOUT_UNDO,
  shouldShowBrandColorsUi,
} from '@/lib/onboarding/brand-colors-protocol';
import { OnboardingReviewPanel } from '@/components/onboarding/onboarding-review-panel';
import { OnboardingAnswerReviewPanel } from '@/components/onboarding/onboarding-answer-review-panel';
import { OnboardingSidebarPreview } from '@/components/onboarding/onboarding-sidebar-preview';
import { onboardingOwnerPreviewContent } from '@/lib/onboarding/onboarding-owner-preview-content';
import { useOnboardingChatScroll } from '@/lib/onboarding/use-onboarding-chat-scroll';
import { scrollChatContainerToBottom } from '@/lib/onboarding/onboarding-chat-scroll';
import { onboardingLaunchRequestPlan } from '@/lib/onboarding/onboarding-launch-client';
import {
  canOfferOnboardingSiteClone,
  onboardingCapturedDetailsFromState,
  type OnboardingCloneSiteCredentials,
} from '@/lib/onboarding/onboarding-required-details';
import { persistOwnerLaunchSessionForDashboard } from '@/lib/owner/owner-auth-tokens';
import {
  applyImageUploadToState,
  imageUploadChatLabel,
  resolveOnboardingImageUploadKind,
  type OnboardingImageUploadKind,
} from '@/lib/onboarding/onboarding-image-upload-turn';
import {
  isDataImageUrl,
  loadOnboardingImageAttachments,
  stashOnboardingImageAttachment,
} from '@/lib/onboarding/onboarding-image-attachments';
import { onboardingMessagesForScriptedApi } from '@/lib/onboarding/onboarding-chat-image-sanitize';
import { hydrateOnboardingBrandImagesFromLocal } from '@/lib/onboarding/onboarding-brand-image-hydrate';
import {
  clearBrandImageCursorJobStorage,
  readBrandImageCursorJob,
} from '@/lib/onboarding/onboarding-brand-image-job-storage';
import { brandImageCursorJobIsStale } from '@/lib/onboarding/brand-image-job-client';
import { mergeOnboardingStatePreservingBrowserFields } from '@/lib/onboarding/onboarding-browser-owned-state';
import { resolveOnboardingStateForLaunch } from '@/lib/onboarding/onboarding-launch-state';
import {
  buildOnboardingLaunchDiagnostics,
  logOnboardingLaunchDiagnostics,
} from '@/lib/onboarding/onboarding-launch-diagnostics';
import {
  clearOwnerLaunchSession,
  mergeOwnerLaunchSessionIntoState,
} from '@/lib/onboarding/onboarding-owner-launch-session';
import {
  OWNER_ACCOUNT_LAUNCH_REVIEW_FOCUS,
  type ReviewFocusTarget,
} from '@/lib/onboarding/onboarding-review-focus';
import { onboardingStateAfterRegistrationCheck } from '@/lib/onboarding/onboarding-registration-client';
import { useOnboardingShowDebugErrors } from '@/lib/onboarding/use-onboarding-show-debug-errors';
import type { OnboardingApiMeta, OnboardingClientDebugError } from '@/lib/onboarding/onboarding-debug-types';
import {
  debugErrorFromApi,
} from '@/lib/onboarding/onboarding-debug-client';
import {
  logOnboardingGenerationFailure,
  onboardingFailureChatLine,
  onboardingFailureDebug,
} from '@/lib/onboarding/onboarding-generation-client';
import { OnboardingDebugErrorToggle } from '@/components/onboarding/onboarding-debug-error-toggle';
import {
  onboardingStateWithSocialSession,
  socialConfirmAssistantMessage,
} from '@/lib/onboarding/onboarding-social-flow';
import {
  socialConfirmEditLabel,
  socialConfirmYesLabel,
} from '@/lib/onboarding/social-auth-tokens';
import type { SocialSessionPublic } from '@/lib/server/social-auth-types';

type Screen = OnboardingScreen;

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function progressDemoActive(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('demo') === 'progress';
}

function restoredProgress() {
  if (progressDemoActive()) return null;
  return loadOnboardingProgress();
}

function bootstrapFromLocal() {
  const initial = restoredProgress();
  if (!initial?.state) {
    return {
      screen: 'chat' as Screen,
      messages: seedOpeningMessages(),
      state: emptyOnboardingState(),
      quickReplies: languageQuickReplyLabels(),
    };
  }
  const merged = hydrateOnboardingBrandImagesFromLocal({
    ...emptyOnboardingState(),
    ...initial.state,
    products: initial.state.products || [],
  });
  const gated = ensureLanguageFirst(merged, initial.messages || []);
  const messages = normalizeOnboardingMessages(gated.messages, {
    chatLanguage: merged.chatLanguage,
    phase: merged.phase,
  });
  const screen = (
    initial.screen && initial.screen !== 'progress' ? initial.screen : 'chat'
  ) as Screen;
  const repaired = repairOnboardingRestore({
    state: gated.state,
    messages,
    quickReplies: initial.quickReplies ?? gated.quickReplies ?? undefined,
    screen,
  });
  return {
    screen: repaired.screen,
    messages: repaired.messages,
    state: repaired.state,
    quickReplies: repaired.quickReplies,
  };
}

export function OnboardingApp({
  walkthroughLang = 'en',
  onCloneSite,
}: {
  walkthroughLang?: ScriptedChatLang;
  onCloneSite?: (credentials: OnboardingCloneSiteCredentials) => void;
} = {}) {
  const { terminalCompact } = useOnboardingVisualViewport(true);
  const [clientReady, setClientReady] = useState(false);
  const [progressHydrated, setProgressHydrated] = useState(() => progressDemoActive());
  const [screen, setScreen] = useState<Screen>(() =>
    progressDemoActive() ? 'progress' : 'chat'
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() => seedOpeningMessages());
  const [state, setState] = useState<OnboardingState>(() => emptyOnboardingState());
  const [launchErrorCode, setLaunchErrorCode] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [quickReplies, setQuickReplies] = useState<string[]>(() => languageQuickReplyLabels());
  const [passwordDraft, setPasswordDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [progressSteps, setProgressSteps] = useState<
    { label: string; state: string; detail?: string }[]
  >(() =>
    progressDemoActive()
      ? [
          { label: 'Backend setup', state: 'done' },
          { label: 'Commit site config', state: 'done' },
          { label: 'Vercel deploy', state: 'running' },
        ]
      : []
  );
  const [error, setError] = useState<string | null>(null);
  const [launchInfo, setLaunchInfo] = useState<string | null>(null);
  const [errorDebug, setErrorDebug] = useState<OnboardingClientDebugError | null>(null);
  const { showDebugErrors, ingestOnboardingApiMeta } = useOnboardingShowDebugErrors();
  const showDebugErrorsRef = useRef(showDebugErrors);
  useEffect(() => {
    showDebugErrorsRef.current = showDebugErrors;
  }, [showDebugErrors]);
  const [speakEnabled, setSpeakEnabled] = useState(false);
  const [lastAssistantText, setLastAssistantText] = useState<string>();
  const [expectedVersion, setExpectedVersion] = useState<number | null>(() =>
    progressDemoActive() ? 1234567890 : null
  );
  const [siteLaunched, setSiteLaunched] = useState(false);
  const { scrollRef: messagesScrollRef, onMessagesScroll } = useOnboardingChatScroll(messages);
  const cardContentRef = useRef<HTMLDivElement>(null);
  const passwordPanelRef = useRef<HTMLDivElement>(null);
  const hydratedServer = useRef(false);
  const logoFileRef = useRef<HTMLInputElement>(null);
  const bannerFileRef = useRef<HTMLInputElement>(null);
  const productFileRef = useRef<HTMLInputElement>(null);
  const onboardingStateRef = useRef(state);

  useLayoutEffect(() => {
    if (state.phase !== 'account_password') return;
    const scrollEl = messagesScrollRef.current;
    const panel = passwordPanelRef.current;
    if (panel) {
      panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } else if (scrollEl) {
      scrollChatContainerToBottom(scrollEl, 'smooth');
    }
  }, [state.phase, messages.length]);

  useLayoutEffect(() => {
    if (state.phase !== 'optional_extras' && state.phase !== 'feature_consent') return;
    const card = cardContentRef.current;
    if (card) card.scrollTop = 0;
  }, [state.phase]);

  useEffect(() => {
    const resetCardScrollIfKeyboardClosed = () => {
      window.requestAnimationFrame(() => {
        const card = cardContentRef.current;
        if (!card || card.scrollTop <= 0) return;
        const vv = window.visualViewport;
        const inner = window.innerHeight;
        const height = vv?.height ?? inner;
        if (height >= inner * 0.92) {
          card.scrollTop = 0;
        }
      });
    };
    window.addEventListener('focusout', resetCardScrollIfKeyboardClosed);
    window.addEventListener('orientationchange', resetCardScrollIfKeyboardClosed);
    return () => {
      window.removeEventListener('focusout', resetCardScrollIfKeyboardClosed);
      window.removeEventListener('orientationchange', resetCardScrollIfKeyboardClosed);
    };
  }, []);
  onboardingStateRef.current = state;

  const showCloneSite = useMemo(() => canOfferOnboardingSiteClone(state), [state]);
  const syncOwnerLaunchSession = useCallback((partial: OnboardingState) => {
    const merged = mergeOwnerLaunchSessionIntoState(partial);
    const email = (merged.email || merged.contactEmail)?.trim();
    if (!email || !merged.accessToken || !merged.backendCompanyId) return;
    persistOwnerLaunchSessionForDashboard({
      email,
      accessToken: merged.accessToken,
      refreshToken: merged.refreshToken,
      backendCompanyId: merged.backendCompanyId,
    });
  }, []);
  const handleCloneSite = useCallback(() => {
    if (!onCloneSite) return;
    const launchReady = mergeOwnerLaunchSessionIntoState(state);
    syncOwnerLaunchSession(launchReady);
    const captured = onboardingCapturedDetailsFromState(launchReady);
    if (!captured) return;
    const accountEmail = launchReady.email?.trim();
    if (!accountEmail) return;
    const companyName = launchReady.companyName?.trim();
    if (!companyName) return;
    const contactEmail = (launchReady.contactEmail || launchReady.email)?.trim();
    if (!contactEmail) return;
    const password = launchReady.password?.trim() || passwordDraft.trim() || undefined;
    onCloneSite({
      captured,
      accountEmail,
      password,
      firstName: launchReady.firstName?.trim(),
      lastName: launchReady.lastName?.trim(),
      companyName,
      contactEmail,
      wizardState: launchReady,
    });
  }, [onCloneSite, passwordDraft, state, syncOwnerLaunchSession]);
  const launchInFlightRef = useRef(false);
  const sendChatInFlight = useRef(false);
  const chatAbortRef = useRef<AbortController | null>(null);
  const onboardingSessionRef = useRef(initialOnboardingSessionToken());
  const [previewColours, setPreviewColours] = useState<{ primary: string; accent: string } | null>(
    null
  );
  const [previewLayout, setPreviewLayout] = useState<StoreLayoutId | null>(null);
  const [previewHeaderVariant, setPreviewHeaderVariant] = useState<
    import('@/lib/site-config').HeaderVariantId | null
  >(null);
  const [previewFooterVariant, setPreviewFooterVariant] = useState<
    import('@/lib/site-config').FooterVariantId | null
  >(null);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewSavedFlash, setReviewSavedFlash] = useState(false);
  const [reviewFocus, setReviewFocus] = useState<ReviewFocusTarget | null>(null);
  const [terminalChatOpen, setTerminalChatOpen] = useState(false);
  const [terminalPreviewOpen, setTerminalPreviewOpen] = useState(false);
  const [historyBrowseIndex, setHistoryBrowseIndex] = useState<number | null>(null);

  const handleColourPreview = useCallback((primary: string, accent: string) => {
    setPreviewColours((prev) =>
      prev?.primary === primary && prev?.accent === accent ? prev : { primary, accent }
    );
  }, []);

  const handleLayoutLivePreview = useCallback(
    (payload: {
      layout: StoreLayoutId;
      headerVariant: import('@/lib/site-config').HeaderVariantId;
      footerVariant: import('@/lib/site-config').FooterVariantId;
    }) => {
      setPreviewLayout((prev) => (prev === payload.layout ? prev : payload.layout));
      setPreviewHeaderVariant(payload.headerVariant);
      setPreviewFooterVariant(payload.footerVariant);
    },
    []
  );

  const applyOnboardingClientFailure = useCallback(
    (
      friendly: string,
      res: Response,
      data: (OnboardingApiMeta & { error?: string; code?: string }) | null
    ) => {
      if (data) ingestOnboardingApiMeta(data);
      const enabled = data?.showDebugErrors ?? showDebugErrorsRef.current;
      const debug = data
        ? onboardingFailureDebug(enabled, {
            ...data,
            httpStatus: res.status,
            error: data.error ?? friendly,
          })
        : null;
      logOnboardingGenerationFailure('chat', {
        httpStatus: res.status,
        code: data?.code,
        friendly,
        debug,
      });
      const displayMessage =
        enabled && debug
          ? onboardingFailureChatLine(Boolean(enabled), friendly, debug)
          : friendly;
      setError(displayMessage);
      setErrorDebug(debug);
    },
    [ingestOnboardingApiMeta]
  );

  const persistReviewDraft = useCallback(
    async (draftState: OnboardingState, screen: OnboardingScreen = 'review') => {
      saveOnboardingProgress({ state: draftState, messages, screen });
      const tokens = auth.getTokens();
      const companyId = typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
      if (companyId) headers['X-Company-Id'] = companyId;
      const res = await fetch('/api/onboarding/progress', {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          state: prepareOnboardingStateForDraftPersistence(draftState),
          messages: sanitizeOnboardingMessagesForServer(messages),
          screen,
        }),
      });
      const data = (await res.json().catch(() => null)) as (OnboardingApiMeta & {
        error?: string;
        code?: string;
      }) | null;
      if (!res.ok) {
        applyOnboardingClientFailure(
          data?.error ||
            'Could not save onboarding progress on the server. Your answers are still kept in this browser.',
          res,
          data
        );
        throw new Error(data?.code || 'draft_save_failed');
      }
      ingestOnboardingApiMeta(data);
    },
    [applyOnboardingClientFailure, ingestOnboardingApiMeta, messages]
  );

  const saveReviewProgress = useCallback(async () => {
    setReviewSaving(true);
    const draftState = onboardingStateRef.current;
    try {
      setError(null);
      setErrorDebug(null);
      await persistReviewDraft(draftState, 'review');
      setReviewSavedFlash(true);
      window.setTimeout(() => setReviewSavedFlash(false), 2500);
    } catch {
      // applyOnboardingClientFailure already set error + debug
    } finally {
      setReviewSaving(false);
    }
  }, [persistReviewDraft]);

  const walkthroughControls = useWalkthroughControls();
  // Chrome language: the wizard's chosen language; before that question is answered,
  // the language picked in the walkthrough. Conversation logic keeps using state.chatLanguage.
  const chatLang =
    state.chatLanguage && state.chatLanguage !== 'other'
      ? state.chatLanguage
      : state.chatLanguage === 'other'
        ? 'en'
        : walkthroughLang;

  // A language answered in the wizard becomes the remembered walkthrough language,
  // so "How it works" and the reopened walkthrough follow the wizard from then on.
  const setWalkthroughLang = walkthroughControls?.setLang;
  const chosenChatLanguage = state.chatLanguage;
  useEffect(() => {
    if (!setWalkthroughLang || !isScriptedChatLang(chosenChatLanguage)) return;
    if (chosenChatLanguage !== walkthroughLang) setWalkthroughLang(chosenChatLanguage);
  }, [chosenChatLanguage, setWalkthroughLang, walkthroughLang]);

  const showImageUploadLimits = useMemo(
    () => onboardingImageUploadLimitsVisible(state),
    [state]
  );

  // Quick-option hints and the composer placeholder are chrome too: before the wizard's
  // language question is answered they use the walkthrough language. Display only.
  const chromeState = useMemo(
    () => (state.chatLanguage ? state : { ...state, chatLanguage: chatLang }),
    [state, chatLang]
  );
  const phaseOptions = useMemo(
    () => onboardingOptionsForPhase(state.phase, chromeState),
    [state.phase, chromeState]
  );
  const composerPlaceholder = useMemo(
    () => onboardingInputPlaceholder(chromeState),
    [chromeState]
  );

  const isBrandNotesStep =
    state.phase === 'logo' &&
    (state.brandingStep === 'logo_describe' || state.brandingStep === 'banner_describe');
  const composerMaxLength = isBrandNotesStep ? LOGO_GENERATION_NOTES_MAX_LENGTH : undefined;
  const composerCharTone = isBrandNotesStep
    ? logoGenerationNotesCountTone(input.length)
    : 'default';

  const onComposerInputChange = useCallback(
    (value: string) => {
      if (composerMaxLength) {
        setInput(clampLogoGenerationNotesInput(value));
        return;
      }
      setInput(value);
    },
    [composerMaxLength]
  );

  const brandImageBusy = useMemo(() => brandImageGenerationInFlight(state), [state]);

  const brandImageStartedAt = useMemo(
    () => brandImageGenerationStartedAt(state),
    [state]
  );

  const brandImageErrorVisible = useMemo(
    () => shouldShowBrandImageGenerationError(state),
    [state]
  );

  const { regenerateBrandImages, resetBrandImageClient, failBrandImageGeneration } =
    useOnboardingBrandImageGeneration({
      state,
      setState,
      messages,
      screen,
      onboardingStateRef,
      onboardingSessionRef,
      setLoading,
      setQuickReplies,
      setMessages,
      showDebugErrorsRef,
      ingestOnboardingApiMeta,
    });

  const visibleOptions = useMemo(() => {
    if (brandImageErrorVisible) return [];
    if (brandImageBusy) return [];
    const labels =
      quickReplies.length > 0 ? quickReplies : phaseOptions.options;
  return labels
    .filter((label) => isQuickReplyAllowedForState(label, state))
    .map((label) => ({ label }));
  }, [brandImageBusy, brandImageErrorVisible, phaseOptions.options, quickReplies, state]);

  const abortOnboardingInFlightUi = useCallback(() => {
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    resetBrandImageClient();
    sendChatInFlight.current = false;
    setLoading(false);
  }, [resetBrandImageClient]);

  const invalidateOnboardingSession = useCallback(() => {
    onboardingSessionRef.current = nextOnboardingSessionToken(onboardingSessionRef.current);
    return onboardingSessionRef.current;
  }, []);

  const hardResetOnboardingSession = useCallback(() => {
    invalidateOnboardingSession();
    abortOnboardingInFlightUi();
  }, [abortOnboardingInFlightUi, invalidateOnboardingSession]);

  const updateState = useCallback(
    (next: OnboardingState) => {
      onboardingStateRef.current = next;
      setState(next);
      saveOnboardingProgress({ state: next, messages, screen });
    },
    [messages, screen]
  );

  const goToScreen = useCallback(
    (next: Screen) => {
      setScreen(next);
      saveOnboardingProgress({ state: onboardingStateRef.current, messages, screen: next });
    },
    [messages]
  );

  const startOver = useCallback(async () => {
    if (!window.confirm(uiString(chatLang, 'startOverConfirm'))) return;
    hardResetOnboardingSession();
    clearOnboardingClientStorage();
    try {
      await deleteOnboardingProgressRequest();
    } catch {
      // local reset still proceeds
    }
    try {
      await fetch('/api/auth/social/session', { method: 'DELETE', credentials: 'include' });
    } catch {
      // ignore
    }
    const fresh = buildFreshOnboardingBootstrap();
    setState(fresh.state);
    setMessages(fresh.messages);
    setScreen(fresh.screen);
    setQuickReplies(fresh.quickReplies);
    setInput('');
    setPasswordDraft('');
    setError(null);
    setErrorDebug(null);
    setLaunchErrorCode(null);
    setLastAssistantText(fresh.messages[0]?.content);
    saveOnboardingProgress({
      state: fresh.state,
      messages: fresh.messages,
      screen: fresh.screen,
    });
  }, [chatLang, hardResetOnboardingSession]);

  const postChatTurn = useCallback(
    async (
      apiMessages: ChatMessage[],
      nextState: OnboardingState,
      displayMessages?: ChatMessage[]
    ) => {
      const uiMessages = displayMessages ?? apiMessages;
      const session = onboardingSessionRef.current;
      const controller = new AbortController();
      chatAbortRef.current = controller;
      setLoading(true);
      try {
        const res = await fetch('/api/onboarding/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: apiMessages, state: nextState }),
          signal: controller.signal,
        });
        const data = (await res.json()) as OnboardingApiMeta & {
          assistantMessage?: string;
          error?: string;
          code?: string;
          state?: OnboardingState;
          quickReplies?: string[];
          embedPricingPlans?: boolean;
          pricingPlansSelectable?: boolean;
          pricingPlans?: unknown;
          pricingPlansLead?: string;
          selectedBillingPlanId?: AiPlanId;
          validationError?: boolean;
        };
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (!res.ok) {
          const friendly = data.error || 'Chat failed. Please try again.';
          applyOnboardingClientFailure(friendly, res, data);
          const showDebug = Boolean(data.showDebugErrors) || showDebugErrorsRef.current;
          const debug = onboardingFailureDebug(showDebug, { ...data, httpStatus: res.status }, res);
          if (showDebug && debug) {
            const line = onboardingFailureChatLine(showDebug, friendly, debug);
            setMessages([
              ...uiMessages,
              {
                id: uid(),
                role: 'assistant',
                content: line,
                createdAt: Date.now(),
              },
            ]);
          }
          return;
        }
        ingestOnboardingApiMeta(data);
        const assistantText = data.assistantMessage?.trim() ?? '';
        const lastScriptedUser = [...apiMessages].reverse().find((m) => m.role === 'user');
        const userOutbound = lastScriptedUser?.content ?? '';
        let nextOnboardingState = mergeOnboardingStatePreservingBrowserFields(
          nextState,
          data.state as OnboardingState
        );
        if (mustChooseLanguageFirst(nextOnboardingState)) {
          nextOnboardingState = clearTransientOnboardingState(nextOnboardingState);
        }
        const validationTurn = data.validationError === true;

        if (validationTurn) {
          setError(assistantText);
          setErrorDebug(null);
          setState(nextOnboardingState);
          const nextOpts = onboardingOptionsForPhase(nextOnboardingState.phase, nextOnboardingState);
          const nextQuickReplies = Array.isArray(data.quickReplies)
            ? data.quickReplies
            : nextOpts.options;
          setQuickReplies(nextQuickReplies);
          saveOnboardingProgress({
            state: nextOnboardingState,
            messages: uiMessages,
            screen,
            quickReplies: nextQuickReplies,
          });
          dispatchAiUsageRefresh();
          return;
        }

        setError(null);
        setErrorDebug(null);
        const assistantMsg: ChatMessage | null = assistantText
          ? {
              id: uid(),
              role: 'assistant',
              content: assistantText,
              createdAt: Date.now(),
              embedPricingPlans: data.embedPricingPlans,
              pricingPlansSelectable: data.pricingPlansSelectable,
              pricingPlans: data.pricingPlans as ChatMessage['pricingPlans'],
              pricingPlansLead: data.pricingPlansLead,
            }
          : null;
        const withAssistant = assistantMsg ? [...uiMessages, assistantMsg] : uiMessages;
        const nextScreen = resolveOnboardingScreenAfterTurn({
          currentScreen: screen,
          previousPhase: state.phase,
          nextPhase: nextOnboardingState.phase,
          userOutbound,
          answerReviewCompleted: Boolean(nextOnboardingState.answerReview?.completed),
        }) as Screen;
        setState(nextOnboardingState);
        setMessages(withAssistant);
        const nextOpts = onboardingOptionsForPhase(nextOnboardingState.phase, nextOnboardingState);
        const nextQuickReplies = Array.isArray(data.quickReplies)
          ? data.quickReplies
          : nextOpts.options;
        setQuickReplies(nextQuickReplies);
        setLastAssistantText(assistantText || data.assistantMessage);
        setScreen(nextScreen);
        saveOnboardingProgress({
          state: nextOnboardingState,
          messages: withAssistant,
          screen: nextScreen,
          quickReplies: nextQuickReplies,
        });
        dispatchAiUsageRefresh();
      } catch (err) {
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        const friendly = 'Chat failed. Please try again.';
        logOnboardingGenerationFailure('chat', {
          code: 'network_error',
          message: err instanceof Error ? err.message : String(err),
        });
        setError(friendly);
        setErrorDebug(
          showDebugErrorsRef.current
            ? { code: 'network_error', message: err instanceof Error ? err.message : 'network_error' }
            : null
        );
      } finally {
        if (chatAbortRef.current === controller) chatAbortRef.current = null;
        if (shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
          setLoading(false);
        }
      }
    },
    [applyOnboardingClientFailure, ingestOnboardingApiMeta, screen, state.phase]
  );

  const handlePlanChange = useCallback(
    (planId: AiPlanId) => {
      setState((prev) => {
        const next = { ...prev, billingPlanId: planId };
        saveOnboardingProgress({
          state: next,
          messages,
          screen,
        });
        return next;
      });
    },
    [messages, screen]
  );

  const handleOptionalExtrasDraft = useCallback(
    (nextState: OnboardingState) => {
      setState(nextState);
      saveOnboardingProgress({
        state: nextState,
        messages,
        screen,
      });
      void fetch('/api/onboarding/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state: nextState,
          messages,
          screen,
        }),
      }).catch(() => {
        // local progress already saved; server draft is best-effort until owner auth
      });
    },
    [messages, screen]
  );

  const submitOptionalExtras = useCallback(
    (nextState: OnboardingState, outboundToken: string) => {
      const userMsg: ChatMessage = {
        id: uid(),
        role: 'user',
        content:
          outboundToken === OPTIONAL_EXTRAS_SKIP_TOKEN
            ? uiString(chatLang, 'optionalExtrasSkip')
            : uiString(chatLang, 'optionalExtrasContinue'),
        createdAt: Date.now(),
      };
      const nextMessages = [...messages, userMsg];
      setMessages(nextMessages);
      void postChatTurn(
        nextMessages.map((m) =>
          m.id === userMsg.id ? { ...m, content: outboundToken } : m
        ),
        nextState,
        nextMessages
      );
    },
    [chatLang, messages, postChatTurn]
  );

  const openBrandImageFilePicker = useCallback((kind: 'logo' | 'banner') => {
    setInput('');
    if (kind === 'banner') {
      bannerFileRef.current?.click();
    } else {
      logoFileRef.current?.click();
    }
  }, []);

  const sendOnboardingImageUpload = useCallback(
    async (dataUrl: string, kind: OnboardingImageUploadKind) => {
      if (!dataUrl || loading || sendChatInFlight.current) return;
      if (state.phase === 'account_password') return;
      let attachmentId: string;
      try {
        attachmentId = await stashOnboardingImageAttachment(dataUrl, kind);
      } catch (err) {
        // Not stored: after a reload the image would be gone, so stop here and say so.
        setError(
          imageUploadStoreFailedMessage(
            imageUploadLang,
            err instanceof Error ? err.message : String(err)
          )
        );
        return;
      }
      const nextState = applyImageUploadToState(state, kind, dataUrl);
      const userMsg: ChatMessage = {
        id: uid(),
        role: 'user',
        content: imageUploadChatLabel(chatLang, kind),
        createdAt: Date.now(),
        imageAttachmentId: attachmentId,
        imageAttachmentKind: kind,
      };
      const nextMessages = [...messages, userMsg];
      setState(nextState);
      setMessages(nextMessages);
      saveOnboardingProgress({ state: nextState, messages: nextMessages, screen });
      setError(null);
      sendChatInFlight.current = true;
      try {
        await postChatTurn(
          onboardingMessagesForScriptedApi(nextMessages),
          nextState,
          nextMessages
        );
      } finally {
        sendChatInFlight.current = false;
      }
    },
    [chatLang, loading, messages, postChatTurn, screen, state]
  );

  const imageUploadLang: ScriptedChatLang = isScriptedChatLang(chatLang) ? chatLang : 'en';

  const processOnboardingImageFile = useCallback(
    (file: File, kind: OnboardingImageUploadKind) => {
      const checked = validateImageUploadFile(file);
      if (!checked.ok) {
        setError(imageUploadRejectAlertMessage(file.name, checked.reason, file.size, imageUploadLang));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        if (result && isAllowedOnboardingImageDataUrl(result)) {
          void sendOnboardingImageUpload(result, kind);
        } else {
          setError(imageUploadRejectAlertMessage(file.name, 'type', file.size, imageUploadLang));
        }
      };
      reader.readAsDataURL(file);
    },
    [imageUploadLang, sendOnboardingImageUpload]
  );

  const sendChat = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading || sendChatInFlight.current) return;
      if (isDataImageUrl(trimmed)) {
        const kind = resolveOnboardingImageUploadKind(state, trimmed);
        if (kind) {
          await sendOnboardingImageUpload(trimmed, kind);
          return;
        }
      }
      if (state.phase === 'account_password') {
        setError(uiString(chatLang, 'accountPasswordPrompt'));
        return;
      }
      if (isBrandColorProtocolMessage(trimmed) && state.phase !== 'brand_colors') {
        return;
      }
      if (
        /go to review/i.test(
          normalizeOnboardingQuickReply(trimmed, state.phase, state.chatLanguage)
        )
      ) {
        // Navigation only: no message to the user, no round trip to the chat API.
        goToScreen(state.answerReview?.completed ? 'review' : 'answer_review');
        return;
      }
      const prepared = prepareOutboundChatMessage(trimmed, state);
      if (!prepared.ok) {
        if (prepared.reason === 'stale_quick_reply') {
          setError(uiString(chatLang, 'onboardingStaleQuickReply'));
        }
        return;
      }
      const outbound = prepared.outbound;
      setError(null);
      sendChatInFlight.current = true;
      const displayContent = prepared.display;
      const userMsg: ChatMessage = {
        id: uid(),
        role: 'user',
        content: displayContent,
        createdAt: Date.now(),
      };
      const nextMessages = [...messages, userMsg];
      setMessages(nextMessages);
      setInput('');
      try {
        const checked = await onboardingStateAfterRegistrationCheck(
          state,
          outbound,
          onboardingSessionRef.current
        );
        if (checked.block === 'invalid_format') {
          setMessages(messages);
          setError(
            state.phase === 'contact' && state.contactCollectField === 'phone'
              ? uiString(chatLang, 'contactPhoneInvalid')
              : uiString(chatLang, 'ownerEmailInvalid')
          );
          return;
        }
        if (checked.block === 'stale_quick_reply') {
          setMessages(messages);
          setError(uiString(chatLang, 'onboardingStaleQuickReply'));
          return;
        }
        if (checked.block) {
          setMessages(messages);
          setError(checked.block);
          return;
        }
        const chatState = checked.state;
        setState(chatState);
        saveOnboardingProgress({ state: chatState, messages: nextMessages, screen });
        const scriptedMessages = nextMessages.map((m) =>
          m.id === userMsg.id ? { ...m, content: outbound } : m
        );
        await postChatTurn(
          onboardingMessagesForScriptedApi(scriptedMessages),
          chatState,
          nextMessages
        );
      } finally {
        sendChatInFlight.current = false;
      }
    },
    [chatLang, goToScreen, loading, messages, postChatTurn, sendOnboardingImageUpload, state, screen]
  );

  const handleSelectPlan = useCallback(
    (
      token: string,
      planId?: import('@/config/ai-allowances').AiPlanId,
      _title?: string,
      interval?: import('@/config/billing-checkout').BillingInterval
    ) => {
      if (planId) {
        const nextInterval = interval ?? 'monthly';
        setState((prev) => ({
          ...prev,
          billingPlanId: planId,
          billingPlanInterval: nextInterval,
        }));
      }
      void sendChat(token);
    },
    [sendChat]
  );

  const submitPassword = useCallback(async () => {
    const pw = passwordDraft.trim();
    if (!pw || pw.length < 8 || loading) {
      setError('Use at least 8 characters for your password.');
      return;
    }
    setError(null);
    const userMsg: ChatMessage = {
      id: uid(),
      role: 'user',
      content: uiString(chatLang, 'passwordSaved'),
      createdAt: Date.now(),
    };
    const nextMessages = [...messages, userMsg];
    const nextState = resolvePhaseFromAnswers({
      ...state,
      password: pw,
      phase: 'account_password',
    });
    setMessages(nextMessages);
    setPasswordDraft('');
    saveOnboardingProgress({ state: nextState, messages: nextMessages, screen });
    const tokens = auth.getTokens();
    const companyId =
      typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
    try {
      await putOnboardingProgressToServer({
        state: nextState,
        messages: nextMessages,
        screen,
        accessToken: tokens?.access,
        companyId: companyId ?? undefined,
      });
    } catch {
      // local progress saved; server draft is best-effort until owner auth
    }
    await postChatTurn(nextMessages, nextState);
  }, [chatLang, loading, messages, passwordDraft, postChatTurn, screen, state]);

  useEffect(() => {
    void (async () => {
    if (!clientReady) {
      if (!progressDemoActive()) {
        // Saved logo/banner images live in IndexedDB; load them before restoring progress.
        await loadOnboardingImageAttachments().catch((err) => {
          console.error('[onboarding] image_attachment_load_failed', {
            message: err instanceof Error ? err.message : String(err),
          });
        });
        const boot = bootstrapFromLocal();
        setScreen(boot.screen);
        setMessages(boot.messages);
        setState(boot.state);
        setQuickReplies(boot.quickReplies);
      }
      setClientReady(true);
    }
    })();
  }, [clientReady]);

  useEffect(() => {
    if (!clientReady || progressDemoActive() || hydratedServer.current) return;
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('e2e') === '1') {
      hydratedServer.current = true;
      setProgressHydrated(true);
      return;
    }
    hydratedServer.current = true;
    (async () => {
      try {
        const tokens = auth.getTokens();
        const companyId = localStorage.getItem('company_id');
        const headers: Record<string, string> = {};
        if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
        if (companyId) headers['X-Company-Id'] = companyId;
        const res = await fetch('/api/onboarding/progress', { headers });
        const data = await res.json();
        ingestOnboardingApiMeta(data);
        if (!res.ok) {
          applyOnboardingClientFailure(
            data?.error ||
              'Could not load onboarding progress from the server. Continue from this browser.',
            res,
            data
          );
          return;
        }
        if (data.configured) {
          setSiteLaunched(true);
          return;
        }
        const localSnap = loadOnboardingProgress();
        const serverSnap = serverDraftToPersisted(data.draft ?? null);
        const picked = pickNewestOnboardingSnapshot(localSnap, serverSnap);
        if (!picked?.state) return;

        let mergedState = hydrateOnboardingBrandImagesFromLocal({
          ...emptyOnboardingState(),
          ...picked.state,
          products: picked.state.products || [],
        });
        if (localSnap?.state) {
          mergedState = mergeOnboardingStatePreservingBrowserFields(localSnap.state, mergedState);
        }
        let inFlightJob =
          onboardingStateRef.current.brandImageCursorJob ?? readBrandImageCursorJob();
        if (inFlightJob && brandImageCursorJobIsStale(inFlightJob)) {
          clearBrandImageCursorJobStorage();
          inFlightJob = undefined;
        }
        const pickReady =
          (mergedState.brandingStep === 'logo_pick' &&
            (mergedState.generatedLogoCandidates?.length ?? 0) > 0) ||
          (mergedState.brandingStep === 'banner_pick' &&
            (mergedState.generatedBannerCandidates?.length ?? 0) > 0);
        if (inFlightJob && !pickReady) {
          mergedState = {
            ...mergedState,
            brandImageCursorJob: inFlightJob,
            brandImageGenerationStartedAt:
              onboardingStateRef.current.brandImageGenerationStartedAt ?? inFlightJob.startedAt,
            pendingImageGeneration:
              onboardingStateRef.current.pendingImageGeneration ??
              mergedState.pendingImageGeneration,
          };
        } else if (pickReady) {
          mergedState = {
            ...mergedState,
            pendingImageGeneration: undefined,
            brandImageCursorJob: undefined,
            brandImageGenerationStartedAt: undefined,
          };
        }

        const gated = ensureLanguageFirst(mergedState, picked.messages || []);
        const normalizedMessages = normalizeOnboardingMessages(gated.messages, {
          chatLanguage: gated.state.chatLanguage,
          phase: gated.state.phase,
        });
        const screenPick =
          picked.screen && picked.screen !== 'progress' ? picked.screen : ('chat' as Screen);
        const repaired = repairOnboardingRestore({
          state: gated.state,
          messages: normalizedMessages,
          quickReplies: picked.quickReplies ?? gated.quickReplies ?? undefined,
          screen: mustChooseLanguageFirst(gated.state) ? 'chat' : screenPick,
        });

        setState(repaired.state);
        setMessages(repaired.messages);
        setQuickReplies(repaired.quickReplies);
        if (!mustChooseLanguageFirst(repaired.state)) {
          setScreen(repaired.screen);
        }
        saveOnboardingProgress({
          state: repaired.state,
          messages: repaired.messages,
          screen: repaired.screen,
          quickReplies: repaired.quickReplies,
        });
      } catch {
        // local progress only
      } finally {
        setProgressHydrated(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, [clientReady]);

  useEffect(() => {
    if (!clientReady || typeof window === 'undefined' || progressDemoActive()) return;
    const params = new URLSearchParams(window.location.search);
    const socialOk = params.get('social_auth') === 'ok';
    const socialErr = params.get('social_auth_error');
    if (!socialOk && !socialErr) return;

    const cleanUrl = () => {
      const url = new URL(window.location.href);
      url.searchParams.delete('social_auth');
      url.searchParams.delete('social_auth_error');
      url.searchParams.delete('social_auth_debug');
      window.history.replaceState({}, '', `${url.pathname}${url.search}`);
    };

    if (socialErr) {
      const debug = params.get('social_auth_debug');
      setError(socialErr);
      if (debug && showDebugErrorsRef.current) {
        setErrorDebug({ message: debug, code: 'social_auth_error' });
      }
      cleanUrl();
      return;
    }

    void (async () => {
      try {
        const res = await fetch('/api/auth/social/session', { credentials: 'include' });
        const data = (await res.json().catch(() => ({}))) as { session?: SocialSessionPublic | null };
        if (!res.ok || !data.session) {
          setError(uiString(chatLang, 'socialAuthExpired'));
          cleanUrl();
          return;
        }
        const base = onboardingStateRef.current;
        const nextState = onboardingStateWithSocialSession(base, data.session);
        const assistant: ChatMessage = {
          id: uid(),
          role: 'assistant',
          content: socialConfirmAssistantMessage(nextState),
          createdAt: Date.now(),
        };
        const nextMessages = [...messages, assistant];
        setState(nextState);
        setMessages(nextMessages);
        setQuickReplies([
          socialConfirmYesLabel(nextState.chatLanguage),
          socialConfirmEditLabel(nextState.chatLanguage),
        ]);
        saveOnboardingProgress({
          state: nextState,
          messages: nextMessages,
          screen,
          quickReplies: [
            socialConfirmYesLabel(nextState.chatLanguage),
            socialConfirmEditLabel(nextState.chatLanguage),
          ],
        });
      } catch {
        setError(uiString(chatLang, 'socialAuthFailed'));
      } finally {
        cleanUrl();
      }
    })();
  }, [chatLang, clientReady, messages, screen]);

  useEffect(() => {
    if (progressDemoActive()) return;
    const handle = window.setTimeout(() => {
      const tokens = auth.getTokens();
      const companyId = localStorage.getItem('company_id');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
      if (companyId) headers['X-Company-Id'] = companyId;
      void fetch('/api/onboarding/progress', {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          state: prepareOnboardingStateForDraftPersistence(state),
          messages: sanitizeOnboardingMessagesForServer(messages),
          screen,
        }),
      }).then(async (res) => {
        const data = (await res.json().catch(() => null)) as (OnboardingApiMeta & {
          code?: string;
          error?: string;
        }) | null;
        if (res.ok) {
          ingestOnboardingApiMeta(data);
          return;
        }
        console.warn('[onboarding] progress sync failed', data?.code || res.status, data?.error);
        applyOnboardingClientFailure(
          data?.error ||
            'Could not save onboarding progress on the server. Your answers are still kept in this browser.',
          res,
          data
        );
      });
    }, 1200);
    return () => window.clearTimeout(handle);
  }, [messages, screen, state]);

  const summary = useMemo(() => {
    const rawAddress = state.addressLine?.trim();
    const addressDisplay = rawAddress
      ? localizeOnboardingOption(rawAddress, chatLang)
      : state.addressParts?.onlineOnly
        ? localizeOnboardingOption(ONLINE_ONLY_ADDRESS_OPTION, chatLang)
        : undefined;
    const layoutDisplay = state.layout
      ? storeLayoutLabel(chatLang, state.layout)
      : undefined;
    return [
      { label: uiString(chatLang, 'companyName'), value: state.companyName },
      {
        label: uiString(chatLang, 'whatYouSell'),
        value: state.whatYouSell
          ? localizeOnboardingOption(state.whatYouSell, chatLang) || state.whatYouSell
          : state.whatYouSell,
      },
      { label: uiString(chatLang, 'contactEmail'), value: state.contactEmail },
      { label: uiString(chatLang, 'reviewPhone'), value: state.contactPhone },
      { label: uiString(chatLang, 'address'), value: addressDisplay },
      { label: uiString(chatLang, 'brandColor'), value: state.brandColor },
      { label: uiString(chatLang, 'layout'), value: layoutDisplay },
      { label: uiString(chatLang, 'productsSummary'), value: String(state.products.length) },
    ];
  }, [chatLang, state]);

  const chatTurns = useMemo(() => onboardingChatTurns(messages), [messages]);
  const liveTurnIndex = Math.max(0, chatTurns.length - 1);

  const liveAssistantPrompt = useMemo(() => {
    const last = [...messages].reverse().find((m) => m.role === 'assistant');
    const fromMessages = last?.content?.trim() ?? '';
    if (fromMessages) return fromMessages;
    return lastAssistantText?.trim() ?? '';
  }, [lastAssistantText, messages]);

  const lastPlanMessage = useMemo(() => {
    return [...messages].reverse().find((m) => m.role === 'assistant' && m.embedPricingPlans);
  }, [messages]);

  const isVisualPrimaryStep = useMemo(() => {
    if (historyBrowseIndex !== null) return false;
    if (state.phase === 'choose_plan' && lastPlanMessage?.embedPricingPlans) return true;
    if (shouldShowBrandColorsUi(state)) return true;
    if (state.phase === 'layout') return true;
    if (
      state.brandingStep === 'logo_pick' &&
      (state.generatedLogoCandidates?.length ?? 0) > 0
    ) {
      return true;
    }
    if (
      state.brandingStep === 'banner_pick' &&
      (state.generatedBannerCandidates?.length ?? 0) > 0
    ) {
      return true;
    }
    if (state.phase === 'optional_extras' || state.phase === 'feature_consent') return true;
    if (brandImageBusy && activeBrandImageGenerationKind(state)) return true;
    if (brandImageErrorVisible && state.imageGenerationError) return true;
    return false;
  }, [brandImageBusy, brandImageErrorVisible, historyBrowseIndex, lastPlanMessage, state]);

  const browsingHistory = historyBrowseIndex !== null;
  const displayPrompt = browsingHistory
    ? chatTurns[historyBrowseIndex]?.assistant.content ?? liveAssistantPrompt
    : liveAssistantPrompt;

  const historyAnswer =
    browsingHistory && chatTurns[historyBrowseIndex]?.user
      ? userMessageDisplayText(
          chatTurns[historyBrowseIndex].user!.content,
          state.phase,
          chatLang
        )
      : null;

  useEffect(() => {
    setHistoryBrowseIndex(null);
  }, [state.phase, state.brandingStep, state.layoutConfirmed, state.brandColorsConfirmed, messages.length]);

  const handleTerminalBack = useCallback(() => {
    if (historyBrowseIndex === null) {
      if (liveTurnIndex > 0) setHistoryBrowseIndex(liveTurnIndex - 1);
      return;
    }
    if (historyBrowseIndex > 0) setHistoryBrowseIndex(historyBrowseIndex - 1);
  }, [historyBrowseIndex, liveTurnIndex]);

  const handleTerminalNext = useCallback(() => {
    if (historyBrowseIndex !== null) {
      if (historyBrowseIndex < liveTurnIndex - 1) {
        setHistoryBrowseIndex(historyBrowseIndex + 1);
      } else {
        setHistoryBrowseIndex(null);
      }
      return;
    }
    if (state.brandColorsConfirmed && state.phase === 'brand_colors') {
      void sendChat(BRAND_COLORS_CONTINUE);
      return;
    }
    if (state.layoutConfirmed && state.phase === 'layout') {
      void sendChat(LAYOUT_CONTINUE);
      return;
    }
    const trimmed = input.trim();
    if (trimmed && state.phase !== 'account_password') {
      setInput('');
      void sendChat(trimmed);
    }
  }, [
    historyBrowseIndex,
    input,
    liveTurnIndex,
    sendChat,
    state.brandColorsConfirmed,
    state.layoutConfirmed,
    state.phase,
  ]);

  const onQuickPick = useCallback(
    (label: string) => {
      if (!isQuickReplyAllowedForState(label, state)) {
        setError(uiString(chatLang, 'onboardingStaleQuickReply'));
        return;
      }
      const canonical = canonicalizeOnboardingOption(label, chatLang);
      if (canonical === 'Upload my logo') {
        openBrandImageFilePicker('logo');
        return;
      }
      if (canonical === 'Upload my banner') {
        openBrandImageFilePicker('banner');
        return;
      }
      if (
        canonical === uiString(chatLang, 'productsUploadPhoto') ||
        canonical === 'Upload product photo'
      ) {
        productFileRef.current?.click();
        return;
      }
      void sendChat(label);
    },
    [chatLang, openBrandImageFilePicker, sendChat, state]
  );

  const terminalBackDisabled =
    historyBrowseIndex === null ? liveTurnIndex === 0 : historyBrowseIndex === 0;

  const terminalNextDisabled = useMemo(() => {
    if (loading || launching || brandImageBusy) return true;
    if (historyBrowseIndex !== null) return false;
    if (state.brandColorsConfirmed && state.phase === 'brand_colors') return false;
    if (state.layoutConfirmed && state.phase === 'layout') return false;
    if (isVisualPrimaryStep) return true;
    if (state.phase === 'account_password') return passwordDraft.length < 8;
    return !input.trim();
  }, [
    brandImageBusy,
    historyBrowseIndex,
    input,
    isVisualPrimaryStep,
    launching,
    loading,
    passwordDraft.length,
    state.brandColorsConfirmed,
    state.layoutConfirmed,
    state.phase,
  ]);

  const checkDeployLive = async (version: number) => {
    const res = await fetch(`/api/site-version?version=${version}`);
    const data = (await res.json()) as { live?: boolean };
    if (data.live) {
      window.location.assign('/owner');
      return true;
    }
    const friendly = uiString(chatLang, 'launchStillDeploying');
    logOnboardingGenerationFailure('launch', {
      step: 'deploy_wait',
      configVersion: version,
      httpStatus: res.status,
      message: 'Site version not live yet (single check)',
    });
    setError(friendly);
    setErrorDebug(
      showDebugErrorsRef.current
        ? {
            step: 'deploy_wait',
            code: 'deploy_not_live',
            httpStatus: res.status,
            message: `configVersion=${version} not live`,
          }
        : null
    );
    setProgressSteps((steps) =>
      steps.map((s) =>
        s.label.toLowerCase().includes('vercel') ? { ...s, state: 'running', detail: friendly } : s
      )
    );
    return false;
  };

  const launch = async () => {
    if (launchInFlightRef.current) return;
    if (!onboardingStateRef.current.answerReview?.completed) {
      goToScreen('answer_review');
      return;
    }
    launchInFlightRef.current = true;
    setLaunching(true);
    setScreen('progress');
    setError(null);
    setLaunchInfo(null);
    setErrorDebug(null);
    setLaunchErrorCode(null);
    const liveState = onboardingStateRef.current;
    const launchState = mergeOwnerLaunchSessionIntoState(
      resolveOnboardingStateForLaunch(liveState)
    );
    const persistedBeforeLaunch = loadOnboardingProgress();
    logOnboardingLaunchDiagnostics(
      buildOnboardingLaunchDiagnostics({
        step: 'confirm_request',
        inMemory: liveState,
        persisted: persistedBeforeLaunch?.state,
        merged: launchState,
      })
    );
    setState(launchState);
    try {
      await persistReviewDraft(launchState, 'progress');
    } catch {
      saveOnboardingProgress({ state: launchState, messages, screen: 'progress' });
    }
    setProgressSteps([
      { label: 'Account setup', state: 'running' },
      { label: 'Registering company & products', state: 'pending' },
      { label: 'Committing site-config.json', state: 'pending' },
      { label: 'Waiting for Vercel deploy', state: 'pending' },
    ]);
    try {
      const tokens = auth.getTokens();
      const companyId = typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
      const hasStoredSession = Boolean(tokens?.access && companyId);

      const probeHeaders: Record<string, string> = {};
      if (tokens?.access) probeHeaders.Authorization = `Bearer ${tokens.access}`;
      if (companyId) probeHeaders['X-Company-Id'] = companyId;

      const modeRes = await fetch('/api/onboarding/launch-mode', { headers: probeHeaders });
      const modeData = (await modeRes.json()) as OnboardingApiMeta & {
        launchMode?: string;
        code?: string;
        error?: string;
      };
      ingestOnboardingApiMeta(modeData);
      const launchMode =
        modeData.launchMode === 'owner_republish'
          ? 'owner_republish'
          : modeData.launchMode === 'wrong_account'
            ? 'wrong_account'
            : modeData.launchMode === 'owner_sign_in_required'
              ? 'owner_sign_in_required'
              : 'first_setup';

      const plan = onboardingLaunchRequestPlan(launchMode, hasStoredSession);

      if (plan.blocked) {
        const code = plan.errorCode || modeData.code || 'launch_blocked';
        const message =
          code === 'wrong_account_signed_in'
            ? uiString(chatLang, 'launchWrongAccount')
            : code === 'owner_sign_in_required'
              ? uiString(chatLang, 'launchOwnerSignInRequired')
              : 'Launch is not available with the current sign-in.';
        setError(message);
        setErrorDebug(
          debugErrorFromApi(Boolean(modeData.showDebugErrors), {
            ...modeData,
            httpStatus: modeRes.status,
            code,
            error: message,
          }) ?? null
        );
        setLaunchErrorCode(code);
        setScreen('review');
        return;
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (plan.attachSessionHeaders) {
        if (tokens?.access) headers.Authorization = `Bearer ${tokens.access}`;
        if (companyId) headers['X-Company-Id'] = companyId;
      }

      const res = await fetch('/api/onboarding/confirm', {
        method: plan.method,
        headers,
        body: JSON.stringify({ state: launchState }),
      });
      const data = (await res.json()) as OnboardingApiMeta & {
        success?: boolean;
        error?: string;
        message?: string;
        code?: string;
        resume?: boolean;
        state?: Partial<OnboardingState>;
        steps?: { label: string; state: string }[];
        configVersion?: number;
        launchEmailVerificationReminder?: boolean;
      };
      ingestOnboardingApiMeta(data);
      const persistOwnerSession = (partial: Partial<OnboardingState>) => {
        const email = partial.email || launchState.email;
        if (!email || !partial.accessToken || !partial.backendCompanyId) return;
        persistOwnerLaunchSessionForDashboard({
          email: email.trim(),
          accessToken: partial.accessToken,
          refreshToken: partial.refreshToken,
          backendCompanyId: partial.backendCompanyId,
        });
      };
      if (!res.ok || data.success === false) {
        let message = data.error || data.message || 'Launch failed. Please try again.';
        if (data.code === 'wrong_account_signed_in') {
          message = uiString(chatLang, 'launchWrongAccount');
        }
        const resumeScreen: Screen = data.resume ? 'review' : 'progress';
        if (data.state) {
          const merged = { ...launchState, ...data.state };
          persistOwnerSession(merged);
          setState(merged);
          saveOnboardingProgress({
            state: merged,
            messages,
            screen: resumeScreen,
          });
        } else {
          saveOnboardingProgress({ state: launchState, messages, screen: resumeScreen });
        }
        setError(message);
        const launchDebug = onboardingFailureDebug(
          Boolean(data.showDebugErrors) || showDebugErrorsRef.current,
          { ...data, httpStatus: res.status, code: data.code, error: message },
          res
        );
        logOnboardingGenerationFailure('launch', {
          httpStatus: res.status,
          code: data.code,
          message: launchDebug?.message || message,
        });
        setErrorDebug(launchDebug);
        setLaunchErrorCode(data.code || null);
        if (data.resume) {
          setProgressSteps([
            { label: 'Account setup', state: 'error', detail: message },
            { label: 'Commit site config', state: 'pending' },
            { label: 'Vercel deploy', state: 'pending' },
          ]);
          setScreen('review');
          return;
        }
        setScreen('review');
        return;
      }
      persistOwnerSession({ ...launchState, ...data.state });
      clearOnboardingClientStorage();
      if (data.launchEmailVerificationReminder) {
        setLaunchInfo(
          'Your site is launching. Please verify your owner email when you can — you may need that later for sign-in outside this session.'
        );
      }
      setProgressSteps(
        (data.steps || []).map((s: { label: string; state: string }) => ({
          label: s.label,
          state: s.state,
        }))
      );
      if (typeof data.configVersion === 'number') {
        setExpectedVersion(data.configVersion);
        setProgressSteps((steps) =>
          steps.map((s) =>
            s.label.toLowerCase().includes('vercel') ? { ...s, state: 'running' } : s
          )
        );
        await checkDeployLive(data.configVersion);
      }
    } catch (err) {
      const message = 'Launch failed. Please check your connection and try again.';
      logOnboardingGenerationFailure('launch', {
        code: 'network_error',
        message: err instanceof Error ? err.message : String(err),
      });
      setError(message);
      setErrorDebug(
        showDebugErrorsRef.current
          ? {
              step: 'launch',
              code: 'network_error',
              message: err instanceof Error ? err.message.slice(0, 200) : 'network_error',
            }
          : null
      );
      setLaunchErrorCode('network_error');
      setProgressSteps([
        { label: 'Account setup', state: 'error', detail: message },
        { label: 'Commit site config', state: 'pending' },
        { label: 'Vercel deploy', state: 'pending' },
      ]);
    } finally {
      launchInFlightRef.current = false;
      setLaunching(false);
    }
  };

  if (!clientReady && !progressDemoActive()) {
    return (
      <OnboardingTerminalShell
        progressHydrated={clientReady && progressHydrated}
        setupTitle={onboardingProgressSetupTitle(chatLang)}
        terminalCompact={terminalCompact}
      >
        <div className="mx-auto min-h-0 w-full max-w-6xl flex-1 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface)] max-[400px]:rounded-none max-[400px]:border-x-0" />
      </OnboardingTerminalShell>
    );
  }

  if (screen === 'review') {
    return (
      <OnboardingTerminalShell
        progressHydrated={clientReady && progressHydrated}
        setupTitle={onboardingProgressSetupTitle(chatLang)}
        terminalCompact={terminalCompact}
      >
        <div className="relative min-h-0 flex-1 flex flex-col overflow-hidden">
        <OnboardingReviewPanel
          lang={chatLang}
          state={state}
          onChange={updateState}
          onBack={() => {
            abortOnboardingInFlightUi();
            if (state.answerReview?.completed) {
              const next = clearTransientOnboardingState({
                ...state,
                phase: 'open_chat' as const,
              });
              updateState(next);
              setQuickReplies(onboardingOptionsForPhase('open_chat', next).options);
              goToScreen('chat');
              return;
            }
            goToScreen('answer_review');
          }}
          onSave={() => void saveReviewProgress()}
          saving={reviewSaving}
          saveFlash={reviewSavedFlash}
          onLaunch={launch}
          onCheckAnswers={() => goToScreen('answer_review')}
          showCloneSite={showCloneSite}
          onCloneSite={onCloneSite ? handleCloneSite : undefined}
          launching={launching}
          error={error}
          errorDebug={errorDebug}
          showDebugErrors={showDebugErrors}
          launchErrorCode={launchErrorCode}
          onSignOut={() => {
            auth.logout();
            setLaunchErrorCode(null);
            setError(null);
          }}
          previewLayout={previewLayout}
          previewPrimary={previewColours?.primary}
          previewAccent={previewColours?.accent}
          reviewFocus={reviewFocus}
          onReviewFocusHandled={() => setReviewFocus(null)}
          onboardingSessionToken={onboardingSessionRef.current}
        />
        </div>
      </OnboardingTerminalShell>
    );
  }

  if (screen === 'progress') {
    return (
      <OnboardingTerminalShell
        progressHydrated={clientReady && progressHydrated}
        setupTitle={onboardingProgressSetupTitle(chatLang)}
        terminalCompact={terminalCompact}
      >
        <Card className="mx-auto max-w-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Rocket className="h-5 w-5 text-[var(--accent)]" />
              {uiString(chatLang, 'launchingTitle')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(progressSteps.length
              ? progressSteps
              : [
                  { label: uiString(chatLang, 'launchWorking'), state: 'running' },
                ]
            ).map((step) => (
              <div key={step.label} className="flex items-start gap-3 text-sm">
                <StepDot state={step.state} />
                <div>
                  <span>{launchStepLabel(chatLang, step.label)}</span>
                  {step.detail && (
                    <p className="mt-1 text-xs text-red-600">{step.detail}</p>
                  )}
                </div>
              </div>
            ))}
            {expectedVersion && (
              <p className="text-xs text-[var(--muted)]">
                {uiString(chatLang, 'launchWaitingVersion').replace(
                  '{version}',
                  String(expectedVersion)
                )}
              </p>
            )}
            {launchInfo && (
              <p className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm text-[var(--muted)]">
                {launchInfo}
              </p>
            )}
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/35 dark:text-red-100"
              >
                <p className="whitespace-pre-wrap">{error}</p>
                <OnboardingDebugErrorToggle
                  lang={chatLang}
                  showDebugErrors={showDebugErrors}
                  debug={errorDebug}
                />
              </div>
            )}
            {(launchErrorCode === 'email_already_registered' ||
              launchErrorCode === 'email_registered_wrong_password') && (
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setLaunchErrorCode(null);
                    setError(null);
                    setProgressSteps([]);
                    setReviewFocus(OWNER_ACCOUNT_LAUNCH_REVIEW_FOCUS);
                    goToScreen('review');
                  }}
                >
                  Fix password or change email
                </Button>
              </div>
            )}
            {launchErrorCode === 'pending_approval' && (
              <Button className="w-full" onClick={launch} disabled={launching}>
                I was approved — retry launch
              </Button>
            )}
            {launchErrorCode === 'wrong_account_signed_in' && (
              <div className="flex flex-col gap-2">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    auth.logout();
                    setLaunchErrorCode(null);
                    setError(null);
                    goToScreen('review');
                  }}
                >
                  {uiString(chatLang, 'launchSignOut')}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </OnboardingTerminalShell>
    );
  }

  return (
    <OnboardingTerminalShell
      progressHydrated={clientReady && progressHydrated}
      setupTitle={onboardingProgressSetupTitle(chatLang)}
      terminalCompact={terminalCompact}
    >
      <OnboardingTerminalWizardView
        chatLang={chatLang}
        state={state}
        messages={messages}
        screen={screen}
        siteLaunched={siteLaunched}
        showCloneSite={showCloneSite}
        terminalChatOpen={terminalChatOpen}
        terminalPreviewOpen={terminalPreviewOpen}
        answerReviewOpen={screen === 'answer_review'}
        terminalCompact={terminalCompact}
        onTerminalChatToggle={() => setTerminalChatOpen((v) => !v)}
        onTerminalPreviewToggle={() => setTerminalPreviewOpen((v) => !v)}
        displayPrompt={displayPrompt}
        composerPlaceholder={composerPlaceholder}
        browsingHistory={browsingHistory}
        historyAnswer={historyAnswer}
        input={input}
        onInputChange={onComposerInputChange}
        composerMaxLength={composerMaxLength}
        isVisualPrimaryStep={Boolean(isVisualPrimaryStep)}
        phaseOptions={phaseOptions}
        visibleOptions={visibleOptions}
        loading={loading}
        launching={launching}
        brandImageBusy={brandImageBusy}
        brandImageStartedAt={brandImageStartedAt}
        brandImageErrorVisible={brandImageErrorVisible}
        showDebugErrors={showDebugErrors}
        error={error}
        errorDebug={errorDebug}
        passwordDraft={passwordDraft}
        onPasswordDraftChange={setPasswordDraft}
        onSubmitPassword={() => void submitPassword()}
        showImageUploadLimits={showImageUploadLimits}
        imageUploadLang={imageUploadLang}
        summary={summary}
        speakEnabled={speakEnabled}
        onSpeakEnabledChange={setSpeakEnabled}
        lastAssistantText={lastAssistantText}
        lastPlanMessage={lastPlanMessage}
        previewLayout={previewLayout}
        previewColours={previewColours}
        previewHeaderVariant={previewHeaderVariant}
        previewFooterVariant={previewFooterVariant}
        ownerPreviewContent={onboardingOwnerPreviewContent(state)}
        backDisabled={terminalBackDisabled}
        nextDisabled={terminalNextDisabled}
        onBack={handleTerminalBack}
        onNext={() => {
          if (
            historyBrowseIndex === null &&
            state.phase === 'account_password' &&
            passwordDraft.length >= 8
          ) {
            void submitPassword();
            return;
          }
          handleTerminalNext();
        }}
        onStartOver={() => void startOver()}
        onCloneSite={onCloneSite ? handleCloneSite : undefined}
        sendChat={(msg) => void sendChat(msg)}
        goToScreen={goToScreen}
        handleSelectPlan={handleSelectPlan}
        handlePlanChange={handlePlanChange}
        handleOptionalExtrasDraft={handleOptionalExtrasDraft}
        submitOptionalExtras={submitOptionalExtras}
        handleColourPreview={handleColourPreview}
        handleLayoutLivePreview={handleLayoutLivePreview}
        sendOnboardingImageUpload={sendOnboardingImageUpload}
        openBrandImageFilePicker={openBrandImageFilePicker}
        setState={setState}
        onQuickPick={onQuickPick}
        logoFileRef={logoFileRef}
        bannerFileRef={bannerFileRef}
        productFileRef={productFileRef}
        onImageFile={processOnboardingImageFile}
      />

      {screen === 'answer_review' && (
        <OnboardingAnswerReviewPanel
          lang={chatLang}
          state={state}
          onChange={updateState}
          onContinue={() => goToScreen('review')}
          onBack={() => {
            abortOnboardingInFlightUi();
            goToScreen('chat');
          }}
        />
      )}

    </OnboardingTerminalShell>
  );
}

function StepDot({ state }: { state: string }) {
  if (state === 'done') {
    return <span className="h-2.5 w-2.5 rounded-full bg-green-500" />;
  }
  if (state === 'running') {
    return <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />;
  }
  return <span className="h-2.5 w-2.5 rounded-full bg-[var(--border)]" />;
}
