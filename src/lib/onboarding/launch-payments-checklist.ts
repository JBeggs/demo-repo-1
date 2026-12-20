import type { OnboardingState } from './types';

export function launchPaymentsChecklistVisible(state: OnboardingState): boolean {
  return (
    state.featureConsent?.online_card_checkout === true ||
    Boolean(
      state.paymentProviderChoice &&
        state.paymentProviderChoice !== 'undecided'
    )
  );
}

export function launchPaymentsProviderLabels(state: OnboardingState): string {
  return 'Yoco';
}