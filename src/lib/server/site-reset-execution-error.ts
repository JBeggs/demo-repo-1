export class SiteResetExecutionError extends Error {
  /** Owner-facing plain message (also `Error.message`). */
  readonly userMessage: string;
  /** Technical detail for SHOW_DEBUG_ERRORS only. */
  readonly debugMessage?: string;

  constructor(userMessage: string, debugMessage?: string) {
    super(userMessage);
    this.name = 'SiteResetExecutionError';
    this.userMessage = userMessage;
    this.debugMessage = debugMessage;
  }
}