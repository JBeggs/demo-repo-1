'use client';

import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { auth } from '@/lib/api';
import Link from 'next/link';

type ChangeRequest = {
  id: string;
  createdAt: string;
  prompt: string;
  repo: string;
  status: string;
  agentUrl?: string;
  prUrl?: string;
  modelUsed?: string;
  error?: string;
};

export function PlatformChangeRequestsClient() {
  const [prompt, setPrompt] = useState('');
  const [repo, setRepo] = useState<'site-builder-testing' | 'site-builder-new'>(
    'site-builder-testing'
  );
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [cursorConfigured, setCursorConfigured] = useState<boolean | null>(null);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const authHeaders = useCallback((): HeadersInit => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    const tokens = auth.getTokens();
    if (tokens?.access) h.Authorization = `Bearer ${tokens.access}`;
    const companyId = typeof window !== 'undefined' ? localStorage.getItem('company_id') : null;
    if (companyId) h['X-Company-Id'] = companyId;
    return h;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/platform/change-requests', { headers: authHeaders() });
      if (res.status === 404) {
        setAuthorized(false);
        setRequests([]);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load requests');
      setAuthorized(true);
      setRequests(data.requests || []);
      setCursorConfigured(Boolean(data.cursorApiConfigured));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Load failed');
      setAuthorized(false);
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 20000);
    return () => window.clearInterval(t);
  }, [load]);

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/platform/change-requests', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ prompt, repo }),
      });
      if (res.status === 404) {
        setAuthorized(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submit failed');
      setPrompt('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Submit failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (authorized === false && !loading) {
    return (
      <div className="mx-auto max-w-lg p-6 pt-16 text-center text-sm text-[var(--muted)]">
        <p>Page not found.</p>
        <Link href="/" className="mt-4 inline-block text-indigo-600 hover:underline">
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 pt-12">
      <div>
        <h1 className="text-2xl font-semibold">Request a change</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Platform staff only. Sign in with your staff account (profile role <code>admin</code> or
          Django <code>is_staff</code>), and your email must be listed in <code>ADMIN_EMAILS</code>{' '}
          on Vercel.
        </p>
      </div>

      {authorized && cursorConfigured === false && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          CURSOR_API_KEY is not configured on this deployment. Add it in Vercel to launch agents.
        </p>
      )}

      {authorized && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">New request</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <textarea
              className="min-h-[120px] w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm"
              placeholder="Describe the change you want the cloud agent to make…"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            <label className="flex flex-wrap items-center gap-2 text-sm">
              Target repo
              <select
                className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1"
                value={repo}
                onChange={(e) =>
                  setRepo(e.target.value as 'site-builder-testing' | 'site-builder-new')
                }
              >
                <option value="site-builder-testing">site-builder-testing (default)</option>
                <option value="site-builder-new">site-builder-new</option>
              </select>
            </label>
            <Button
              type="button"
              disabled={submitting || cursorConfigured === false || prompt.trim().length < 12}
              onClick={() => void submit()}
            >
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Launch cloud agent
            </Button>
          </CardContent>
        </Card>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {authorized && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Requests</CardTitle>
            <Button type="button" size="sm" variant="ghost" onClick={() => void load()}>
              <RefreshCw className="mr-1 h-4 w-4" /> Refresh
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading && requests.length === 0 && (
              <p className="text-sm text-[var(--muted)]">Loading…</p>
            )}
            {requests.length === 0 && !loading && (
              <p className="text-sm text-[var(--muted)]">No requests yet.</p>
            )}
            {requests.map((r) => (
              <div key={r.id} className="rounded-lg border border-[var(--border)] p-3 text-sm">
                <p className="text-xs text-[var(--muted)]">
                  {new Date(r.createdAt).toLocaleString()} · {r.repo} · {r.status}
                  {r.modelUsed ? ` · ${r.modelUsed}` : ''}
                </p>
                <p className="mt-2 whitespace-pre-wrap">{r.prompt}</p>
                {r.error && <p className="mt-2 text-red-600">{r.error}</p>}
                <div className="mt-2 flex flex-wrap gap-3">
                  {r.agentUrl && (
                    <a
                      href={r.agentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                    >
                      Agent <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {r.prUrl && (
                    <a
                      href={r.prUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                    >
                      Pull request <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}