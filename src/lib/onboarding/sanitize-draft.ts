import type { ChatMessage, OnboardingState } from './types';
import { scrubChatMessageContentForServer } from './onboarding-chat-image-sanitize';

export type OnboardingDraftPayload = {
  version: 1;
  updatedAt: string;
  state: OnboardingState;
  messages: ChatMessage[];
  screen: 'chat' | 'review' | 'progress';
};

const LOCAL_IMAGE_PLACEHOLDER = '[stored-in-browser]';

function stripSecretsFromOnboardingState(state: OnboardingState): OnboardingState {
  const {
    password,
    accessToken,
    refreshToken,
    logoDataUrl,
    bannerDataUrl,
    generatedLogoCandidates,
    generatedBannerCandidates,
    ...rest
  } = state;
  void password;
  void accessToken;
  void refreshToken;
  void logoDataUrl;
  void bannerDataUrl;
  void generatedLogoCandidates;
  void generatedBannerCandidates;
  const imageGenerationError = rest.imageGenerationError
    ? (() => {
        const { debug, details, publicCode, ...err } = rest.imageGenerationError as typeof rest.imageGenerationError & {
          details?: unknown;
          publicCode?: unknown;
        };
        void debug;
        void details;
        void publicCode;
        return err;
      })()
    : undefined;

  const pickStep =
    rest.brandingStep === 'logo_pick' || rest.brandingStep === 'banner_pick';

  return {
    ...rest,
    ...(pickStep
      ? {
          pendingImageGeneration: undefined,
          brandImageCursorJob: undefined,
          brandImageGenerationStartedAt: undefined,
        }
      : {}),
    ...(imageGenerationError ? { imageGenerationError } : {}),
    products: state.products.map((p) => ({
      ...p,
      imageDataUrl: p.imageDataUrl ? LOCAL_IMAGE_PLACEHOLDER : undefined,
    })),
    ...(state.generatedLogoCandidates?.length
      ? {
          generatedLogoCandidatesCount: state.generatedLogoCandidates.length,
          generatedLogoCandidatesStoredLocally: true as const,
        }
      : {}),
    ...(state.generatedBannerCandidates?.length
      ? {
          generatedBannerCandidatesCount: state.generatedBannerCandidates.length,
          generatedBannerCandidatesStoredLocally: true as const,
        }
      : {}),
    ...(logoDataUrl ? { logoStoredLocally: true as const } : {}),
    ...(bannerDataUrl ? { bannerStoredLocally: true as const } : {}),
  };
}

/** Strip secrets and large image blobs from API/client payloads (never echo password). */
export function sanitizeOnboardingStateForClient(state: OnboardingState): OnboardingState {
  return stripSecretsFromOnboardingState(state);
}

/** @deprecated use sanitizeOnboardingStateForClient */
export const sanitizeOnboardingState = sanitizeOnboardingStateForClient;

/** Server draft file — keeps password server-side; still strips image blobs. */
export function prepareOnboardingStateForDraftPersistence(state: OnboardingState): OnboardingState {
  const {
    logoDataUrl,
    bannerDataUrl,
    generatedLogoCandidates,
    generatedBannerCandidates,
    ...rest
  } = state;
  void logoDataUrl;
  void bannerDataUrl;
  void generatedLogoCandidates;
  void generatedBannerCandidates;

  const clientSafe = stripSecretsFromOnboardingState({
    ...rest,
    password: state.password,
    accessToken: state.accessToken,
    refreshToken: state.refreshToken,
  });

  return {
    ...clientSafe,
    password: state.password,
    accessToken: state.accessToken,
    refreshToken: state.refreshToken,
  };
}

export function sanitizeOnboardingMessagesForServer(messages: ChatMessage[]): ChatMessage[] {
  return messages.slice(-80).map((m) => {
    const { imageAttachmentId, imageAttachmentKind, ...rest } = m;
    void imageAttachmentId;
    const content = scrubChatMessageContentForServer(rest.content, imageAttachmentKind);
  if (content === rest.content && !imageAttachmentKind) return m;
    return { ...rest, content };
  });
}

export function mergeOnboardingStates(
  base: OnboardingState,
  incoming: Partial<OnboardingState>
): OnboardingState {
  return {
    ...base,
    ...incoming,
    products: incoming.products?.length ? incoming.products : base.products,
    social: { ...base.social, ...incoming.social },
    pageContent: { ...base.pageContent, ...incoming.pageContent },
    contextSkipped: { ...base.contextSkipped, ...incoming.contextSkipped },
    pageContentSkipped: { ...base.pageContentSkipped, ...incoming.pageContentSkipped },
    password: base.password || incoming.password,
    accessToken: base.accessToken || incoming.accessToken,
    refreshToken: base.refreshToken || incoming.refreshToken,
  };
}