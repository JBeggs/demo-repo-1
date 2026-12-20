import type { ChatMessage } from './types';
import { isDataImageUrl } from './onboarding-image-attachments';
import {
  imageUploadChatLabel,
  isOnboardingImageUploadToken,
  outboundTokenForImageUpload,
  type OnboardingImageUploadKind,
} from './onboarding-image-upload-turn';

const SERVER_IMAGE_PLACEHOLDER = '[stored-in-browser]';

export function scrubChatMessageContentForServer(
  content: string,
  kind?: OnboardingImageUploadKind
): string {
  if (isDataImageUrl(content)) {
    return kind ? imageUploadChatLabel(undefined, kind) : SERVER_IMAGE_PLACEHOLDER;
  }
  // Upload tokens must reach the scripted turn unchanged (labels are display-only in chat UI).
  if (isOnboardingImageUploadToken(content)) {
    return content.trim();
  }
  return content;
}

/** API/script payload: tokens only, never inline base64. */
export function onboardingMessagesForScriptedApi(messages: ChatMessage[]): ChatMessage[] {
  return messages.map((m) => {
    if (m.role !== 'user') return m;
    if (m.imageAttachmentKind) {
      return {
        ...m,
        content: outboundTokenForImageUpload(m.imageAttachmentKind),
        imageAttachmentId: undefined,
      };
    }
    if (isDataImageUrl(m.content)) {
      return { ...m, content: outboundTokenForImageUpload('logo') };
    }
    return m;
  });
}