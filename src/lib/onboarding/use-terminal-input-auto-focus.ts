'use client';

import { useEffect, type RefObject } from 'react';

function isFocusableAndEnabled(el: HTMLElement): boolean {
  if ('disabled' in el && (el as HTMLInputElement).disabled) return false;
  return true;
}

/**
 * Focus an enabled terminal input once when eligible; uses preventScroll for mobile keyboards.
 */
export function useTerminalInputAutoFocus(
  ref: RefObject<HTMLElement | null>,
  eligible: boolean,
  focusGeneration: string | number
): void {
  useEffect(() => {
    if (!eligible) return;
    const el = ref.current;
    if (!el || !isFocusableAndEnabled(el)) return;

    const frame = requestAnimationFrame(() => {
      const target = ref.current;
      if (!target || !isFocusableAndEnabled(target)) return;
      target.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [eligible, focusGeneration, ref]);
}