'use client';

import { useEffect } from 'react';

/**
 * Keeps the browser tab title at `title`. Next.js writes the route metadata title into
 * <head> during hydration and navigation, which can land after this component's effect,
 * so the title is re-applied whenever the <title> element changes.
 */
export function useDocumentTitle(title: string | null): void {
  useEffect(() => {
    if (title === null) return;
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    // Next.js can also set the metadata title without a DOM mutation we observe
    // (e.g. document.title writes during hydration), so re-check on the next frames too.
    const raf = window.requestAnimationFrame(apply);
    const timer = window.setTimeout(apply, 0);
    const onLoad = () => apply();
    window.addEventListener('load', onLoad);
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('load', onLoad);
    };
  }, [title]);
}
