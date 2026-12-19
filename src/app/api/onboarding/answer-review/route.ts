import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import type { OnboardingState } from '@/lib/onboarding/types';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { buildAnswerReviewProposals } from '@/lib/server/onboarding-answer-review';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { onboardingGenerationErrorFromUnknown } from '@/lib/server/onboarding-generation-error';

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json(
      { errorCode: 'site_launched', proposals: [], aiStatus: 'none' as const },
      { status: 403 }
    );
  }
  let state: OnboardingState;
  try {
    const body = (await request.json()) as { state?: OnboardingState };
    state = body.state || emptyOnboardingState();
  } catch (err) {
    console.error('[answer-review] invalid request body', err);
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { errorCode: 'bad_request', proposals: [], aiStatus: 'none' as const },
        { httpStatus: 400, code: 'bad_request' },
        err
      ),
      { status: 400 }
    );
  }

  try {
    const result = await buildAnswerReviewProposals(state);
    return NextResponse.json(
      attachOnboardingResponseMeta({
        proposals: result.proposals,
        usesOwnerAiAllowance: result.usedOwnerAiAllowance,
        aiStatus: result.aiStatus,
        answerReviewDebugNotes: result.debugNotes,
      })
    );
  } catch (err) {
    const classified = onboardingGenerationErrorFromUnknown(err, 'answer_review', 'review_failed');
    console.error('[onboarding/answer-review]', {
      step: classified.step,
      code: classified.code,
      message: classified.message.slice(0, 300),
    });
    return NextResponse.json(
      attachOnboardingResponseMeta(
        {
          proposals: [],
          usesOwnerAiAllowance: false,
          aiStatus: 'failed' as const,
          errorCode: classified.code,
          error: 'Answer review failed. Please try again.',
        },
        {
          step: classified.step,
          httpStatus: 500,
          code: classified.code,
        },
        err
      ),
      { status: 500 }
    );
  }
}