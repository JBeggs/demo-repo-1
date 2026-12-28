'use client';

import { useEffect, useState } from 'react';
import { uiString } from '@/lib/i18n/onboarding-ui';
import { saveOnboardingProgress } from '@/lib/onboarding/onboarding-persist';
import type { OnboardingState, ChatMessage } from '@/lib/onboarding/types';
import type { SocialProviderId } from '@/lib/server/social-auth-types';

type Provider = {
  id: SocialProviderId;
  name: string;
};

type Props = {
  language: string;
  state: OnboardingState;
  messages: ChatMessage[];
  screen: string;
  disabled?: boolean;
};

export function OnboardingSocialProviders({
  language,
  state,
  messages,
  screen,
  disabled,
}: Props) {
  const [providers, setProviders] = useState<Provider[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/auth/social/providers', { credentials: 'include' });
        const data = (await res.json()) as { providers?: Provider[] };
        if (!cancelled && Array.isArray(data.providers)) {
          setProviders(data.providers);
        }
      } catch {
        if (!cancelled) setProviders([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!providers.length) return null;

  return (
    <div
      className="mb-3 flex w-full min-w-0 max-w-full flex-col gap-2"
      data-testid="onboarding-social-providers"
    >
      <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap">
        {providers.map((provider) => (
          <button
            key={provider.id}
            type="button"
            disabled={disabled}
            data-testid={`onboarding-social-provider-${provider.id}`}
            className="min-h-11 min-w-0 flex-1 basis-full rounded border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-left text-sm leading-snug [overflow-wrap:anywhere] hover:bg-[var(--surface-elevated)] disabled:opacity-50 sm:basis-[calc(50%-0.25rem)]"
            onClick={() => {
              saveOnboardingProgress({ state, messages, screen: screen as 'chat' | 'review' | 'progress' });
              window.location.assign(
                `/api/auth/social/start?provider=${encodeURIComponent(provider.id)}`
              );
            }}
          >
            {uiString(language, 'socialContinueWith').replace('{provider}', provider.name)}
          </button>
        ))}
      </div>
      <p className="text-center text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
        {uiString(language, 'socialOrEnterEmail')}
      </p>
    </div>
  );
}