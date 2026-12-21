'use client';

/**
 * OnboardingCloneSite — "Clone a site" option during first-time onboarding.
 *
 * Shows a URL input + notes field, analyzes the site (SSRF-safe single fetch),
 * and launches a Cursor Cloud Agent to build the site clone.
 *
 * Gemini is NOT used here — execution goes directly to Cursor Cloud Agent.
 * Missing CURSOR_API_KEY / CURSOR_BRAND_REPO_URL surfaces the env var name.
 */

import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink, Globe, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { SiteBlueprint } from '@/lib/server/site-clone-analyzer';
import {
  buildSiteCloneOwnerNotes,
  type OnboardingCapturedDetails,
  type OnboardingCloneSiteCredentials,
} from '@/lib/onboarding/onboarding-required-details';
import { ownerAuthHeaders, ownerFetch } from '@/lib/owner/owner-fetch';
import {
  persistOwnerLaunchSessionForDashboard,
  readOwnerApiCredentials,
} from '@/lib/owner/owner-auth-tokens';
import Link from 'next/link';

type Step = 'idle' | 'analyzing' | 'reviewed' | 'launching' | 'running' | 'done' | 'error';

type AgentStatus = {
  agentId: string;
  agentUrl: string;
  status: string;
  prUrl: string;
};

const POLL_INTERVAL_MS = 4_000;
const MAX_POLLS = 90;

function isFinalStatus(s: string): boolean {
  const upper = s.toUpperCase();
  return ['FINISHED', 'COMPLETED', 'SUCCEEDED', 'SUCCESS', 'COMPLETE', 'DONE',
          'FAILED', 'FAILURE', 'ERROR', 'CANCELLED', 'CANCELED', 'STOPPED'].includes(upper);
}

function statusLabel(s: string): string {
  const upper = s.toUpperCase();
  if (['FINISHED', 'COMPLETED', 'SUCCEEDED', 'SUCCESS', 'COMPLETE', 'DONE'].includes(upper)) return 'Complete';
  if (['FAILED', 'FAILURE', 'ERROR'].includes(upper)) return 'Failed';
  if (['CANCELLED', 'CANCELED', 'STOPPED'].includes(upper)) return 'Cancelled';
  return 'Running…';
}

function BlueprintRow({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <p className="text-sm">
      <span className="font-medium text-[var(--foreground)]">{label}:</span>{' '}
      <span className="text-[var(--muted)]">{value}</span>
    </p>
  );
}

interface OnboardingCloneSiteProps {
  credentials: OnboardingCloneSiteCredentials;
  /** Called when the user wants to go back to the regular wizard. */
  onBack?: () => void;
}

function CapturedDetailsSummary({ details }: { details: OnboardingCapturedDetails }) {
  return (
    <div
      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2"
      data-testid="onboarding-clone-captured-details"
    >
      <p className="text-sm font-medium text-[var(--foreground)]">
        Onboarding context included in the clone build
      </p>
      {details.summaryLines.map((line) => (
        <p key={line} className="text-sm text-[var(--muted)]">
          {line}
        </p>
      ))}
      <BlueprintRow label="Email" value={details.email} />
      {details.phone ? <BlueprintRow label="Phone" value={details.phone} /> : null}
      <BlueprintRow label="Address" value={details.address} />
    </div>
  );
}

function ownerDashboardReady(): boolean {
  const creds = readOwnerApiCredentials();
  return Boolean(creds.access && creds.companyId);
}

export function OnboardingCloneSite({ credentials, onBack }: OnboardingCloneSiteProps) {
  const { captured: capturedDetails, wizardState } = credentials;
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [passwordInput, setPasswordInput] = useState(credentials.password ?? '');
  const [step, setStep] = useState<Step>('idle');
  const [blueprint, setBlueprint] = useState<SiteBlueprint | null>(null);
  const [agent, setAgent] = useState<AgentStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pollCount = useRef(0);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const passwordReady =
    Boolean(credentials.password?.trim()) || passwordInput.trim().length >= 8;

  function reset() {
    if (pollTimer.current) clearTimeout(pollTimer.current);
    setStep('idle');
    setBlueprint(null);
    setAgent(null);
    setError(null);
    pollCount.current = 0;
  }

  async function analyze() {
    const trimmed = url.trim();
    if (!trimmed) return;
    setStep('analyzing');
    setError(null);
    setBlueprint(null);

    try {
      const res = await fetch('/api/site-clone/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        blueprint?: SiteBlueprint;
      };
      if (!res.ok || !data.blueprint) {
        setError(data.error ?? 'Site analysis failed.');
        setStep('error');
        return;
      }
      setBlueprint(data.blueprint);
      setStep('reviewed');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error.');
      setStep('error');
    }
  }

  function scheduleNextPoll(agentId: string) {
    if (pollCount.current >= MAX_POLLS) {
      setStep('error');
      setError('Build is taking longer than expected. Check the agent link above for live status.');
      return;
    }
    pollTimer.current = setTimeout(() => void poll(agentId), POLL_INTERVAL_MS);
  }

  async function poll(agentId: string) {
    pollCount.current += 1;
    try {
      const res = await fetch(`/api/site-clone/status?agentId=${encodeURIComponent(agentId)}`);
      if (!res.ok) { scheduleNextPoll(agentId); return; }
      const data = (await res.json().catch(() => ({}))) as {
        status?: string;
        prUrl?: string;
      };
      setAgent((prev) => ({
        agentId,
        agentUrl: prev?.agentUrl ?? '',
        status: data.status ?? prev?.status ?? '',
        prUrl: data.prUrl ?? prev?.prUrl ?? '',
      }));
      if (data.status && isFinalStatus(data.status)) {
        setStep('done');
      } else {
        scheduleNextPoll(agentId);
      }
    } catch {
      scheduleNextPoll(agentId);
    }
  }

  async function ensureOwnerSession(): Promise<{ ok: true } | { ok: false; message: string }> {
    const password = (credentials.password || passwordInput).trim();
    if (!password || password.length < 8) {
      return {
        ok: false,
        message: 'Enter the password you chose in the wizard (at least 8 characters).',
      };
    }

    const accountRes = await fetch('/api/site-clone/account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: credentials.accountEmail,
        password,
        companyName: credentials.companyName,
        contactEmail: credentials.contactEmail,
        firstName: credentials.firstName,
        lastName: credentials.lastName,
      }),
    });
    const accountData = (await accountRes.json().catch(() => ({}))) as {
      error?: string;
      accessToken?: string;
      refreshToken?: string;
      companyId?: string;
      email?: string;
    };
    if (!accountRes.ok || !accountData.accessToken || !accountData.companyId) {
      return { ok: false, message: accountData.error ?? 'Could not sign in to your owner account.' };
    }
    persistOwnerLaunchSessionForDashboard({
      email: (accountData.email || credentials.accountEmail).trim(),
      accessToken: accountData.accessToken,
      refreshToken: accountData.refreshToken,
      backendCompanyId: accountData.companyId,
    });
    return { ok: true };
  }

  async function launch() {
    if (!blueprint) return;
    setStep('launching');
    setError(null);

    try {
      const session = await ensureOwnerSession();
      if (!session.ok) {
        setError(session.message);
        setStep('reviewed');
        return;
      }

      const res = await ownerFetch('/api/site-clone/launch', {
        method: 'POST',
        headers: ownerAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          blueprint,
          ownerNotes: buildSiteCloneOwnerNotes(capturedDetails, wizardState, notes),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        agentId?: string;
        agentUrl?: string;
        status?: string;
        prUrl?: string;
      };
      if (!res.ok || !data.agentId) {
        setError(data.error ?? 'Launch failed.');
        setStep('reviewed');
        return;
      }
      setAgent({
        agentId: data.agentId,
        agentUrl: data.agentUrl ?? '',
        status: data.status ?? 'queued',
        prUrl: data.prUrl ?? '',
      });
      setStep('running');
      pollCount.current = 0;
      scheduleNextPoll(data.agentId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error.');
      setStep('reviewed');
    }
  }

  const isLoading = step === 'analyzing' || step === 'launching';
  const showOwnerDashboardLink =
    ownerDashboardReady() && (step === 'running' || step === 'done' || step === 'launching');

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-[var(--accent)]" />
            <CardTitle>Clone a site</CardTitle>
          </div>
          <CardDescription>
            Paste any public website URL to extract its structure, then launch a Cursor
            build that adapts it for your brand.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <CapturedDetailsSummary details={capturedDetails} />

          {/* Step 1: URL + notes */}
          {(step === 'idle' || step === 'error') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="ob-clone-url" className="text-sm font-medium text-[var(--foreground)]">
                  Website URL
                </label>
                <input
                  id="ob-clone-url"
                  type="url"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void analyze()}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                />
                <p className="text-xs text-[var(--muted)]">Public http:// or https:// only.</p>
              </div>
              <div className="space-y-1">
                <label htmlFor="ob-clone-notes" className="text-sm font-medium text-[var(--foreground)]">
                  Adaptation notes{' '}
                  <span className="font-normal text-[var(--muted)]">(optional)</span>
                </label>
                <textarea
                  id="ob-clone-notes"
                  rows={3}
                  placeholder="e.g. Keep the layout but use warmer colours and simplify the nav."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                />
              </div>
              {error && (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-300/80 bg-red-50 px-3 py-2 text-sm text-red-900 dark:border-red-700/80 dark:bg-red-950/40 dark:text-red-50"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button onClick={() => void analyze()} disabled={!url.trim() || isLoading}>
                  Analyze site
                </Button>
                {onBack && (
                  <Button variant="outline" onClick={onBack}>
                    Back to chat wizard
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Analyzing spinner */}
          {step === 'analyzing' && (
            <div className="flex items-center gap-3 py-6 text-sm text-[var(--muted)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
              Fetching and analyzing the site…
            </div>
          )}

          {/* Blueprint review */}
          {step === 'reviewed' && blueprint && (
            <div className="space-y-4">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2">
                <BlueprintRow label="Title" value={blueprint.title} />
                <BlueprintRow label="Description" value={blueprint.metaDescription} />
                {blueprint.navItems.length > 0 && (
                  <BlueprintRow label="Nav" value={blueprint.navItems.join(' · ')} />
                )}
                {blueprint.headings.length > 0 && (
                  <div className="text-sm">
                    <span className="font-medium text-[var(--foreground)]">Headings:</span>
                    <ul className="mt-1 ml-3 text-[var(--muted)] space-y-0.5">
                      {blueprint.headings.slice(0, 5).map((h, i) => (
                        <li key={i} style={{ marginLeft: `${(h.level - 1) * 12}px` }}>{h.text}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {blueprint.colorHints.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium text-[var(--foreground)]">Colours:</span>
                    {blueprint.colorHints.slice(0, 5).map((c, i) => (
                      <span key={i} className="inline-flex items-center gap-1">
                        <span className="inline-block h-3 w-3 rounded-full border border-[var(--border)]" style={{ backgroundColor: c }} />
                        <span className="text-xs text-[var(--muted)]">{c}</span>
                      </span>
                    ))}
                  </div>
                )}
                {blueprint.layoutHints.length > 0 && (
                  <BlueprintRow label="Layout" value={blueprint.layoutHints.join(', ')} />
                )}
              </div>
              <div className="space-y-1">
                <label htmlFor="ob-clone-notes-2" className="text-sm font-medium text-[var(--foreground)]">
                  Adaptation notes{' '}
                  <span className="font-normal text-[var(--muted)]">(optional)</span>
                </label>
                <textarea
                  id="ob-clone-notes-2"
                  rows={3}
                  placeholder="What to keep, rename, or change for your brand…"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                />
              </div>
              {!credentials.password && (
                <div className="space-y-1" data-testid="onboarding-clone-password">
                  <label
                    htmlFor="ob-clone-password"
                    className="text-sm font-medium text-[var(--foreground)]"
                  >
                    Owner account password
                  </label>
                  <input
                    id="ob-clone-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Same password you set in the wizard"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                  />
                  <p className="text-xs text-[var(--muted)]">
                    Needed to create or sign in to your owner account before launching the build.
                  </p>
                </div>
              )}
              {error && (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-300/80 bg-red-50 px-3 py-2 text-sm text-red-900 dark:border-red-700/80 dark:bg-red-950/40 dark:text-red-50"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button
                  onClick={() => void launch()}
                  disabled={isLoading || !passwordReady}
                  className="gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  Launch Cursor build
                </Button>
                <Button variant="outline" onClick={reset}>Start over</Button>
              </div>
            </div>
          )}

          {/* Launching */}
          {step === 'launching' && (
            <div className="flex items-center gap-3 py-6 text-sm text-[var(--muted)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
              Launching Cursor Cloud Agent…
            </div>
          )}

          {/* Running / Done */}
          {(step === 'running' || step === 'done') && agent && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
              <div className="flex items-center gap-2">
                {step === 'done' ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                ) : (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)] shrink-0" />
                )}
                <span className="text-sm font-medium text-[var(--foreground)]">
                  Cursor build {statusLabel(agent.status)}
                </span>
              </div>
              <p className="text-sm text-[var(--muted)]">
                Agent:{' '}
                {agent.agentUrl ? (
                  <a
                    href={agent.agentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs text-[var(--accent)] underline underline-offset-2"
                  >
                    {agent.agentId}
                  </a>
                ) : (
                  <span className="font-mono text-xs">{agent.agentId}</span>
                )}
              </p>
              {agent.status && (
                <p className="text-sm text-[var(--muted)]">
                  Status: <span className="font-medium text-[var(--foreground)]">{agent.status}</span>
                </p>
              )}
              {agent.prUrl && (
                <a
                  href={agent.prUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 transition-opacity"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View PR
                </a>
              )}
              {showOwnerDashboardLink ? (
                <Link
                  href="/owner"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--accent-soft)]"
                  data-testid="onboarding-clone-open-owner"
                >
                  Open owner dashboard
                </Link>
              ) : null}
              {step === 'done' && (
                <Button variant="outline" size="sm" onClick={reset} className="mt-2">
                  Clone another site
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
