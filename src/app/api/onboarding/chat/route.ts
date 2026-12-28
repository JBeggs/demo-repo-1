import { NextResponse } from 'next/server';
import { runOnboardingAiTurn } from '@/lib/server/onboarding-ai';
import type { ChatMessage, OnboardingState } from '@/lib/onboarding/types';
import { emptyOnboardingState } from '@/lib/onboarding/types';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  sanitizeAssistantReply,
  sanitizeMessagesForServer,
} from '@/lib/onboarding/onboarding-chat-sanitize';
import { applyOwnerEmailRegistrationPreflight } from '@/lib/server/onboarding-chat-registration';
import { sanitizeOnboardingStateForClient } from '@/lib/onboarding/sanitize-draft';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { onboardingGenerationErrorFromUnknown } from '@/lib/server/onboarding-generation-error';
import { onboardingChatApiErrorMessage } from '@/lib/server/onboarding-chat-error-response';

export async function POST(request: Request) {
  const configured = await loadSiteConfigFromDisk();
  if (configured) {
    return NextResponse.json(
      attachOnboardingResponseMeta(
        { error: 'This site is already set up.' },
        { httpStatus: 403, code: 'site_configured' },
        new Error('site_configured')
      ),
      { status: 403 }
    );
  }

  const body = (await request.json()) as {
    messages?: ChatMessage[];
    state?: OnboardingState;
  };
  let state = resolvePhaseFromAnswers(body.state || emptyOnboardingState());
  const messages = sanitizeMessagesForServer(body.messages || [], state);
  state = await applyOwnerEmailRegistrationPreflight(request, messages, state);

  try {
    const result = await runOnboardingAiTurn({ messages, state });
    const assistantMessage = sanitizeAssistantReply(result.assistantMessage, result.state);
    return NextResponse.json(
      attachOnboardingResponseMeta({
        ...result,
        state: sanitizeOnboardingStateForClient(result.state),
        assistantMessage,
        validationError: result.validationError === true,
        embedPricingPlans: result.embedPricingPlans,
        pricingPlansSelectable: result.pricingPlansSelectable,
        pricingPlans: result.pricingPlans,
        pricingPlansLead: result.pricingPlansLead,
        selectedBillingPlanId: result.selectedBillingPlanId,
      })
    );
  } catch (err) {
    const classified = onboardingGenerationErrorFromUnknown(err, 'chat', 'chat_failed');
    console.error('[onboarding/chat]', {
      step: classified.step,
      code: classified.code,
      message: classified.message.slice(0, 300),
    });
    return NextResponse.json(
      attachOnboardingResponseMeta(
        {
          error: onboardingChatApiErrorMessage(classified),
          code: classified.code,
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