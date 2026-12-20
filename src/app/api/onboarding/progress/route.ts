import { NextResponse } from 'next/server';
import { loadSiteConfigFromDisk } from '@/lib/server/load-site-config';
import {
  clearOnboardingDraft,
  companyToOnboardingHints,
  loadOnboardingDraft,
  OnboardingDraftSaveError,
  saveOnboardingDraft,
} from '@/lib/server/onboarding-draft-store';
import {
  mergeOnboardingStates,
  sanitizeOnboardingStateForClient,
} from '@/lib/onboarding/sanitize-draft';
import { resolvePhaseFromAnswers } from '@/lib/onboarding/phase-resume';
import { emptyOnboardingState, type OnboardingState } from '@/lib/onboarding/types';
import type { ChatMessage } from '@/lib/onboarding/types';
import { serverGetCompany } from '@/lib/server/backend-server';
import { attachOnboardingResponseMeta, onboardingClientMetaOnly } from '@/lib/server/onboarding-api-response';
import { getOrCreateOnboardingAiToken } from '@/lib/server/ai-usage-guard';
import { mintOnboardingAiSessionToken } from '@/lib/server/ai-usage-store';
import { requestHasBackendSuperuser } from '@/lib/server/backend-superuser';
import { assertCanMutateSite } from '@/lib/server/onboarding-guard';
import { PublishAuthError } from '@/lib/server/publish-auth';
import {
  onboardingProgressFailureMessage,
  onboardingProgressFailureStatus,
} from '@/lib/server/onboarding-progress-route';
import { cookies } from 'next/headers';

export const maxDuration = 60;

function progressError(
  status: number,
  code: string,
  message: string,
  extra?: Record<string, unknown>,
  cause?: unknown
) {
  return NextResponse.json(
    attachOnboardingResponseMeta(
      { ok: false, error: message, code, ...extra },
      { httpStatus: status, code },
      cause
    ),
    { status }
  );
}

export async function GET(request: Request) {
  try {
    const configured = await loadSiteConfigFromDisk();
    if (configured) {
      return NextResponse.json({ configured: true, draft: null });
    }

    const sessionToken = await getOrCreateOnboardingAiToken();
    const disk = await loadOnboardingDraft(sessionToken);
    let state: OnboardingState = disk?.state
      ? { ...emptyOnboardingState(), ...disk.state, products: disk.state.products || [] }
      : emptyOnboardingState();
    const messages: ChatMessage[] = disk?.messages || [];
    const screen = disk?.screen || 'chat';

    const authorization = request.headers.get('authorization');
    const companyId = request.headers.get('x-company-id');
    if (authorization?.startsWith('Bearer ') && companyId) {
      try {
        const company = await serverGetCompany(authorization.slice(7), companyId);
        state = resolvePhaseFromAnswers(
          mergeOnboardingStates(state, companyToOnboardingHints(company))
        );
      } catch {
        // ignore — draft file / local only
      }
    }

    return NextResponse.json({
      ...onboardingClientMetaOnly(),
      configured: false,
      draft: {
        state: sanitizeOnboardingStateForClient(state),
        messages,
        screen,
        updatedAt: disk?.updatedAt,
      },
    });
  } catch (err) {
    console.error('[onboarding/progress] GET failed', err);
    return progressError(
      500,
      'draft_load_failed',
      'Could not load onboarding progress. Continue from this browser or try again.',
      undefined,
      err
    );
  }
}

export async function PUT(request: Request) {
  try {
    const configured = await loadSiteConfigFromDisk();
    if (configured) {
      return progressError(
        403,
        'site_configured',
        'Site already launched',
        undefined,
        new Error('site_configured')
      );
    }

    let body: {
      state: OnboardingState;
      messages: ChatMessage[];
      screen: 'chat' | 'review' | 'progress';
      accessToken?: string;
      companyId?: string;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return progressError(
        400,
        'draft_body_invalid',
        'Request body must be JSON onboarding progress.',
        undefined,
        new Error('draft_body_invalid')
      );
    }

    if (!body?.state) {
      return progressError(
        400,
        'draft_state_missing',
        'Missing onboarding state in request body.',
        undefined,
        new Error('draft_state_missing')
      );
    }

    const authorization = request.headers.get('authorization');
    const headerCompanyId = request.headers.get('x-company-id');
    const accessToken =
      body.accessToken ||
      (authorization?.startsWith('Bearer ') ? authorization.slice(7) : undefined);
    const companyId = body.companyId || headerCompanyId || undefined;

    const sessionToken = await getOrCreateOnboardingAiToken();
    const result = await saveOnboardingDraft({
      sessionToken,
      state: body.state,
      messages: body.messages || [],
      screen: body.screen || 'chat',
      accessToken,
      companyId,
    });

    return NextResponse.json({
      ...onboardingClientMetaOnly(),
      ok: true,
      updatedAt: result.updatedAt,
      persisted: result.persisted,
      warnings: result.warnings,
    });
  } catch (err) {
    if (err instanceof OnboardingDraftSaveError) {
      return progressError(400, err.code, onboardingProgressFailureMessage(err, err.message), undefined, err);
    }
    console.error('[onboarding/progress] PUT failed', err);
    return progressError(
      onboardingProgressFailureStatus(err, 503),
      'draft_save_failed',
      onboardingProgressFailureMessage(
        err,
        'Could not save onboarding progress on the server. Your answers are still kept in this browser.'
      ),
      undefined,
      err
    );
  }
}

const ONBOARDING_AI_COOKIE = 'sb_ai_session_token';

async function mayClearOnboardingAfterLaunch(request: Request): Promise<boolean> {
  try {
    const { owner } = await assertCanMutateSite(request);
    if (owner) return true;
  } catch (err) {
    if (!(err instanceof PublishAuthError)) throw err;
    if (err.status !== 401 && err.status !== 403) throw err;
  }
  return requestHasBackendSuperuser(request);
}

/** Clear setup draft + rotate onboarding AI session (not launched site-config, company, or repos). */
export async function DELETE(request: Request) {
  try {
    const configured = await loadSiteConfigFromDisk();
    if (configured) {
      try {
        const allowed = await mayClearOnboardingAfterLaunch(request);
        if (!allowed) {
          return progressError(
            403,
            'superuser_or_owner_required',
            'Sign in as the site owner or a superuser to clear onboarding after launch.',
            undefined,
            new Error('superuser_or_owner_required')
          );
        }
      } catch (err) {
        if (err instanceof PublishAuthError) {
          return progressError(
            err.status,
            'auth_failed',
            onboardingProgressFailureMessage(err, 'Authentication required'),
            undefined,
            err
          );
        }
        throw err;
      }
    }
    const jar = await cookies();
    const priorToken = jar.get(ONBOARDING_AI_COOKIE)?.value ?? '';
    await clearOnboardingDraft(priorToken);
    const newToken = await mintOnboardingAiSessionToken();
    jar.set(ONBOARDING_AI_COOKIE, newToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 90,
    });
    return NextResponse.json({ ...onboardingClientMetaOnly(), ok: true });
  } catch (err) {
    console.error('[onboarding/progress] DELETE failed', err);
    return progressError(
      onboardingProgressFailureStatus(err, 503),
      'draft_clear_failed',
      onboardingProgressFailureMessage(err, 'Could not clear onboarding draft.'),
      undefined,
      err
    );
  }
}