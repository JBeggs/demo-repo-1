import type { ChatMessage } from './types';

export type OnboardingChatTurn = {
  assistant: ChatMessage;
  user?: ChatMessage;
};

/** Pair assistant prompts with the user reply that followed (scripted chat log). */
export function onboardingChatTurns(messages: ChatMessage[]): OnboardingChatTurn[] {
  const turns: OnboardingChatTurn[] = [];
  let pending: OnboardingChatTurn | null = null;
  for (const msg of messages) {
    if (msg.role === 'assistant') {
      if (pending && !pending.user) turns.push(pending);
      pending = { assistant: msg };
      continue;
    }
    if (msg.role === 'user' && pending) {
      pending.user = msg;
      turns.push(pending);
      pending = null;
    }
  }
  if (pending) turns.push(pending);
  return turns;
}

export function stripMarkdownForTerminalPrompt(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .trim();
}