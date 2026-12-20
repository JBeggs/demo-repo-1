import { OPTIONAL_EXTRAS_CONTINUE_TOKEN, OPTIONAL_EXTRAS_SKIP_TOKEN } from './optional-extras';
import type { OnboardingPhase } from './types';

export type OnboardingScreen = 'chat' | 'review' | 'answer_review' | 'progress';

/**
 * Decide which UI screen to show after a chat API turn.
 * Do not re-open review when the user is already in chat picking optional extras.
 */
export function resolveOnboardingScreenAfterTurn(input: {
  currentScreen: OnboardingScreen;
  previousPhase: OnboardingPhase;
  nextPhase: OnboardingPhase;
  userOutbound: string;
  /** When false, "review" is not reachable yet: launch requires Check my answers first. */
  answerReviewCompleted?: boolean;
}): OnboardingScreen {
  const screen = resolveScreen(input);
  if (screen === 'review' && input.answerReviewCompleted === false) {
    return 'answer_review';
  }
  return screen;
}

function resolveScreen(input: {
  currentScreen: OnboardingScreen;
  previousPhase: OnboardingPhase;
  nextPhase: OnboardingPhase;
  userOutbound: string;
  answerReviewCompleted?: boolean;
}): OnboardingScreen {
  const { currentScreen, previousPhase, nextPhase, userOutbound } = input;
  const askedReview = /go to review/i.test(userOutbound);

  if (nextPhase === 'answer_review') {
    return currentScreen === 'answer_review' ? 'answer_review' : 'chat';
  }
  if (nextPhase === 'open_chat') {
    // Saving or skipping optional extras has nothing left to ask. Once the answers are
    // checked, go straight back to the review panel. Before that, stay in chat: Check my
    // answers is an AI call, so it must only start when the user asks for it.
    if (
      input.answerReviewCompleted === true &&
      (userOutbound === OPTIONAL_EXTRAS_CONTINUE_TOKEN ||
        userOutbound === OPTIONAL_EXTRAS_SKIP_TOKEN)
    ) {
      return 'review';
    }
    return 'chat';
  }
  if (nextPhase === 'optional_extras' || nextPhase === 'feature_consent') {
    return 'chat';
  }
  if (
    nextPhase === 'custom_domain_name' ||
    nextPhase === 'payments_providers' ||
    nextPhase === 'calcom_booking_link'
  ) {
    return 'chat';
  }
  if (nextPhase === 'review') {
    const enteringReview = previousPhase !== 'review' && previousPhase !== 'open_chat';
    if (enteringReview || askedReview) {
      return 'review';
    }
    if (currentScreen === 'chat') {
      return 'chat';
    }
    return currentScreen;
  }
  return currentScreen;
}