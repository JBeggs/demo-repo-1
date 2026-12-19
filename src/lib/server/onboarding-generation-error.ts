/** Single-path onboarding generation failure (chat, review, launch, brand images). */
export class OnboardingGenerationError extends Error {
  readonly code: string;
  readonly step: string;

  constructor(code: string, message: string, step: string) {
    super(message);
    this.name = 'OnboardingGenerationError';
    this.code = code;
    this.step = step;
  }
}

export function onboardingGenerationErrorFromUnknown(
  err: unknown,
  step: string,
  code = 'generation_failed'
): OnboardingGenerationError {
  if (err instanceof OnboardingGenerationError) return err;
  const message = err instanceof Error ? err.message.slice(0, 400) : String(err).slice(0, 400);
  return new OnboardingGenerationError(code, message || code, step);
}