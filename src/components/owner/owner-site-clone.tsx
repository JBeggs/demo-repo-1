'use client';

/**
 * OwnerSiteClone — "Clone a site" panel for the owner editor.
 *
 * Flow:
 * 1. Owner pastes a public URL + optional notes.
 * 2. POST /api/site-clone/analyze → SSRF-safe blueprint extraction.
 * 3. Blueprint is shown for review; owner can add/edit notes.
 * 4. POST /api/site-clone/launch → Cursor Cloud Agent (chat prompt built server-side).
 * 5. UI polls /api/owner/cursor-build?agentId=... and shows live status + PR link.
 *
 * Rules enforced here:
 * - Gemini is NEVER called; this component is execution-only via Cursor Cloud Agent.
 * - CURSOR_API_KEY / CURSOR_BRAND_REPO_URL missing → surface the exact env var name.
 * - Single fetch per step — no retries or fallbacks in the UI.
 */

import { useCallback, useRef, useState } from 'react';
import { ExternalLink, Loader2, Globe, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ownerFetch, ownerAuthHeaders } from '@/lib/owner/owner-fetch';
import type { SiteBlueprint } from '@/lib/server/site-clone-analyzer';

type Step = 'idle' | 'analyzing' | 'reviewed' | 'launching' | 'running' | 'done' | 'error';

type AgentStatus = {
  agentId: string;
  agentUrl: string;
  runId: string;
  status: string;
  prUrl: string;
};

const POLL_INTERVAL_MS = 4_000;
const MAX_POLLS = 90; // ~6 minutes

function isFinalStatus(s: string): boolean {
  const upper = s.toUpperCase();
  return (
    upper === 'FINISHED' ||
    upper === 'COMPLETED' ||
    upper === 'SUCCEEDED' ||
    upper === 'SUCCESS' ||
    upper === 'COMPLETE' ||
    upper === 'DONE' ||
    upper === 'FAILED' ||
    upper === 'FAILURE' ||
    upper === 'ERROR' ||
    upper === 'CANCELLED' ||
    upper === 'CANCELED' ||
    upper === 'STOPPED'
  );
}

function statusLabel(s: string): string {
  const upper = s.toUpperCase();
  if (upper === 'FINISHED' || upper === 'COMPLETED' || upper === 'SUCCEEDED' || upper === 'SUCCESS' || upper === 'COMPLETE' || upper === 'DONE') return 'Complete';
  if (upper === 'FAILED' || upper === 'FAILURE' || upper === 'ERROR') return 'Failed';
  if (upper === 'CANCELLED' || upper === 'CANCELED' || upper === 'STOPPED') return 'Cancelled';
  if (upper === 'QUEUED' || upper === 'PENDING') return 'Queued…';
  return 'Running…';
}

function BlueprintSummary({ bp }: { bp: SiteBlueprint }) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 text-sm space-y-2">
      {bp.title && (
        <p><span className="font-medium text-[var(--foreground)]">Title:</span>{' '}<span className="text-[var(--muted)]">{bp.title}</span></p>
      )}
      {bp.metaDescription && (
        <p><span className="font-medium text-[var(--foreground)]">Description:</span>{' '}<span className="text-[var(--muted)]">{bp.metaDescription}</span></p>
      )}
      {bp.navItems.length > 0 && (
        <p><span className="font-medium text-[var(--foreground)]">Nav:</span>{' '}<span className="text-[var(--muted)]">{bp.navItems.join(' · ')}</span></p>
      )}
      {bp.headings.length > 0 && (
        <div>
          <span className="font-medium text-[var(--foreground)]">Headings:</span>
          <ul className="mt-1 ml-3 space-y-0.5 text-[var(--muted)]">
            {bp.headings.slice(0, 6).map((h, i) => (
              <li key={i} style={{ marginLeft: `${(h.level - 1) * 12}px` }}>
                {h.text}
              </li>
            ))}
          </ul>
        </div>
      )}
      {bp.colorHints.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-[var(--foreground)]">Colours:</span>
          {bp.colorHints.slice(0, 6).map((c, i) => (
            <span key={i} className="inline-flex items-center gap-1">
              <span
                className="inline-block h-3 w-3 rounded-full border border-[var(--border)]"
                style={{ backgroundColor: c }}
              />
              <span className="text-[var(--muted)] text-xs">{c}</span>
            </span>
          ))}
        </div>
      )}
      {bp.fontFamilies.length > 0 && (
        <p><span className="font-medium text-[var(--foreground)]">Fonts:</span>{' '}<span className="text-[var(--muted)]">{bp.fontFamilies.join(', ')}</span></p>
      )}
      {bp.layoutHints.length > 0 && (
        <p><span className="font-medium text-[var(--foreground)]">Layout:</span>{' '}<span className="text-[var(--muted)]">{bp.layoutHints.join(', ')}</span></p>
      )}
    </div>
  );
}

export function OwnerSiteClone({ ownerHeaders }: { ownerHeaders?: () => Record<string, string> }) {
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [step, setStep] = useState<Step>('idle');
  const [blueprint, setBlueprint] = useState<SiteBlueprint | null>(null);
  const [agent, setAgent] = useState<AgentStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pollCount = useRef(0);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const headers = useCallback(
    () => ownerHeaders?.() ?? ownerAuthHeaders({ 'Content-Type': 'application/json' }),
    [ownerHeaders]
  );

  function reset() {
    if (pollTimer.current) clearTimeout(pollTimer.current);
    setStep('idle');
    setBlueprint(null);
    setAgent(null);
    setError(null);
    pollCount.current = 0;
  }

  async function analyze() {
    if (!url.trim()) return;
    setStep('analyzing');
    setError(null);
    setBlueprint(null);

    try {
      const res = await fetch('/api/site-clone/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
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
      setError(e instanceof Error ? e.message : 'Network error during analysis.');
      setStep('error');
    }
  }

  function scheduleNextPoll(agentId: string) {
    if (pollCount.current >= MAX_POLLS) {
      setStep('error');
      setError('Build is taking longer than expected. Check the agent link for status.');
      return;
    }
    pollTimer.current = setTimeout(() => void poll(agentId), POLL_INTERVAL_MS);
  }

  async function poll(agentId: string) {
    pollCount.current += 1;
    try {
      const res = await ownerFetch(`/api/owner/cursor-build?agentId=${encodeURIComponent(agentId)}`, {
        headers: headers(),
      });
      if (!res.ok) {
        scheduleNextPoll(agentId);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        status?: string;
        prUrl?: string;
        latestRunId?: string;
      };
      setAgent((prev) => ({
        agentId,
        agentUrl: prev?.agentUrl ?? '',
        runId: data.latestRunId ?? prev?.runId ?? '',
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

  async function launch() {
    if (!blueprint) return;
    setStep('launching');
    setError(null);

    try {
      const res = await ownerFetch('/api/site-clone/launch', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ blueprint, ownerNotes: notes }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        agentId?: string;
        agentUrl?: string;
        runId?: string;
        status?: string;
        prUrl?: string;
        code?: string;
      };

      if (!res.ok || !data.agentId) {
        setError(data.error ?? 'Launch failed.');
        setStep('error');
        return;
      }

      const agentStatus: AgentStatus = {
        agentId: data.agentId,
        agentUrl: data.agentUrl ?? '',
        runId: data.runId ?? '',
        status: data.status ?? 'queued',
        prUrl: data.prUrl ?? '',
      };
      setAgent(agentStatus);
      setStep('running');
      pollCount.current = 0;
      scheduleNextPoll(data.agentId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Network error during launch.');
      setStep('error');
    }
  }

  const isLoading = step === 'analyzing' || step === 'launching';

  return (
    <Card className="mx-auto max-w-3xl">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-[var(--accent)]" />
          <CardTitle className="text-lg">Clone a site</CardTitle>
        </div>
        <CardDescription>
          Paste a public website URL to extract its structure and launch a Cursor build
          that adapts it for your brand.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">

        {/* Step 1: URL input */}
        {(step === 'idle' || step === 'error') && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="clone-url" className="text-sm font-medium text-[var(--foreground)]">
                Website URL
              </label>
              <input
                id="clone-url"
                type="url"
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void analyze()}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/50"
                aria-describedby="clone-url-hint"
              />
              <p id="clone-url-hint" className="text-xs text-[var(--muted)]">
                Must be a public https:// or http:// URL.
              </p>
            </div>
            <div className="space-y-1">
              <label htmlFor="clone-notes" className="text-sm font-medium text-[var(--foreground)]">
                Business name &amp; adaptation notes{' '}
                <span className="text-[var(--muted)] font-normal">(optional)</span>
              </label>
              <textarea
                id="clone-notes"
                rows={3}
                placeholder="e.g. My business name is Acme Plumbing. Keep the layout but change colours to blue."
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
            <Button onClick={() => void analyze()} disabled={!url.trim()} className="w-full sm:w-auto">
              Analyze site
            </Button>
          </div>
        )}

        {/* Analyzing spinner */}
        {step === 'analyzing' && (
          <div className="flex items-center gap-3 py-4 text-sm text-[var(--muted)]">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
            Fetching and analyzing the site…
          </div>
        )}

        {/* Step 2: Blueprint review + launch */}
        {(step === 'reviewed') && blueprint && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-medium text-[var(--foreground)]">Site blueprint extracted:</p>
              <BlueprintSummary bp={blueprint} />
            </div>
            <div className="space-y-1">
              <label htmlFor="clone-notes-review" className="text-sm font-medium text-[var(--foreground)]">
                Adaptation notes{' '}
                <span className="text-[var(--muted)] font-normal">(optional)</span>
              </label>
              <textarea
                id="clone-notes-review"
                rows={3}
                placeholder="What to keep, rename, or change for your brand…"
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
              <Button onClick={() => void launch()} disabled={isLoading} className="gap-2">
                <Sparkles className="h-4 w-4" />
                Launch Cursor build
              </Button>
              <Button variant="outline" onClick={reset}>
                Start over
              </Button>
            </div>
          </div>
        )}

        {/* Launching spinner */}
        {step === 'launching' && (
          <div className="flex items-center gap-3 py-4 text-sm text-[var(--muted)]">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
            Launching Cursor Cloud Agent…
          </div>
        )}

        {/* Step 3: Running / Done */}
        {(step === 'running' || step === 'done') && agent && (
          <div className="space-y-3">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2 text-sm">
              <div className="flex items-center gap-2">
                {step === 'done' ? (
                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                ) : (
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)] shrink-0" />
                )}
                <span className="font-medium text-[var(--foreground)]">
                  Cursor build {statusLabel(agent.status)}
                </span>
              </div>
              <p className="text-[var(--muted)]">
                Agent ID:{' '}
                {agent.agentUrl ? (
                  <a
                    href={agent.agentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs text-[var(--accent)] underline underline-offset-2 hover:no-underline"
                  >
                    {agent.agentId}
                  </a>
                ) : (
                  <span className="font-mono text-xs">{agent.agentId}</span>
                )}
              </p>
              {agent.status && (
                <p className="text-[var(--muted)]">Status: <span className="font-medium text-[var(--foreground)]">{agent.status}</span></p>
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
            </div>
            {step === 'done' && (
              <Button variant="outline" size="sm" onClick={reset}>
                Clone another site
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
