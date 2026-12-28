import type { OnboardingPhase } from './types';

export type TerminalComposerFocusContext = {
  loading: boolean;
  launching: boolean;
  brandImageBusy: boolean;
  browsingHistory: boolean;
  terminalChatOpen: boolean;
  terminalPreviewOpen: boolean;
  answerReviewOpen: boolean;
  isVisualPrimaryStep: boolean;
  phase: OnboardingPhase;
};

function terminalOverlayBlocksFocus(ctx: TerminalComposerFocusContext): boolean {
  return (
    ctx.terminalChatOpen ||
    ctx.terminalPreviewOpen ||
    ctx.answerReviewOpen ||
    ctx.browsingHistory
  );
}

function terminalRequestBlocksFocus(ctx: TerminalComposerFocusContext): boolean {
  return ctx.loading || ctx.launching || ctx.brandImageBusy;
}

/** Focus the message textarea when it is mounted, enabled, and the user is on a live text step. */
export function shouldAutoFocusTerminalTextarea(ctx: TerminalComposerFocusContext): boolean {
  if (terminalRequestBlocksFocus(ctx)) return false;
  if (terminalOverlayBlocksFocus(ctx)) return false;
  if (ctx.isVisualPrimaryStep) return false;
  if (ctx.phase === 'account_password') return false;
  return true;
}

/** Focus the password field on the account password step. */
export function shouldAutoFocusTerminalPassword(ctx: TerminalComposerFocusContext): boolean {
  if (ctx.loading || ctx.launching) return false;
  if (terminalOverlayBlocksFocus(ctx)) return false;
  if (ctx.isVisualPrimaryStep) return false;
  if (ctx.phase !== 'account_password') return false;
  return true;
}
