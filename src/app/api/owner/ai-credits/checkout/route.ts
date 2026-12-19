import { NextResponse } from 'next/server';
import { getCreditPack } from '@/config/ai-allowances';
import { addCredits } from '@/lib/server/ai-usage-store';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import { mockApiEnabled } from '@/lib/server/mock-backend';
import { aiUsageBackendEnabled, backendAiCreditsCheckout } from '@/lib/server/ai-usage-backend';
import { ownerAiAuth } from '@/lib/server/ai-usage-guard';
import { ownerRouteErrorResponse } from '@/lib/server/owner-route-response';

export async function POST(request: Request) {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (!owner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = (await request.json()) as {
      packId: string;
      provider?: 'payfast' | 'yoco';
      /** @deprecated use provider */
      paymentMethod?: 'payfast' | 'yoco' | 'cash';
    };
    const pack = getCreditPack(body.packId);
    if (!pack) {
      return NextResponse.json({ error: 'Unknown credit pack' }, { status: 400 });
    }
    const provider = body.provider || body.paymentMethod || 'yoco';
    const auth = ownerAiAuth(owner);
    const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    if (aiUsageBackendEnabled() && !mockApiEnabled()) {
      if (provider === 'cash') {
        return NextResponse.json(
          { error: 'Use yoco or payfast — webhooks credit the balance' },
          { status: 400 }
        );
      }
      const packId = pack.id as 'credits_100' | 'credits_500';
      const payload = await backendAiCreditsCheckout(auth, {
        packId,
        provider,
        successUrl: `${origin}/owner?credits=success`,
        cancelUrl: `${origin}/owner?credits=cancel`,
      });
      return NextResponse.json(payload);
    }

    if (mockApiEnabled() || provider === 'cash') {
      await addCredits(owner.companyId, pack.credits);
      return NextResponse.json({
        completed: true,
        creditsAdded: pack.credits,
        message: `Added ${pack.credits} credits (mock/cash).`,
      });
    }

    return NextResponse.json(
      { error: 'Enable AI_USAGE_BACKEND for live yoco/payfast checkout' },
      { status: 501 }
    );
  } catch (err) {
    if (err instanceof PublishAuthError) {
      return ownerRouteErrorResponse(err, {
        status: err.status,
        code: 'owner_auth_failed',
        userMessage: err.message,
      });
    }
    return ownerRouteErrorResponse(err, {
      status: 500,
      code: 'ai_credits_checkout_failed',
      userMessage: 'Checkout failed',
    });
  }
}