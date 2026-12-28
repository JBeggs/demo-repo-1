'use client';

import { Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AiUsageRingLive } from '@/components/ai/ai-usage-ring';
import { OnboardingChatMessageList } from '@/components/onboarding/onboarding-chat-message-list';
import { VoiceChatControls } from '@/components/chat/voice-chat-controls';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { ONBOARDING_CHANGE_PLAN_TOKEN } from '@/lib/onboarding/onboarding-plan-selection';
import { planDisplayTitle } from '@/lib/onboarding/onboarding-plan-selection';
import { onboardingAnswerReviewEntryAllowed } from '@/lib/onboarding/onboarding-answer-review-entry';
import type { ChatMessage, OnboardingState } from '@/lib/onboarding/types';
import type { AiPlanId } from '@/config/ai-allowances';
import { SiteResetControl } from '@/components/onboarding/site-reset-control';
import { cn } from '@/lib/utils';

export function OnboardingTerminalLogPanel({
  open,
  onClose,
  chatLang,
  state,
  messages,
  loading,
  launching,
  siteLaunched,
  showCloneSite,
  onCloneSite,
  onStartOver,
  onSendChat,
  goToScreen,
  summary,
  speakEnabled,
  onSpeakEnabledChange,
  composerValue,
  onComposerChange,
  composerMaxLength,
  lastAssistantText,
  onSelectPlan,
  onBillingIntervalChange,
}: {
  open: boolean;
  onClose: () => void;
  chatLang: string;
  state: OnboardingState;
  messages: ChatMessage[];
  loading: boolean;
  launching: boolean;
  siteLaunched: boolean;
  showCloneSite: boolean;
  onCloneSite?: () => void;
  onStartOver: () => void;
  onSendChat: (token: string) => void;
  goToScreen: (screen: 'answer_review' | 'review' | 'chat') => void;
  summary: { label: string; value: string }[];
  speakEnabled: boolean;
  onSpeakEnabledChange: (v: boolean) => void;
  composerValue: string;
  onComposerChange: (v: string) => void;
  composerMaxLength?: number;
  lastAssistantText?: string;
  onSelectPlan: (
    token: string,
    planId: AiPlanId,
    title: string,
    interval: import('@/config/billing-checkout').BillingInterval
  ) => void;
  onBillingIntervalChange: (interval: import('@/config/billing-checkout').BillingInterval) => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex min-w-0 max-w-full flex-col overflow-x-hidden bg-[var(--terminal-bg)] font-mono text-[var(--terminal-fg)]"
      data-testid="onboarding-terminal-log-panel"
      role="dialog"
      aria-modal="true"
      aria-label={uiString(chatLang, 'terminalChatOpen')}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--terminal-border)] px-3 py-2 sm:px-4">
        <p className="text-xs uppercase tracking-widest text-[var(--terminal-muted)]">
          {uiString(chatLang, 'terminalLogTitle')}
        </p>
        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
          <AiUsageRingLive language={chatLang} size="sm" />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-11 h-11 text-xs uppercase tracking-wide"
            onClick={onClose}
          >
            {uiString(chatLang, 'terminalChatClose')}
          </Button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain border-b border-[var(--terminal-border)] lg:border-b-0 lg:border-r"
          data-testid="onboarding-messages-scroll"
        >
          <OnboardingChatMessageList
            messages={messages}
            loading={loading}
            brandImageWorking={false}
            chatLanguage={chatLang}
            phase={state.phase}
            planPickerDisabled={loading || launching}
            selectedPlanId={state.billingPlanId}
            billingInterval={state.billingPlanInterval ?? 'monthly'}
            onBillingIntervalChange={onBillingIntervalChange}
            onSelectPlan={onSelectPlan}
          />
        </div>
        <aside className="w-full shrink-0 overflow-y-auto p-3 text-xs sm:max-w-sm sm:p-4">
          <p className="mb-2 font-medium uppercase tracking-wide text-[var(--terminal-muted)]">
            {uiString(chatLang, 'collectedDetails')}
          </p>
          <ul className="space-y-2">
            {summary.map((row) => (
              <li
                key={row.label}
                className="flex min-w-0 justify-between gap-2 border-b border-[var(--terminal-border)]/50 pb-2"
              >
                <span className="min-w-0 shrink text-[var(--terminal-muted)] [overflow-wrap:anywhere]">
                  {row.label}
                </span>
                <span className="min-w-0 max-w-[55%] shrink-0 text-right [overflow-wrap:anywhere]">
                  {row.value || '—'}
                </span>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <div className="shrink-0 space-y-2 border-t border-[var(--terminal-border)] px-3 py-3 sm:px-4">
        <div className="flex flex-wrap gap-2">
          <VoiceChatControls
            languageCode={state.chatLanguage || chatLang}
            customLocale={state.chatLanguageCustom}
            unavailableHint={uiString(chatLang, 'micUnavailableTooltip')}
            composerValue={composerValue}
            onComposerChange={onComposerChange}
            maxLength={composerMaxLength}
            speakEnabled={speakEnabled}
            onSpeakEnabledChange={onSpeakEnabledChange}
            lastAssistantText={lastAssistantText}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {!siteLaunched && showCloneSite && onCloneSite ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="inline-flex min-h-11 gap-1.5 text-xs sm:hidden"
                data-testid="onboarding-clone-site-mobile"
                onClick={onCloneSite}
              >
                <Globe className="h-3.5 w-3.5" aria-hidden />
                {uiString(chatLang, 'cloneSite')}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="hidden min-h-11 gap-1.5 text-xs sm:inline-flex"
                data-testid="onboarding-clone-site"
                onClick={onCloneSite}
              >
                <Globe className="h-3.5 w-3.5" aria-hidden />
                {uiString(chatLang, 'cloneSite')}
              </Button>
            </>
          ) : null}
          {state.billingPlanId &&
          state.phase !== 'choose_plan' &&
          state.phase !== 'language' &&
          !siteLaunched ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 text-xs"
              data-testid="onboarding-change-plan"
              onClick={() => onSendChat(ONBOARDING_CHANGE_PLAN_TOKEN)}
            >
              {uiString(chatLang, 'changePlanButton')}
            </Button>
          ) : null}
          {!siteLaunched ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 text-xs"
              title={uiString(chatLang, 'startOverHint')}
              onClick={() => void onStartOver()}
            >
              {uiString(chatLang, 'startOver')}
            </Button>
          ) : null}
          {onboardingAnswerReviewEntryAllowed(state) ||
          (state.answerReview?.completed && state.phase !== 'answer_review') ? (
            <Button
              type="button"
              size="sm"
              className={cn('min-h-11 text-xs')}
              onClick={() =>
                goToScreen(state.answerReview?.completed ? 'review' : 'answer_review')
              }
            >
              {state.answerReview?.completed
                ? uiString(chatLang, 'jumpReview')
                : uiString(chatLang, 'checkMyAnswers')}
            </Button>
          ) : null}
        </div>
        {siteLaunched ? (
          <SiteResetControl chatLanguage={chatLang} variant="terminal" />
        ) : null}
        {state.billingPlanId && !siteLaunched ? (
          <p className="text-[11px] text-[var(--terminal-muted)]">
            {planDisplayTitle(chatLang, state.billingPlanId)}
          </p>
        ) : null}
      </div>
    </div>
  );
}