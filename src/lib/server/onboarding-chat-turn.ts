import type { OnboardingState } from '@/lib/onboarding/types';
import type { buildOnboardingSelectablePlanCards } from '@/lib/onboarding/onboarding-pricing-plans';

export type OnboardingChatTurnResult = {
  assistantMessage: string;
  state: OnboardingState;
  quickReplies?: string[];
  /** True when the assistant message is a validation error for the user's last input. */
  validationError?: boolean;
  embedPricingPlans?: boolean;
  pricingPlansSelectable?: boolean;
  pricingPlans?: ReturnType<typeof buildOnboardingSelectablePlanCards>['plans'];
  pricingPlansLead?: string;
  selectedBillingPlanId?: OnboardingState['billingPlanId'];
};

export function markPromptTurn<R extends OnboardingChatTurnResult>(turn: R): R {
  return { ...turn, validationError: false };
}

export function markValidationTurn<R extends OnboardingChatTurnResult>(turn: R): R {
  return { ...turn, validationError: true };
}