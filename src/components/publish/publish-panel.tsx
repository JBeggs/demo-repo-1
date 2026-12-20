'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle, Loader2, Rocket, ExternalLink, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  fetchPublishDiagnose,
  pollPublishStatus,
  startPublish,
  type VercelDiagnoseReport,
} from '@/lib/publish-client';
import type { PublishJobResult, PublishStep } from '@/lib/publish-types';
import type { StoreLayoutId } from '@/lib/site-config';
import { layoutStorageKey } from '@/lib/site-config';
import type { Company } from '@/lib/types';
import { previewRepoNameForCompany } from '@/lib/repo-name';
import { getStoredPublishRepoName, storePublishRepoName } from '@/lib/publish-repo-storage';
import { cn } from '@/lib/utils';

interface PublishPanelProps {
  company: Company;
  canManage: boolean;
  compact?: boolean;
  onPublished?: (liveUrl: string) => void;
}

export function PublishPanel({ company, canManage, compact, onPublished }: PublishPanelProps) {
  const [job, setJob] = useState<PublishJobResult | null>(null);
  const [pollingSteps, setPollingSteps] = useState<PublishStep[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [liveUrl, setLiveUrl] = useState(company.website || '');
  const [githubRepoName, setGithubRepoName] = useState(
    () => getStoredPublishRepoName(company.id) || previewRepoNameForCompany(company)
  );
  const [diagnose, setDiagnose] = useState<VercelDiagnoseReport | null>(null);
  const [diagnoseLoading, setDiagnoseLoading] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const githubOwner =
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_GITHUB_OWNER) || 'JBeggs';

  const layout =
    (typeof window !== 'undefined'
      ? (localStorage.getItem(layoutStorageKey(company.id)) as StoreLayoutId)
      : null) || 'modern';

  const stopPoll = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPoll(), [stopPoll]);

  const mergeDeployStep = (ready: boolean, url: string) => {
    setPollingSteps((prev) => {
      const base = prev || job?.steps || [];
      return base.map((s) => {
        if (s.id === 'deploy') {
          return {
            ...s,
            state: ready ? 'done' : 'running',
            detail: ready ? 'Deployment ready' : 'Building on Vercel…',
          };
        }
        if (s.id === 'live' && ready) {
          return { ...s, state: 'done', detail: url };
        }
        return s;
      });
    });
  };

  const beginPoll = (initialJob: PublishJobResult) => {
    stopPoll();
    pollRef.current = setInterval(async () => {
      try {
        const status = await pollPublishStatus({
          deploymentId: initialJob.deploymentId,
          projectName: initialJob.vercelProjectName,
          mock: initialJob.mock,
        });
        mergeDeployStep(status.ready, status.liveUrl);
        if (status.ready) {
          setLiveUrl(status.liveUrl);
          onPublished?.(status.liveUrl);
          stopPoll();
        }
      } catch {
        // keep polling
      }
    }, 1500);
  };

  const handleDiagnose = async () => {
    if (!canManage) return;
    setDiagnoseLoading(true);
    setError(null);
    try {
      const report = await fetchPublishDiagnose(githubRepoName);
      setDiagnose(report);
      if (!report.ok && report.recommendations[0]) {
        setError(report.recommendations[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection check failed');
    } finally {
      setDiagnoseLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!canManage) return;
    setError(null);
    setLoading(true);
    setPollingSteps(null);
    try {
      const result = await startPublish({
        layout,
        existingPublish: company.website
          ? { liveUrl: company.website }
          : undefined,
      });
      setJob(result);
      setGithubRepoName(result.githubRepoName);
      storePublishRepoName(company.id, result.githubRepoName);
      setPollingSteps(result.steps);
      if (!result.mock && result.liveUrl) {
        setLiveUrl(result.liveUrl);
      }
      beginPoll(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Publish failed');
    } finally {
      setLoading(false);
    }
  };

  const steps = pollingSteps || job?.steps;
  const isPublishing = loading || (steps?.some((s) => s.state === 'running') ?? false);

  return (
    <Card className={compact ? 'border-dashed' : ''}>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Rocket className="h-5 w-5 text-blue-600" />
            Publish storefront
          </CardTitle>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Creates a dedicated GitHub repo and Vercel project for {company.name}.
          </p>
          <p className="mt-2 font-mono text-xs text-[var(--muted)]">
            GitHub repo: {githubOwner}/{githubRepoName}
          </p>
        </div>
        {!compact && liveUrl && (
          <a
            href={liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
          >
            Live site <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {!canManage && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            Only business owners and admins can publish.
          </div>
        )}

        {error && (
          <div className="flex gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {diagnose && (
          <div
            className={cn(
              'rounded-lg border px-3 py-3 text-sm',
              diagnose.ok
                ? 'border-green-200 bg-green-50 text-green-950'
                : 'border-amber-200 bg-amber-50 text-amber-950'
            )}
          >
            <p className="font-medium">{diagnose.summary}</p>
            <p className="mt-1 text-xs opacity-90">
              Vercel user: {diagnose.user.username || diagnose.user.email || 'unknown'} · team:{' '}
              {diagnose.team.chosenSlug || diagnose.team.chosenId || 'personal'} (
              {diagnose.team.source})
            </p>
            {diagnose.recommendations.length > 0 && (
              <ul className="mt-2 list-inside list-disc text-xs">
                {diagnose.recommendations.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {steps && (
          <ol className="space-y-2">
            {steps.map((step) => (
              <li
                key={step.id}
                className="flex items-start gap-3 rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-sm"
              >
                <StepIcon state={step.state} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[var(--foreground)]">{step.label}</p>
                  {step.detail && (
                    <p className="truncate text-[var(--muted)]" title={step.detail}>
                      {step.detail}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Button
            type="button"
            variant="outline"
            onClick={handleDiagnose}
            disabled={!canManage || diagnoseLoading || isPublishing}
            isLoading={diagnoseLoading}
            className="w-full sm:w-auto"
          >
            Check connection
          </Button>
          <Button
            onClick={handlePublish}
            disabled={!canManage || isPublishing}
            isLoading={loading}
            className="w-full sm:w-auto"
          >
            {liveUrl ? 'Update live site' : 'Publish site'}
          </Button>
          {liveUrl && (
            <Button
              variant="outline"
              type="button"
              className="w-full sm:w-auto"
              onClick={() => window.open(liveUrl, '_blank', 'noopener,noreferrer')}
            >
              Open live site
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function StepIcon({ state }: { state: PublishStep['state'] }) {
  if (state === 'done') return <CheckCircle2 className="h-5 w-5 text-green-600" />;
  if (state === 'running') return <Loader2 className="h-5 w-5 animate-spin text-blue-600" />;
  if (state === 'error') return <AlertCircle className="h-5 w-5 text-red-600" />;
  return <Circle className={cn('h-5 w-5 text-[var(--muted)]')} />;
}