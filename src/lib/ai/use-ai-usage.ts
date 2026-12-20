'use client';

import { useCallback, useEffect, useState } from 'react';
import type { AiUsageRingModel } from './ai-usage-display';
import { defaultOnboardingAiUsage } from './default-ai-usage';
import { AI_USAGE_REFRESH_EVENT } from './ai-usage-events';

export type AiUsageSnapshot = AiUsageRingModel & {
  planLabel?: string;
};

export function useAiUsage(options?: {
  ownerHeaders?: () => Record<string, string>;
}): {
  usage: AiUsageSnapshot | null;
  refresh: () => void;
  loading: boolean;
} {
  const [usage, setUsage] = useState<AiUsageSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    const headers = options?.ownerHeaders?.() ?? {};
    void fetch('/api/ai/usage', { headers, credentials: 'include' })
      .then((r) => r.json())
      .then((d: { available?: boolean } & Partial<AiUsageSnapshot>) => {
        if (d.available) {
          setUsage(d as AiUsageSnapshot);
        } else {
          setUsage({ ...defaultOnboardingAiUsage(), planLabel: 'Free' });
        }
      })
      .catch(() => setUsage({ ...defaultOnboardingAiUsage(), planLabel: 'Free' }))
      .finally(() => setLoading(false));
  }, [options?.ownerHeaders]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onRefresh = () => refresh();
    window.addEventListener(AI_USAGE_REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(AI_USAGE_REFRESH_EVENT, onRefresh);
  }, [refresh]);

  return { usage, refresh, loading };
}