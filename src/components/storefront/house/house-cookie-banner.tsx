'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { sfString } from '@/lib/i18n/storefront-ui';
import { asScriptedChatLang } from '@/lib/i18n/scripted-chat-lang';

const STORAGE_KEY = 'storefront_cookie_ack';
const COOKIE_PAD_VAR = '--storefront-cookie-pad';

function setCookiePad(pixels: string | null) {
  if (typeof document === 'undefined') return;
  if (!pixels) {
    document.documentElement.style.removeProperty(COOKIE_PAD_VAR);
    return;
  }
  document.documentElement.style.setProperty(COOKIE_PAD_VAR, pixels);
}

export function HouseCookieBanner({
  showPrivacyLink,
  placement = 'fixed',
  lang,
}: {
  showPrivacyLink: boolean;
  /** Phones (any orientation): inline at page top. Wide and tall screens: fixed bottom with page padding. */
  placement?: 'fixed' | 'inline';
  lang?: string | null;
}) {
  const uiLang = asScriptedChatLang(lang || 'en');
  const [visible, setVisible] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (localStorage.getItem(STORAGE_KEY) === '1') {
      setCookiePad(null);
      return;
    }
    setVisible(true);
  }, []);

  useEffect(() => {
    if (placement !== 'fixed' || !visible || !barRef.current) {
      if (placement === 'fixed') setCookiePad(null);
      return;
    }
    const el = barRef.current;
    const syncPad = () => setCookiePad(`${el.offsetHeight}px`);
    syncPad();
    const ro = new ResizeObserver(syncPad);
    ro.observe(el);
    return () => {
      ro.disconnect();
      setCookiePad(null);
    };
  }, [visible, placement]);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem(STORAGE_KEY, '1');
    setVisible(false);
    setCookiePad(null);
  };

  const positionClass =
    placement === 'inline'
      ? 'relative z-30 border-b border-[var(--border)] shadow-sm'
      : 'fixed bottom-0 left-0 right-0 z-[60] border-t border-[var(--border)] shadow-[0_-4px_20px_rgba(0,0,0,0.1)] backdrop-blur-sm dark:shadow-[0_-6px_28px_rgba(0,0,0,0.45)] max-sm:pb-[max(0.5rem,env(safe-area-inset-bottom))]';

  return (
    <div
      ref={barRef}
      data-testid="storefront-cookie-banner"
      data-cookie-placement={placement}
      className={`${positionClass} bg-[var(--surface-elevated)]/98 px-3 py-2 sm:px-4 sm:py-2`}
      role="dialog"
      aria-label={sfString(uiLang, 'cookieNoticeAria')}
    >
      <div className="mx-auto flex max-w-6xl max-sm:flex-row max-sm:items-center max-sm:gap-2 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="min-w-0 flex-1 text-[11px] leading-snug text-[var(--muted)] sm:text-sm line-clamp-3 sm:line-clamp-none">
          {sfString(uiLang, 'cookieEssentialBody')}
          {showPrivacyLink ? (
            <>
              {' '}
              {sfString(uiLang, 'cookieAnalyticsSuffix')}{' '}
              <Link
                href="/privacy"
                className="inline-flex min-h-6 items-center font-medium text-[var(--foreground)] underline"
              >
                {sfString(uiLang, 'cookiePrivacyLinkText')}
              </Link>
              .
            </>
          ) : (
            '.'
          )}
        </p>
        <Button
          type="button"
          size="sm"
          className="min-h-11 shrink-0 self-center sm:self-center"
          data-testid="storefront-cookie-dismiss"
          onClick={dismiss}
        >
          {sfString(uiLang, 'cookieDismiss')}
        </Button>
      </div>
    </div>
  );
}