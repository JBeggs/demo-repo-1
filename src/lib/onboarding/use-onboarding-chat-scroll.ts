'use client';

import { useCallback, useLayoutEffect, useRef } from 'react';
import type { ChatMessage } from '@/lib/onboarding/types';
import {
  isChatNearBottom,
  scrollChatContainerToBottom,
  shouldAutoScrollChatOnMessages,
} from '@/lib/onboarding/onboarding-chat-scroll';

/**
 * Auto-scroll the onboarding message column only when new messages arrive and the
 * user was already reading near the bottom. Never uses scrollIntoView (avoids page jumps).
 */
export function useOnboardingChatScroll(messages: ChatMessage[]) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const nearBottomRef = useRef(true);
  const prevMessageCountRef = useRef(messages.length);

  const onMessagesScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    nearBottomRef.current = isChatNearBottom(el);
  }, []);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    const prevCount = prevMessageCountRef.current;
    const nextCount = messages.length;
    prevMessageCountRef.current = nextCount;
    if (!el) return;
    if (
      shouldAutoScrollChatOnMessages(prevCount, nextCount, nearBottomRef.current)
    ) {
      const behavior = prevCount === 0 ? ('auto' as ScrollBehavior) : 'smooth';
      scrollChatContainerToBottom(el, behavior);
      nearBottomRef.current = true;
    }
  }, [messages]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || messages.length === 0) return;
    scrollChatContainerToBottom(el, 'auto');
    nearBottomRef.current = true;
  }, []);

  return { scrollRef, onMessagesScroll };
}