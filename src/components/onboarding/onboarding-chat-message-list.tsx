'use client';

import { Loader2 } from 'lucide-react';
import type { ChatMessage } from '@/lib/onboarding/types';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { OnboardingSelectablePlanCards } from '@/components/onboarding/onboarding-selectable-plan-cards';
import type { AiPlanId } from '@/config/ai-allowances';
import type { BillingInterval } from '@/config/billing-checkout';
import { cn } from '@/lib/utils';
import { displayUserChatContent } from '@/lib/onboarding/onboarding-user-message';
import { readOnboardingImageAttachment } from '@/lib/onboarding/onboarding-image-attachments';
import { imageUploadChatLabel } from '@/lib/onboarding/onboarding-image-upload-turn';
import type { OnboardingPhase } from '@/lib/onboarding/types';

export function OnboardingChatMessageList({
  messages,
  loading,
  brandImageWorking,
  chatLanguage,
  phase,
  className,
  onSelectPlan,
  billingInterval,
  onBillingIntervalChange,
  planPickerDisabled,
  selectedPlanId,
}: {
  messages: ChatMessage[];
  loading: boolean;
  brandImageWorking?: boolean;
  chatLanguage?: string;
  phase?: OnboardingPhase;
  onSelectPlan?: (
    token: string,
    planId: AiPlanId,
    title: string,
    interval: BillingInterval
  ) => void;
  billingInterval?: BillingInterval;
  onBillingIntervalChange?: (interval: BillingInterval) => void;
  planPickerDisabled?: boolean;
  /** The plan currently chosen in the wizard state (the single source of truth for the picker). */
  selectedPlanId: AiPlanId | undefined;
  /** When nested in a parent scroll container, omit overflow here. */
  className?: string;
}) {
  return (
    <div className={cn('min-w-0 space-y-4 overflow-x-hidden px-4 py-4', className)}>
      {messages.map((m, index) => (
        <MessageBubble
          key={m.id}
          role={m.role}
          message={m}
          chatLanguage={chatLanguage}
          phase={phase}
        onSelectPlan={onSelectPlan}
        billingInterval={billingInterval}
        onBillingIntervalChange={onBillingIntervalChange}
        planPickerDisabled={planPickerDisabled}
        selectedPlanId={selectedPlanId}
          testId={
            m.role === 'assistant' && messages.findIndex((x) => x.role === 'assistant') === index
              ? 'onboarding-first-assistant-message'
              : undefined
          }
        />
      ))}
      {(loading || brandImageWorking) && (
        <div
          className="flex items-center gap-2 text-sm text-[var(--muted)]"
          aria-live="polite"
          aria-busy="true"
        >
          <span className="flex gap-1">
            <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] opacity-80 [animation-delay:0ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] opacity-80 [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[var(--brand)] opacity-80 [animation-delay:300ms]" />
          </span>
          <Loader2 className="h-4 w-4 animate-spin opacity-80 text-[var(--brand)]" />
          <span>
            {brandImageWorking
              ? uiString(chatLanguage, 'brandImageChatWorking')
              : 'Thinking…'}
          </span>
        </div>
      )}
    </div>
  );
}

function MessageBubble({
  role,
  message,
  chatLanguage,
  phase,
  onSelectPlan,
  billingInterval,
  onBillingIntervalChange,
  planPickerDisabled,
  selectedPlanId,
  testId,
}: {
  role: string;
  message: ChatMessage;
  chatLanguage?: string;
  phase?: OnboardingPhase;
  onSelectPlan?: (
    token: string,
    planId: AiPlanId,
    title: string,
    interval: BillingInterval
  ) => void;
  billingInterval?: BillingInterval;
  onBillingIntervalChange?: (interval: BillingInterval) => void;
  planPickerDisabled?: boolean;
  selectedPlanId: AiPlanId | undefined;
  testId?: string;
}) {
  const isUser = role === 'user';
  const attachmentSrc = message.imageAttachmentId
    ? readOnboardingImageAttachment(message.imageAttachmentId)
    : undefined;
  const visibleContent = isUser
    ? message.imageAttachmentKind
      ? imageUploadChatLabel(chatLanguage, message.imageAttachmentKind)
      : displayUserChatContent(message.content, chatLanguage, phase)
    : message.content;
  const paragraphs = formatAssistantParagraphs(visibleContent);
  return (
    <div className={cn('flex', isUser ? 'justify-end' : 'justify-start')}>
      <div
        data-testid={testId}
        className={cn(
          'max-w-[min(92%,32rem)] min-w-0 overflow-x-hidden break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm [overflow-wrap:anywhere]',
          isUser
            ? 'border border-[var(--border)] bg-[var(--surface-elevated)] text-[var(--foreground)]'
            : 'border border-[var(--chip-border)] bg-[var(--accent-soft)] text-[var(--foreground)] dark:bg-[var(--surface-elevated)]'
        )}
      >
        {attachmentSrc ? (
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- local data URL thumbnail */}
            <img
              src={attachmentSrc}
              alt={
                paragraphs[0] ||
                (message.imageAttachmentKind
                  ? imageUploadChatLabel(chatLanguage, message.imageAttachmentKind)
                  : 'Uploaded image')
              }
              className="h-14 w-14 shrink-0 rounded-md border border-[var(--border)] object-cover"
            />
            <span className="sr-only">{paragraphs[0]}</span>
          </div>
        ) : (
          paragraphs.map((p, i) => (
            <p
              key={i}
              className={cn('min-w-0 break-words whitespace-pre-wrap [overflow-wrap:anywhere]', i > 0 && 'mt-2')}
            >
              {p.replace(/\*\*/g, '')}
            </p>
          ))
        )}
        {!isUser && message.embedPricingPlans && message.pricingPlansSelectable && onSelectPlan ? (
          <OnboardingSelectablePlanCards
            language={chatLanguage}
            lead={message.pricingPlansLead}
            selectedPlanId={selectedPlanId}
            billingInterval={billingInterval}
            onBillingIntervalChange={onBillingIntervalChange}
            disabled={planPickerDisabled}
            onSelectPlan={onSelectPlan}
          />
        ) : null}
      </div>
    </div>
  );
}

function formatAssistantParagraphs(content: string): string[] {
  const trimmed = content.trim();
  if (!trimmed) return [''];
  return trimmed.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
}