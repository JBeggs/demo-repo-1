import { NextResponse } from 'next/server';
import { resolveAiUsageForRequest } from '@/lib/server/resolve-ai-usage';
import { attachOnboardingResponseMeta } from '@/lib/server/onboarding-api-response';
import { nonEmptyErrorMessage } from '@/lib/server/ai-client';

/** Non-blocking AI allowance snapshot for onboarding session or owner company. */
export async function GET(request: Request) {
  try {
    const usage = await resolveAiUsageForRequest(request);
    return NextResponse.json({
      available: true,
      ...usage,
    });
  } catch (err) {
    const message = nonEmptyErrorMessage(err, 'AI usage lookup failed.');
    const status =
      err instanceof Error && message.includes('AI_USAGE_BACKEND') ? 500 : 503;
    console.error('[api/ai/usage]', message);
    return NextResponse.json(
      attachOnboardingResponseMeta(
        {
          available: false,
          error: message,
          code: status === 500 ? 'ai_usage_backend_required' : 'ai_usage_failed',
        },
        { httpStatus: status, code: 'ai_usage_failed' },
        err
      ),
      { status }
    );
  }
}