'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { ChatMessage, OnboardingState } from './types';
import {
  assistantMessageAfterImageGeneration,
  brandImageFailureDebugChatLine,
  shouldAddChatMessageAfterBrandImageApi,
  type GenerateImagesApiResponse,
} from './onboarding-image-generation';
import {
  activeBrandImageGenerationKind,
  brandImageGenerationStartedAt,
  BRAND_IMAGE_GENERATION_TIMEOUT_MS,
  BRAND_IMAGE_POLL_INTERVAL_MS,
  clearBrandImageTransientsForKind,
} from './brand-image-generation';
import type { AiImageErrorCode } from '@/lib/server/ai-image-errors';
import type { OnboardingApiMeta, OnboardingClientDebugError } from './onboarding-debug-types';
import { mergeBrandImageDebugError } from './onboarding-debug-client';
import {
  stateForBrandImageStartRequest,
  stateForBrandImageStatusRequest,
} from './onboarding-brand-image-api-state';
import { mapHttpStatusToImageErrorCode } from './brand-image-error-details';
import { brandImageGenerationChargesUsage } from './brand-image-generation-billing';
import {
  clearBrandImageCursorJobStorage,
  persistBrandImageCursorJob,
  readBrandImageCursorJob,
} from './onboarding-brand-image-job-storage';
import { saveOnboardingProgress, type OnboardingScreen } from './onboarding-persist';
import { onboardingOptionsForPhase } from './onboarding-options';
import {
  shouldApplyOnboardingSession,
  type OnboardingSessionToken,
} from './onboarding-transient';
import { dispatchAiUsageRefresh } from '@/lib/ai/ai-usage-events';
import { stripBrandCandidatesForLocalStorage } from './onboarding-brand-image-candidate-client';
import { mergeBrandImageDoneIntoState } from './onboarding-brand-image-done-client';
import {
  brandImageCursorJobIsStale,
  brandImageJobBlocksNewStart,
  shouldClearBrandImageJobBeforeStart,
} from './brand-image-job-client';

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

type Params = {
  state: OnboardingState;
  setState: React.Dispatch<React.SetStateAction<OnboardingState>>;
  messages: ChatMessage[];
  screen: OnboardingScreen;
  onboardingStateRef: React.MutableRefObject<OnboardingState>;
  onboardingSessionRef: React.MutableRefObject<OnboardingSessionToken>;
  setLoading: (v: boolean) => void;
  setQuickReplies: (labels: string[]) => void;
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  showDebugErrorsRef: React.MutableRefObject<boolean>;
  ingestOnboardingApiMeta: (data: OnboardingApiMeta | null | undefined) => void;
};

export function useOnboardingBrandImageGeneration({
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
}: Params) {
  const messagesRef = useRef(messages);
  const screenRef = useRef(screen);
  messagesRef.current = messages;
  screenRef.current = screen;

  const pendingStartTokenRef = useRef<string | null>(null);
  const pollTickRef = useRef<(() => void) | null>(null);

  const failBrandImageGeneration = useCallback(
    (
      kind: 'logo' | 'banner',
      code: AiImageErrorCode,
      session = onboardingSessionRef.current,
      meta?: OnboardingClientDebugError
    ) => {
      if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
      clearBrandImageCursorJobStorage();
      const showDebug = showDebugErrorsRef.current || Boolean(meta?.step);
      const debug = meta
        ? mergeBrandImageDebugError(showDebug, {
            fromState: meta,
            code: meta.code || code,
            apiError: meta.message,
            httpStatus: meta.httpStatus,
          })
        : undefined;
      const next: OnboardingState = {
        ...onboardingStateRef.current,
        pendingImageGeneration: undefined,
        brandImageCursorJob: undefined,
        brandImageGenerationStartedAt: undefined,
        imageGenerationError: {
          kind,
          code,
          ...(debug ? { debug } : {}),
        },
      };
      setState(next);
      setQuickReplies(onboardingOptionsForPhase(next.phase, next).options);
      saveOnboardingProgress({
        state: stripBrandCandidatesForLocalStorage(next),
        messages: messagesRef.current,
        screen: screenRef.current,
      });
    },
    [onboardingSessionRef, onboardingStateRef, setQuickReplies, setState]
  );

  const finalizeBrandImageGeneration = useCallback(
    (
      kind: 'logo' | 'banner',
      data: GenerateImagesApiResponse,
      priorMessages: ChatMessage[],
      session = onboardingSessionRef.current
    ) => {
      if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
        return;
      }
      const imageUrls = data.imageUrls?.length ? data.imageUrls : data.images;
      const nextState: OnboardingState =
        data.status === 'done' && data.ok !== false
          ? mergeBrandImageDoneIntoState(
              kind,
              onboardingStateRef.current,
              data.state,
              imageUrls,
              data.candidateFullUrls,
              data.candidateFullSizes
            )
          : data.state
            ? { ...onboardingStateRef.current, ...data.state }
            : {
                ...onboardingStateRef.current,
                pendingImageGeneration: undefined,
                brandImageCursorJob: undefined,
              };
      if (!nextState.brandImageCursorJob) {
        clearBrandImageCursorJobStorage();
      } else {
        persistBrandImageCursorJob(nextState.brandImageCursorJob);
      }
      ingestOnboardingApiMeta(data);
      const showDebug = Boolean(data.showDebugErrors) || showDebugErrorsRef.current;
      if (data.ok === false || data.status === 'failed') {
        console.error('[brand-image] client_failure', {
          kind,
          errorCode: data.errorCode,
          httpStatus: data.httpStatus,
          debugError: data.debugError,
          stateError: data.state?.imageGenerationError,
          apiError: data.apiError,
        });
      }
      const addMessage = shouldAddChatMessageAfterBrandImageApi(data);
      const withAssistant = addMessage
        ? [
            ...priorMessages,
            {
              id: uid(),
              role: 'assistant' as const,
              content: assistantMessageAfterImageGeneration(
                kind,
                { ...data, showDebugErrors: showDebug },
                onboardingStateRef.current.chatLanguage
              ),
              createdAt: Date.now(),
            },
          ]
        : priorMessages;
      let mergedState = nextState;
      if (mergedState.imageGenerationError) {
        const debug = mergeBrandImageDebugError(showDebug, {
          fromState: mergedState.imageGenerationError.debug,
          debugError: data.debugError,
          httpStatus: data.httpStatus,
          code: mergedState.imageGenerationError.code,
          apiError: data.apiError,
        });
        if (debug) {
          mergedState = {
            ...mergedState,
            imageGenerationError: {
              ...mergedState.imageGenerationError,
              debug,
            },
          };
        }
      }
      onboardingStateRef.current = mergedState;
      setState(mergedState);
      setMessages(withAssistant);
      setQuickReplies(
        mergedState.imageGenerationError
          ? []
          : onboardingOptionsForPhase(mergedState.phase, mergedState).options
      );
      const save = saveOnboardingProgress({
        state: stripBrandCandidatesForLocalStorage(mergedState),
        messages: withAssistant,
        screen: screenRef.current,
      });
      if (!save.ok && !mergedState.imageGenerationError) {
        mergedState = {
          ...mergedState,
          imageGenerationError: {
            kind,
            code: 'image_provider_error',
            ...(showDebugErrorsRef.current
              ? {
                  debug: {
                    code: save.reason === 'quota' ? 'storage_quota' : 'storage_error',
                    message:
                      save.reason === 'quota'
                        ? 'Browser storage full (common on iOS). Try Start over or clear site data.'
                        : 'Could not save progress locally.',
                  },
                }
              : {}),
          },
        };
        onboardingStateRef.current = mergedState;
        setState(mergedState);
      }
      dispatchAiUsageRefresh();
      return withAssistant;
    },
    [
      ingestOnboardingApiMeta,
      onboardingSessionRef,
      onboardingStateRef,
      setMessages,
      setQuickReplies,
      setState,
      showDebugErrorsRef,
    ]
  );

  const parseGenerateImagesResponse = useCallback(async (res: Response): Promise<GenerateImagesApiResponse> => {
    const text = await res.text();
    const apiErrorFromBody = (): string | undefined => {
      try {
        const j = JSON.parse(text) as { error?: string; code?: string; message?: string };
        return j.error || j.code || j.message;
      } catch {
        const trimmed = text.trim();
        if (!trimmed) return 'empty_body';
        if (trimmed.startsWith('<')) return 'non_json_html';
        return trimmed.slice(0, 120);
      }
    };

    const fail = (errorCode: AiImageErrorCode, apiError?: string): GenerateImagesApiResponse => ({
      ok: false,
      status: 'failed',
      errorCode,
      httpStatus: res.status,
      apiError: apiError ?? apiErrorFromBody(),
      publicErrorCode: undefined,
    });

    if (res.status === 504 || res.status === 408) {
      return fail('image_timeout');
    }
    if (res.status === 413) {
      return fail('image_request_too_large');
    }
    if (res.status === 429) {
      return fail('image_allowance_exceeded');
    }
    if (res.status === 401 || res.status === 403) {
      return fail('image_api_key_missing');
    }
    if (res.status === 502 || res.status === 503) {
      return fail('image_provider_error');
    }

    try {
      const parsed = JSON.parse(text) as GenerateImagesApiResponse & { error?: string };
      const errorCode =
        parsed.errorCode ||
        (parsed.ok === false || parsed.status === 'failed'
          ? mapHttpStatusToImageErrorCode(res.status)
          : undefined);
      const status =
        parsed.status ||
        (parsed.ok === false
          ? 'failed'
          : res.ok
            ? parsed.images?.length ||
                parsed.imageUrls?.length ||
                parsed.state?.generatedLogoCandidates?.length ||
                parsed.state?.generatedBannerCandidates?.length
              ? 'done'
              : undefined
            : 'failed');
      const failed = status === 'failed' || parsed.ok === false || !res.ok;
      return {
        ...parsed,
        ok: failed ? false : parsed.ok ?? res.ok,
        httpStatus: res.status,
        errorCode,
        apiError: parsed.apiError || parsed.error,
        status,
        debugError: parsed.debugError,
      };
    } catch {
      return fail(mapHttpStatusToImageErrorCode(res.status));
    }
  }, []);

  const failFromGenerateImagesResponse = useCallback(
    (
      kind: 'logo' | 'banner',
      data: GenerateImagesApiResponse,
      session: OnboardingSessionToken
    ) => {
      ingestOnboardingApiMeta(data);
      const showDebug = Boolean(data.showDebugErrors) || showDebugErrorsRef.current;
      const code =
        data.errorCode ||
        (data.httpStatus ? mapHttpStatusToImageErrorCode(data.httpStatus) : 'image_provider_error');
      const debug = mergeBrandImageDebugError(showDebug, {
        fromState: data.state?.imageGenerationError?.debug,
        debugError: data.debugError,
        httpStatus: data.httpStatus,
        code: data.errorCode || code,
        apiError: data.apiError,
      });
      failBrandImageGeneration(kind, code, session, debug);
    },
    [failBrandImageGeneration, ingestOnboardingApiMeta, showDebugErrorsRef]
  );

  const handleBrandImageApiResponse = useCallback(
    (
      kind: 'logo' | 'banner',
      data: GenerateImagesApiResponse,
      session = onboardingSessionRef.current,
      priorMessages = messagesRef.current
    ) => {
      if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
      ingestOnboardingApiMeta(data);
      if (data.status === 'running') {
        if (data.state) {
          persistBrandImageCursorJob(data.state.brandImageCursorJob);
          setState((prev) => {
            const nextJob = data.state?.brandImageCursorJob;
            if (
              nextJob &&
              prev.brandImageCursorJob?.runId === nextJob.runId &&
              prev.brandImageCursorJob?.agentId === nextJob.agentId
            ) {
              return prev;
            }
            return { ...prev, ...data.state! };
          });
        }
        return;
      }
      if (data.ok === false || data.status === 'failed') {
        console.error('[brand-image] client_failure', {
          kind,
          errorCode: data.errorCode,
          httpStatus: data.httpStatus,
          debugError: data.debugError,
          message: brandImageFailureDebugChatLine(data),
        });
        finalizeBrandImageGeneration(kind, data, priorMessages, session);
        dispatchAiUsageRefresh();
        return;
      }
      if (data.status === 'done') {
        return finalizeBrandImageGeneration(kind, data, priorMessages, session);
      }
      console.warn('[onboarding] unexpected generate-images response', data);
      failFromGenerateImagesResponse(kind, data, session);
    },
    [
      failFromGenerateImagesResponse,
      finalizeBrandImageGeneration,
      ingestOnboardingApiMeta,
      onboardingSessionRef,
      setState,
    ]
  );

  const handleBrandImageApiResponseRef = useRef(handleBrandImageApiResponse);
  handleBrandImageApiResponseRef.current = handleBrandImageApiResponse;
  const failBrandImageGenerationRef = useRef(failBrandImageGeneration);
  failBrandImageGenerationRef.current = failBrandImageGeneration;
  const parseGenerateImagesResponseRef = useRef(parseGenerateImagesResponse);
  parseGenerateImagesResponseRef.current = parseGenerateImagesResponse;
  const failFromGenerateImagesResponseRef = useRef(failFromGenerateImagesResponse);
  failFromGenerateImagesResponseRef.current = failFromGenerateImagesResponse;

  useEffect(() => {
    let stored = readBrandImageCursorJob();
    if (stored && brandImageCursorJobIsStale(stored)) {
      clearBrandImageCursorJobStorage();
      stored = undefined;
    }
    if (
      stored &&
      !onboardingStateRef.current.brandImageCursorJob &&
      !onboardingStateRef.current.imageGenerationError &&
      !onboardingStateRef.current.pendingImageGeneration
    ) {
      setState((prev) => ({
        ...prev,
        brandImageCursorJob: stored,
        brandImageGenerationStartedAt: stored.startedAt,
      }));
    }
    // once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeBrandImageGenerationKind(state)) return;
    const kind = activeBrandImageGenerationKind(state);
    if (!kind) return;
    const started = brandImageGenerationStartedAt(state) ?? Date.now();
    const session = onboardingSessionRef.current;
    const remaining = BRAND_IMAGE_GENERATION_TIMEOUT_MS - (Date.now() - started);
    const id = window.setTimeout(
      () =>
        failBrandImageGenerationRef.current(kind, 'image_timeout', session, {
          step: 'client_timeout',
          code: 'image_timeout',
          message: `Client wait exceeded ${BRAND_IMAGE_GENERATION_TIMEOUT_MS}ms`,
        }),
      Math.max(0, remaining)
    );
    return () => window.clearTimeout(id);
  }, [
    state.brandImageCursorJob?.runId,
    state.pendingImageGeneration,
    state.imageGenerationError,
    state.brandImageGenerationStartedAt,
  ]);

  useEffect(() => {
    const pending = state.pendingImageGeneration;
    if (!pending) {
      pendingStartTokenRef.current = null;
      return;
    }

    const pickReady =
      pending === 'logo'
        ? state.brandingStep === 'logo_pick' && (state.generatedLogoCandidates?.length ?? 0) > 0
        : state.brandingStep === 'banner_pick' &&
          (state.generatedBannerCandidates?.length ?? 0) > 0;
    if (pickReady) {
      pendingStartTokenRef.current = null;
      setState((prev) =>
        prev.pendingImageGeneration === pending
          ? { ...prev, pendingImageGeneration: undefined, brandImageGenerationStartedAt: undefined }
          : prev
      );
      return;
    }

    const existingJob =
      state.brandImageCursorJob ?? readBrandImageCursorJob();
    if (existingJob && brandImageJobBlocksNewStart(pending, existingJob)) {
      pendingStartTokenRef.current = null;
      if (!state.brandImageCursorJob) {
        setState((prev) => ({
          ...prev,
          brandImageCursorJob: existingJob,
          brandImageGenerationStartedAt: existingJob.startedAt,
        }));
      }
      return;
    }
    if (existingJob && shouldClearBrandImageJobBeforeStart(pending, existingJob)) {
      clearBrandImageCursorJobStorage();
      const cleared = clearBrandImageTransientsForKind(
        onboardingStateRef.current,
        existingJob.kind
      );
      onboardingStateRef.current = cleared;
      setState(cleared);
    }

    const token = `${pending}:${Date.now()}`;
    pendingStartTokenRef.current = token;
    const session = onboardingSessionRef.current;

    (async () => {
      setLoading(true);
      try {
        const chargesUsage = brandImageGenerationChargesUsage(onboardingStateRef.current, pending);
        if (!chargesUsage) {
          const startBody = JSON.stringify({
            kind: pending,
            state: stateForBrandImageStartRequest(onboardingStateRef.current),
          });
          const res = await fetch('/api/onboarding/generate-images', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: startBody,
          });
          if (pendingStartTokenRef.current !== token) return;
          const data = await parseGenerateImagesResponseRef.current(res);
          if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
          handleBrandImageApiResponseRef.current(pending, data, session);
          return;
        }

        const usageRes = await fetch('/api/ai/usage', { credentials: 'include' });
        let usage: {
          monthlyUsed?: number;
          monthlyLimit?: number;
          creditBalance?: number;
          available?: boolean;
        };
        try {
          usage = (await usageRes.json()) as typeof usage;
        } catch {
          failBrandImageGenerationRef.current(pending, 'image_provider_error', session, {
            httpStatus: usageRes.status,
            code: 'usage_non_json',
            message: 'Could not read AI usage response',
          });
          return;
        }
        if (!usageRes.ok) {
          failBrandImageGenerationRef.current(pending, 'image_provider_error', session, {
            httpStatus: usageRes.status,
            code: 'ai_usage_http',
            message: 'AI usage request failed',
          });
          return;
        }
        const monthlyRemaining = (usage.monthlyLimit ?? 10) - (usage.monthlyUsed ?? 0);
        const canGenerate = monthlyRemaining > 0 || (usage.creditBalance ?? 0) > 0;
        if (!canGenerate) {
          const monthlyRemaining =
            (usage.monthlyLimit ?? 10) - (usage.monthlyUsed ?? 0);
          failBrandImageGenerationRef.current(pending, 'image_allowance_exceeded', session, {
            httpStatus: 200,
            code: 'allowance_exceeded',
            message: showDebugErrorsRef.current
              ? `remaining=${Math.max(0, monthlyRemaining)} credits=${usage.creditBalance ?? 0} used=${usage.monthlyUsed ?? 0}/${usage.monthlyLimit ?? 10}`
              : 'No AI edits remaining',
          });
          dispatchAiUsageRefresh();
          return;
        }
        if (pendingStartTokenRef.current !== token) return;

        let startBody: string;
        try {
          startBody = JSON.stringify({
            kind: pending,
            state: stateForBrandImageStartRequest(onboardingStateRef.current),
          });
        } catch (stringifyErr) {
          failBrandImageGenerationRef.current(pending, 'image_provider_error', session, {
            code: 'request_body_error',
            message:
              stringifyErr instanceof Error
                ? stringifyErr.message.slice(0, 120)
                : 'Could not build request body',
          });
          return;
        }
        const res = await fetch('/api/onboarding/generate-images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: startBody,
        });
        if (pendingStartTokenRef.current !== token) return;
        const data = await parseGenerateImagesResponseRef.current(res);
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (data.status === 'running') {
          handleBrandImageApiResponseRef.current(pending, data, session);
          return;
        }
        if (data.status === 'failed' || data.ok === false) {
          console.error('[brand-image] client_start_failure', {
            kind: pending,
            errorCode: data.errorCode,
            httpStatus: data.httpStatus,
            debugError: data.debugError,
            message: brandImageFailureDebugChatLine(data),
          });
          handleBrandImageApiResponseRef.current(pending, data, session);
          return;
        }
        if (data.status !== 'done' && data.status !== 'running' && !res.ok) {
          failFromGenerateImagesResponseRef.current(pending, data, session);
          return;
        }
        handleBrandImageApiResponseRef.current(pending, data, session);
      } catch (err) {
        if (!shouldApplyOnboardingSession(session, onboardingSessionRef.current)) return;
        if (pendingStartTokenRef.current !== token) return;
        failBrandImageGenerationRef.current(pending, 'image_provider_error', session, {
          step: 'client_start_fetch',
          code: 'network_error',
          message: err instanceof Error ? err.message.slice(0, 120) : 'network_error',
        });
      } finally {
        if (
          pendingStartTokenRef.current === token &&
          shouldApplyOnboardingSession(session, onboardingSessionRef.current)
        ) {
          setLoading(false);
        }
      }
    })();
  }, [
    state.pendingImageGeneration,
    state.brandImageCursorJob?.agentId,
    state.brandingStep,
    state.generatedLogoCandidates?.length,
    state.generatedBannerCandidates?.length,
    onboardingSessionRef,
    onboardingStateRef,
    setLoading,
  ]);

  useEffect(() => {
    let disposed = false;
    let intervalId = 0;
    const session = onboardingSessionRef.current;

    const resolveJob = () => {
      const job =
        onboardingStateRef.current.brandImageCursorJob ?? readBrandImageCursorJob();
      if (job && brandImageCursorJobIsStale(job)) {
        clearBrandImageCursorJobStorage();
        return undefined;
      }
      return job;
    };

    const clearPollingTimer = () => {
      if (intervalId) {
        window.clearInterval(intervalId);
        intervalId = 0;
      }
      pollTickRef.current = null;
    };

    const tick = async () => {
      const job = resolveJob();
      if (!job || disposed || !shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
        return;
      }
      try {
        const res = await fetch('/api/onboarding/generate-images/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            state: stateForBrandImageStatusRequest(onboardingStateRef.current),
          }),
        });
        if (disposed || !shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
          return;
        }
        const data = await parseGenerateImagesResponseRef.current(res);
        if (data.status === 'running') {
          if (data.state) {
            setState((prev) => {
              const nextJob = data.state?.brandImageCursorJob;
              if (
                nextJob &&
                prev.brandImageCursorJob?.runId === nextJob.runId &&
                prev.brandImageCursorJob?.agentId === nextJob.agentId
              ) {
                return prev;
              }
              return { ...prev, ...data.state! };
            });
          }
          return;
        }
        if (data.status === 'failed' || data.ok === false) {
          console.error('[brand-image] client_poll_failure', {
            kind: job.kind,
            errorCode: data.errorCode,
            httpStatus: data.httpStatus,
            debugError: data.debugError,
            message: brandImageFailureDebugChatLine(data),
          });
          handleBrandImageApiResponseRef.current(job.kind, data, session);
          return;
        }
        if (!res.ok) {
          console.error('[brand-image] client_poll_http_error', {
            kind: job.kind,
            httpStatus: res.status,
          });
          return;
        }
        handleBrandImageApiResponseRef.current(job.kind, data, session);
      } catch (err) {
        if (disposed || !shouldApplyOnboardingSession(session, onboardingSessionRef.current)) {
          return;
        }
        if (document.visibilityState === 'hidden') return;
        console.error('[brand-image] client_poll_network_error', {
          kind: job.kind,
          message: err instanceof Error ? err.message.slice(0, 120) : String(err),
        });
      }
    };

    const armPolling = () => {
      if (disposed) return;
      const job = resolveJob();
      const s = onboardingStateRef.current;
      const pickBlocking =
        (s.brandingStep === 'logo_pick' && (s.generatedLogoCandidates?.length ?? 0) > 0) ||
        (s.brandingStep === 'banner_pick' && (s.generatedBannerCandidates?.length ?? 0) > 0);
      if (!job || (pickBlocking && !s.pendingImageGeneration)) {
        clearPollingTimer();
        return;
      }
      if (!onboardingStateRef.current.brandImageCursorJob) {
        setState((prev) => {
          if (prev.brandImageCursorJob?.runId === job.runId) return prev;
          return {
            ...prev,
            brandImageCursorJob: job,
            brandImageGenerationStartedAt: job.startedAt,
          };
        });
      }
      pollTickRef.current = () => void tick();
      void tick();
      if (!intervalId) {
        intervalId = window.setInterval(() => void tick(), BRAND_IMAGE_POLL_INTERVAL_MS);
      }
    };

    armPolling();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void tick();
      }
    };
    const onSessionJob = () => armPolling();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('sitebuilder-brand-image-job', onSessionJob);

    return () => {
      disposed = true;
      clearPollingTimer();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('sitebuilder-brand-image-job', onSessionJob);
    };
  }, [
    state.brandImageCursorJob?.agentId,
    state.brandImageCursorJob?.runId,
    state.pendingImageGeneration,
    onboardingSessionRef,
    onboardingStateRef,
    setState,
  ]);

  const regenerateBrandImages = useCallback((kind: 'logo' | 'banner') => {
    pendingStartTokenRef.current = null;
    clearBrandImageCursorJobStorage();
    setState((prev) => {
      const cleared = clearBrandImageTransientsForKind(prev, kind);
      return {
        ...cleared,
        ...(kind === 'logo'
          ? { generatedLogoCandidates: undefined, brandingStep: 'logo_pick' as const }
          : { generatedBannerCandidates: undefined, brandingStep: 'banner_pick' as const }),
        pendingImageGeneration: kind,
        brandImageGenerationStartedAt: Date.now(),
      };
    });
  }, [onboardingStateRef, setState]);

  const resetBrandImageClient = useCallback(() => {
    pendingStartTokenRef.current = null;
    clearBrandImageCursorJobStorage();
  }, []);

  return {
    regenerateBrandImages,
    resetBrandImageClient,
    failBrandImageGeneration,
  };
}